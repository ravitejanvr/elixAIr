/**
 * Fuzzy canonicalisation + stabilising.
 *
 * The exact synonym map (normalizer.ts) drops most natural speech:
 * typos ("fevre"), transliteration variants ("jwaram", "bukaar",
 * "seene me dard"), and phrases buried in a sentence. This layer adds:
 *  - substring phrase scanning (longest match wins, non-overlapping),
 *  - transliteration folding (aa→a, ph→f, v↔w, aspirates, double letters),
 *  - edit-distance fuzzy matching with a confidence score,
 *  - negation scope (en/te/hi + transliteration, before and after),
 *  - unmapped content returned, never silently dropped.
 * Deterministic rules only — no LLM, nothing leaves the app.
 */
import { getAllCanonicalIds, getCanonicalEntry } from "./normalizer";

export interface FuzzyMatch {
  canonicalId: string;
  label: string;
  /** Exact text span that matched, as written by the patient. */
  matchedText: string;
  /** 1 exact · ~0.97 phrase in sentence · ~0.92 folded · edit similarity. */
  confidence: number;
  method: "exact" | "substring" | "folded" | "fuzzy";
  negated: boolean;
  start: number;
  end: number;
}

const INDIC_DIGITS = "०१२३४५६७८९౦౧౨౩౪౫౬౭౮౯";
export const normalizeDigits = (s: string) =>
  s.replace(/[०-९౦-౯]/g, (c) => String(INDIC_DIGITS.indexOf(c) % 10));

/** Lowercase, strip punctuation/ZWNJ, collapse space. Indic script kept. */
export function normalizeText(s: string): string {
  return normalizeDigits(s)
    .toLowerCase()
    .replace(/[‌‍]/g, "")
    .replace(/[,;]/g, " | ")
    .replace(/[^\p{L}\p{M}\p{N}\s/|-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Fold Latin transliteration variants so spelling variants collide:
 * jvaram/jwaram, bukhar/bukaar, khansi/kansi, seene/sine, ph→f, v→w.
 * Indic script is untouched (exact there; fuzzy handles small typos).
 */
export function foldTransliteration(s: string): string {
  return s
    .replace(/ph/g, "f")
    .replace(/v/g, "w")
    .replace(/z/g, "j")
    .replace(/(.)\1+/g, "$1") // double letters / long vowels: aa→a, ee→e
    .replace(/([kgcjtdpbs])h/g, "$1") // aspirates: kh→k, bh→b, ch→c
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/\bmein\b/g, "me")
    .replace(/\bhai\b/g, "he");
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length, n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prevPrev: number[] = [];
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Adjacent transposition counts as one edit ("fevre" -> "fever").
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        cur[j] = Math.min(cur[j], prevPrev[j - 2] + 1);
      }
    }
    prevPrev = prev;
    prev = cur;
  }
  return prev[n];
}

/** 0..1 similarity; short strings need near-exact to count. */
export function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  return 1 - levenshtein(a, b) / Math.max(a.length, b.length);
}

/** Minimum similarity to accept a fuzzy match, by length. */
export const fuzzyThreshold = (len: number) => (len <= 4 ? 0.99 : len <= 6 ? 0.8 : 0.78);

// ── negation scope ──────────────────────────────────────────────────────────
// English/Hinglish negate before ("no chest pain", "nahi hai bukhar" is
// after in Hindi word order too), Telugu/Hindi usually after
// ("ఛాతీ నొప్పి లేదు", "सीने में दर्द नहीं").
const NEG_BEFORE = new Set([
  "no", "not", "never", "without", "denies", "denied", "none",
  "nahi", "nahin", "bina", "ledu", "levu", "kaadu", "kadu",
]);
const NEG_AFTER = new Set([
  "లేదు", "లేవు", "కాదు", "रहित", "नहीं", "नही", "absent",
  "stopped", "discontinued", "ఆపేశాను", "बंद", "nahi", "nahin", "ledu", "levu",
]);
const CLAUSE_BREAK = new Set(["but", "however", "కానీ", "लेकिन", "magar", "|", "only", "మాత్రమే", "सिर्फ"]);

/** Is the span [start,end) in normalised `text` negated? Scope: up to
 *  4 tokens before (stopping at a clause break) or 3 tokens after. */
export function isNegatedSpan(text: string, start: number, end: number): boolean {
  const before = text.slice(0, start).split(/\s+/).filter(Boolean);
  for (let i = before.length - 1, seen = 0; i >= 0 && seen < 4; i--, seen++) {
    if (CLAUSE_BREAK.has(before[i])) break;
    if (NEG_BEFORE.has(before[i])) return true;
  }
  const after = text.slice(end).split(/\s+/).filter(Boolean).slice(0, 3);
  for (const w of after) { if (CLAUSE_BREAK.has(w)) break; if (NEG_AFTER.has(w)) return true; }
  return false;
}

// ── term index ──────────────────────────────────────────────────────────────
export interface CanonicalTerm { canonicalId: string; label: string; phrase: string; folded: string }

let termIndex: CanonicalTerm[] | null = null;
export function canonicalTerms(): CanonicalTerm[] {
  if (termIndex) return termIndex;
  const terms: CanonicalTerm[] = [];
  for (const id of getAllCanonicalIds()) {
    const e = getCanonicalEntry(id);
    if (!e) continue;
    for (const phrase of [e.label, ...e.synonyms]) {
      const p = normalizeText(phrase);
      if (p) terms.push({ canonicalId: id, label: e.label, phrase: p, folded: foldTransliteration(p) });
    }
  }
  // Longest phrases first so "chest pain" beats "pain"-length fragments.
  termIndex = terms.sort((a, b) => b.phrase.length - a.phrase.length);
  return termIndex;
}

/**
 * Scan free text for canonical symptom mentions. Returns every mention
 * (negated ones flagged, not dropped), non-overlapping, best confidence
 * per canonical id. `extraTerms` lets callers add local phrases
 * (e.g. intake's Telugu/Hindi symptom phrases) mapped to canonical ids.
 */
export function scanCanonical(
  text: string,
  extraTerms: { phrase: string; canonicalId: string }[] = [],
): FuzzyMatch[] {
  const norm = normalizeText(text);
  if (!norm) return [];
  const folded = foldTransliteration(norm);
  const terms: CanonicalTerm[] = [
    ...extraTerms.map((t) => {
      const p = normalizeText(t.phrase);
      return { canonicalId: t.canonicalId, label: getCanonicalEntry(t.canonicalId)?.label ?? t.canonicalId, phrase: p, folded: foldTransliteration(p) };
    }),
    ...canonicalTerms(),
  ].sort((a, b) => b.phrase.length - a.phrase.length);

  const taken: [number, number][] = [];
  const overlaps = (s: number, e: number) => taken.some(([a, b]) => s < b && e > a);
  const matches: FuzzyMatch[] = [];
  const push = (t: CanonicalTerm, start: number, end: number, confidence: number, method: FuzzyMatch["method"], negated?: boolean) => {
    if (overlaps(start, end)) return;
    taken.push([start, end]);
    matches.push({
      canonicalId: t.canonicalId, label: t.label,
      matchedText: norm.slice(start, end), confidence, method,
      negated: negated ?? isNegatedSpan(norm, start, end), start, end,
    });
  };

  // 1) Exact / substring phrase matches (word-boundary aware).
  for (const t of terms) {
    let idx = norm.indexOf(t.phrase);
    while (idx >= 0) {
      const end = idx + t.phrase.length;
      const boundary = (idx === 0 || " |".includes(norm[idx - 1])) && (end === norm.length || " |".includes(norm[end]));
      if (boundary) push(t, idx, end, norm === t.phrase ? 1 : 0.97, norm === t.phrase ? "exact" : "substring");
      idx = norm.indexOf(t.phrase, idx + 1);
    }
  }
  // 2) Folded transliteration matches (same length class, offsets approximate
  //    on the folded string — only used for span exclusion/negation).
  for (const t of terms) {
    if (!/^[a-z0-9 /-]+$/.test(t.phrase) || t.folded === t.phrase) continue;
    let idx = folded.indexOf(t.folded);
    while (idx >= 0) {
      const end = idx + t.folded.length;
      const boundary = (idx === 0 || " |".includes(folded[idx - 1])) && (end === folded.length || " |".includes(folded[end]));
      if (boundary && !matches.some((m) => m.canonicalId === t.canonicalId)) {
        push(t, Math.min(idx, norm.length), Math.min(end, norm.length), 0.92, "folded", isNegatedSpan(folded, idx, end));
      }
      idx = folded.indexOf(t.folded, idx + 1);
    }
  }
  // 3) Fuzzy token / bigram matches for typos ("fevre", "hedache", "caugh").
  const tokens = [...norm.matchAll(/\S+/g)].map((m) => ({ w: m[0], start: m.index!, end: m.index! + m[0].length }));
  const grams: { text: string; start: number; end: number }[] = [];
  tokens.forEach((tok, i) => {
    grams.push({ text: tok.w, start: tok.start, end: tok.end });
    if (tokens[i + 1]) grams.push({ text: `${tok.w} ${tokens[i + 1].w}`, start: tok.start, end: tokens[i + 1].end });
  });
  for (const g of grams) {
    if (g.text.length < 4 || overlaps(g.start, g.end)) continue;
    let best: { t: CanonicalTerm; sim: number } | null = null;
    for (const t of terms) {
      if (Math.abs(t.phrase.length - g.text.length) > 2) continue;
      const sim = Math.max(similarity(g.text, t.phrase), similarity(foldTransliteration(g.text), t.folded));
      if (sim >= fuzzyThreshold(g.text.length) && (!best || sim > best.sim)) best = { t, sim };
    }
    if (best) push(best.t, g.start, g.end, Math.round(best.sim * 100) / 100, "fuzzy");
  }

  // Best (non-negated preferred, then confidence) per canonical id.
  const byId = new Map<string, FuzzyMatch>();
  for (const m of matches.sort((a, b) => a.start - b.start)) {
    const cur = byId.get(m.canonicalId);
    if (!cur || (cur.negated && !m.negated) || (cur.negated === m.negated && m.confidence > cur.confidence)) {
      byId.set(m.canonicalId, m);
    }
  }
  return [...byId.values()].sort((a, b) => a.start - b.start);
}

/** Resolve one typed term (typeahead / single answer) fuzzily. */
export function fuzzyResolveCanonical(input: string): FuzzyMatch | null {
  const found = scanCanonical(input);
  return found.sort((a, b) => b.confidence - a.confidence)[0] ?? null;
}

/**
 * Fuzzy phrase presence for caller vocabularies (conditions, red flags,
 * allergens): exact/substring first, then folded, then edit-distance on
 * token windows. Returns confidence 0 when absent. Negation honoured.
 */
export function fuzzyPhraseConfidence(text: string, phrases: string[]): number {
  const norm = normalizeText(text);
  const folded = foldTransliteration(norm);
  let best = 0;
  for (const raw of phrases) {
    const p = normalizeText(raw);
    if (!p) continue;
    let idx = norm.indexOf(p);
    while (idx >= 0) {
      if (!isNegatedSpan(norm, idx, idx + p.length)) best = Math.max(best, 0.97);
      idx = norm.indexOf(p, idx + 1);
    }
    const fp = foldTransliteration(p);
    if (fp !== p) {
      idx = folded.indexOf(fp);
      while (idx >= 0) {
        if (!isNegatedSpan(folded, idx, idx + fp.length)) {
          best = Math.max(best, 0.92);
        }
        idx = folded.indexOf(fp, idx + 1);
      }
    }
    if (best >= 0.97) return best;
    // Fuzzy window: same word count as the phrase.
    const words = norm.split(/\s+/).filter(Boolean);
    const n = p.split(/\s+/).length;
    for (let i = 0; i + n <= words.length; i++) {
      const window = words.slice(i, i + n).join(" ");
      if (window.length < 4) continue;
      const sim = Math.max(similarity(window, p), similarity(foldTransliteration(window), fp));
      if (sim >= fuzzyThreshold(window.length)) {
        const start = norm.indexOf(window);
        if (start >= 0 && !isNegatedSpan(norm, start, start + window.length)) {
          best = Math.max(best, Math.round(sim * 100) / 100);
        }
      }
    }
  }
  return best;
}

const STOPWORDS = new Set([
  "the", "a", "an", "and", "or", "but", "since", "from", "for", "with", "without",
  "i", "me", "my", "am", "is", "are", "have", "has", "having", "feel", "feeling",
  "very", "much", "more", "less", "today", "yesterday", "morning", "night", "day", "days",
  "week", "weeks", "month", "months", "year", "years", "hour", "hours", "severe", "mild",
  "moderate", "patient", "doctor", "please", "also", "getting", "got", "been", "was", "were",
  "hai", "he", "mein", "me", "ka", "ki", "ko", "se", "aur", "bhi", "bahut", "din", "roz",
  "undi", "unna", "naaku", "naku", "chala", "konchem", "rojulu", "nundi", "ayindi", "avutundi",
  "ఉంది", "ఉన్నా", "నాకు", "చాలా", "కొంచెం", "నుండి", "అయింది",
  "है", "हैं", "मुझे", "बहुत", "थोड़ा", "से", "और", "भी",
  "no", "not", "never", "none", "nahi", "nahin", "ledu", "levu",
  "లేదు", "లేవు", "नहीं", "नही",
]);

/**
 * Content the parser could not map — shown to the doctor, never dropped.
 * Consecutive unknown content tokens are grouped into short segments.
 */
export function unmappedSegments(text: string, matches: FuzzyMatch[]): string[] {
  const norm = normalizeText(text);
  const covered = new Array(norm.length).fill(false);
  for (const m of matches) for (let i = m.start; i < Math.min(m.end, norm.length); i++) covered[i] = true;
  const segments: string[] = [];
  let current: string[] = [];
  for (const tok of norm.matchAll(/\S+/g)) {
    const w = tok[0];
    const isCovered = covered[tok.index!];
    const content = w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w);
    if (content && !isCovered) current.push(w);
    else if (current.length) { segments.push(current.join(" ")); current = []; }
  }
  if (current.length) segments.push(current.join(" "));
  return [...new Set(segments)].slice(0, 6);
}
