import { fuzzyPhraseConfidence } from "@/services/canonical";
import { stabiliseText, CONDITION_PHRASES, RED_FLAG_PHRASE_SETS } from "./stabilise";
import {
  STEPS, parseList,
  type IntakeAnswers, type RedFlagId, type StepId,
} from "./flow";

// Smart pre-fill: when a patient says/types more than the current question
// asked (e.g. in the chief complaint: "fever 3 days, very severe, on
// metformin, penicillin allergy, diabetic"), extract the answers to later
// steps, pre-fill them and skip those steps instead of asking again.
// Rules + existing canonicalisation only — no LLM, nothing leaves the app.
// Safety boundaries:
//  - red flags are pre-filled but NEVER skipped: the patient must tap to
//    confirm them on the red-flag step;
//  - uploads / consent / review are NEVER skipped;
//  - negation is honoured ("no chest pain", "ఛాతీ నొప్పి లేదు",
//    "सीने में दर्द नहीं") — negated findings are not pre-filled;
//  - existing answers are never overwritten (back/edit in review wins).

export const NEVER_SKIP: StepId[] = ["language", "chiefComplaint", "redFlags", "uploads", "consent", "review"];
export const SKIPPABLE: StepId[] = ["durationSeverity", "symptoms", "medications", "allergies", "conditions"];

export interface PrefillSummaryItem { step: StepId; value: string }
export interface PrefillResult {
  patch: Partial<IntakeAnswers>;
  /** Steps fully answered by the text — safe to skip (never NEVER_SKIP). */
  filledSteps: StepId[];
  /** Steps the patient explicitly said "none" for — also safe to skip. */
  explicitNone: StepId[];
  /** Extracted red flags: pre-filled, still require tap confirmation. */
  redFlags: RedFlagId[];
  summary: PrefillSummaryItem[];
  /** Individual slots filled even when the coupled step is not skippable:
   *  ask only the missing half, never re-ask the filled half. */
  durationFilled: boolean;
  severityFilled: boolean;
  confirmations: string[];
}

/** Next step index after `from`, skipping pre-filled skippable steps.
 *  `steps` is the config-enabled step list (defaults to all steps). */
export function findNextStepIndex(from: number, filled: StepId[], steps: StepId[] = STEPS): number {
  let i = Math.min(from + 1, steps.length - 1);
  while (i < steps.length - 1 && filled.includes(steps[i]) && !NEVER_SKIP.includes(steps[i])) i++;
  return i;
}

/** Previous step index before `from`, skipping pre-filled skippable steps. */
export function findPrevStepIndex(from: number, filled: StepId[], steps: StepId[] = STEPS): number {
  let i = Math.max(from - 1, 0);
  while (i > 0 && filled.includes(steps[i]) && !NEVER_SKIP.includes(steps[i])) i--;
  return i;
}

// ── text normalisation ──────────────────────────────────────────────────────
const INDIC_DIGITS = "०१२३४५६७८९౦౧౨౩౪౫౬౭౮౯";
export const normalizeDigits = (s: string) =>
  s.replace(/[०-९౦-౯]/g, (c) => String(INDIC_DIGITS.indexOf(c) % 10));

const clausesOf = (text: string): string[] =>
  normalizeDigits(text).toLowerCase().split(/[,;.\n।]+|\bbut\b|\band then\b|కానీ|लेकिन/).map((c) => c.trim()).filter(Boolean);

// Negation markers: English/Hinglish precede the finding ("no chest pain"),
// Telugu/Hindi usually follow it ("ఛాతీ నొప్పి లేదు", "दर्द नहीं है").
const NEG_BEFORE = ["no", "not", "never", "without", "denies", "denied", "nahi", "nahin", "bina", "ledu", "levu", "kaadu"];
const NEG_AFTER = ["లేదు", "లేవు", "కాదు", "रहित", "नहीं", "नही", "absent", "stopped", "discontinued", "ఆపేశాను", "बंद"];

/** Is the phrase occurrence at `idx` in `clause` negated? */
function isNegated(clause: string, idx: number, phraseLen: number): boolean {
  const before = clause.slice(0, idx).split(/\s+/).filter(Boolean).slice(-4);
  if (before.some((w) => NEG_BEFORE.includes(w))) return true;
  const after = clause.slice(idx + phraseLen).split(/\s+/).filter(Boolean).slice(0, 3);
  return after.some((w) => NEG_AFTER.includes(w));
}

/** First non-negated occurrence of any phrase, across clauses. */
function findPositive(clauses: string[], phrases: string[]): boolean {
  for (const clause of clauses) {
    for (const phrase of phrases) {
      let idx = clause.indexOf(phrase);
      while (idx >= 0) {
        if (!isNegated(clause, idx, phrase.length)) return true;
        idx = clause.indexOf(phrase, idx + phrase.length);
      }
    }
  }
  return false;
}

// ── duration / severity ─────────────────────────────────────────────────────
const NUM_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  ek: 1, do: 2, teen: 3, chaar: 4, paanch: 5, chhe: 6, saat: 7, aath: 8, nau: 9, das: 10,
  ఒక: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9, పది: 10,
  एक: 1, दो: 2, तीन: 3, चार: 4, पाँच: 5, पांच: 5, छह: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  okati: 1, rendu: 2, moodu: 3, mudu: 3, moodo: 3, nalugu: 4, naalugu: 4, aidu: 5, aaru: 6, edu: 7, enimidi: 8, tommidi: 9, padi: 10,
};
const UNITS: [RegExp, string][] = [
  [/(hours?|hrs?|గంటలు?|गंटे|घंटे|घंटा|gantalu)/, "hours"],
  [/(days?|రోజులు?|रोज|दिन|rojulu|roojulu|rojlu|din|dinamulu)/, "days"],
  [/(weeks?|వారాలు?|हफ्ते|हफ़्ते|varalu|vaaralu|hafte)/, "weeks"],
  [/(months?|నెలలు?|महीने|महीना|nelalu|neelalu|mahine)/, "months"],
  [/(years?|సంవత్సరాలు?|साल|saal)/, "years"],
];

function extractDuration(text: string): string | undefined {
  const t = normalizeDigits(text).toLowerCase();
  if (/since yesterday|నిన్నటి నుండి|कल से/.test(t)) return "1 days";
  if (/since (this )?morning|ఉదయం నుండి|सुबह से/.test(t)) return "since morning";
  const numAlt = Object.keys(NUM_WORDS).join("|");
  for (const [unitRe, unit] of UNITS) {
    const m = t.match(new RegExp(`(\\d+|${numAlt})\\s*${unitRe.source}`));
    if (m) {
      const n = /^\d+$/.test(m[1]) ? Number(m[1]) : NUM_WORDS[m[1]];
      if (n) return `${n} ${unit}`;
    }
  }
  return undefined;
}

function extractSeverity(text: string): IntakeAnswers["severity"] {
  const t = normalizeDigits(text).toLowerCase();
  const score = t.match(/(?:severity|pain|score|తీవ్రత|गंभीरता)?\s*([1-5])\s*(?:\/|out of)\s*5/) ?? t.match(/([1-9]|10)\s*(?:\/|out of)\s*10/);
  if (score) {
    const n = Number(score[1]);
    return (score[0].includes("10") ? Math.max(1, Math.ceil(n / 2)) : n) as IntakeAnswers["severity"];
  }
  if (/not (very )?severe|తీవ్రంగా లేదు|गंभीर नहीं/.test(t)) return 2;
  if (/very severe|worst|unbearable|చాలా తీవ్ర|చాలా ఎక్కువ|chala ekkuva|chaala ekkuva|बहुत गंभीर|बहुत तेज़|bahut tez|bahut zyada/.test(t)) return 5;
  if (/\bsevere\b|తీవ్రంగా|తీవ్రం|ఎక్కువగా ఉంది|ekkuvaga|गंभीर|तेज़ दर्द|tez dard|zyada hai/.test(t)) return 4;
  if (/moderate|medium|మధ్యస్థ|मध्यम/.test(t)) return 3;
  if (/\bmild\b|slight|తేలిక|కొంచెం|konchem|koncham|हल्का|halka|thoda/.test(t)) return 2;
  return null;
}

// ── symptoms via fuzzy canonicalisation/stabilising ────────────────────────
function extractSymptoms(clauses: string[]): string[] {
  return stabiliseText(clauses.join(". ")).symptoms.map((e) => e.label);
}

// ── medications / allergies / conditions ────────────────────────────────────
const DRUGS = [
  "metformin", "glimepiride", "gliclazide", "sitagliptin", "insulin", "amlodipine",
  "telmisartan", "losartan", "atenolol", "metoprolol", "enalapril", "ramipril",
  "atorvastatin", "rosuvastatin", "aspirin", "clopidogrel", "warfarin", "apixaban",
  "paracetamol", "ibuprofen", "diclofenac", "omeprazole", "pantoprazole", "cetirizine",
  "levothyroxine", "thyroxine", "salbutamol", "montelukast", "amoxicillin", "azithromycin",
  "ciprofloxacin", "doxycycline", "prednisolone", "gabapentin", "pregabalin",
  "మెట్‌ఫార్మిన్", "మెట్ఫార్మిన్", "मेटफॉर्मिन", "పారాసెటమాల్", "पैरासिटामोल",
];
const DRUG_CANONICAL: Record<string, string> = {
  "మెట్‌ఫార్మిన్": "Metformin", "మెట్ఫార్మిన్": "Metformin", "मेटफॉर्मिन": "Metformin",
  "పారాసెటమాల్": "Paracetamol", "पैरासिटामोल": "Paracetamol",
};
const title = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function extractMedications(clauses: string[]): string[] {
  const meds: string[] = [];
  for (const clause of clauses) {
    if (/allerg|అలెర్జీ|एलर्जी/.test(clause)) continue; // "allergic to aspirin" is not a medicine taken
    for (const drug of DRUGS) {
      const idx = clause.indexOf(drug);
      if (idx < 0 || isNegated(clause, idx, drug.length)) continue;
      const rest = clause.slice(idx + drug.length);
      const dose = rest.match(/^\s*(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu))\b/);
      const freq = rest.match(/\b(twice daily|once daily|daily|bd|od|tid|రోజుకు రెండుసార్లు|दिन में दो बार)\b/);
      const name = DRUG_CANONICAL[drug] ?? title(drug);
      const entry = [name, dose?.[1]?.replace(/\s+/g, ""), freq?.[1]].filter(Boolean).join(" ");
      if (!meds.some((m) => m.toLowerCase().startsWith(name.toLowerCase()))) meds.push(entry);
    }
  }
  // Fuzzy pass: brands (Ecosprin, Bactrim) and typos (metformn).
  for (const e of stabiliseText(clauses.filter((c) => !/allerg|అలెర్జీ|एलर्जी/.test(c)).join(". ")).medications) {
    if (!meds.some((m) => m.toLowerCase().startsWith(e.label.toLowerCase()))) meds.push(e.label);
  }
  return meds;
}

const ALLERGENS: Record<string, string> = {
  penicillin: "Penicillin", "పెనిసిలిన్": "Penicillin", "पेनिसिलिन": "Penicillin",
  sulfa: "Sulfa", aspirin: "Aspirin", ibuprofen: "Ibuprofen", peanuts: "Peanuts",
  peanut: "Peanuts", dust: "Dust", pollen: "Pollen", latex: "Latex", contrast: "Contrast dye",
  amoxicillin: "Amoxicillin", cephalosporin: "Cephalosporin",
};

function extractAllergies(clauses: string[]): string[] {
  const found: string[] = [];
  for (const clause of clauses) {
    if (!/allerg|అలెర్జీ|एलर्जी/.test(clause)) continue;
    for (const [phrase, label] of Object.entries(ALLERGENS)) {
      if (fuzzyPhraseConfidence(clause, [phrase]) > 0 && !found.includes(label)) found.push(label);
    }
    if (!found.length) {
      const m = clause.match(/allerg(?:ic|y) to ([a-z][a-z -]{2,30})/);
      if (m && !/^(no|none|nothing)/.test(m[1])) found.push(title(m[1].trim()));
    }
  }
  return found;
}

const extractConditions = (clauses: string[]): string[] =>
  CONDITION_PHRASES.filter(([, phrases]) => fuzzyPhraseConfidence(clauses.join(". "), phrases) > 0)
    .map(([label]) => label);

// ── red flags (pre-fill only, tap confirmation still required) ─────────────
function extractRedFlags(clauses: string[], text: string): RedFlagId[] {
  const flags = RED_FLAG_PHRASE_SETS.filter(([, phrases]) => fuzzyPhraseConfidence(clauses.join(". "), phrases) > 0).map(([id]) => id) as RedFlagId[];
  const pregnant = findPositive(clauses, ["pregnant", "pregnancy", "గర్భవతి", "గర్భధారణ", "गर्भवती", "गर्भावस्था"]);
  if (pregnant && /pain|bleeding|నొప్పి|రక్తస్రావం|दर्द|रक्तस्राव/.test(text.toLowerCase())) flags.push("pregnancyPainBleeding");
  return flags;
}

// ── explicit "none" statements ──────────────────────────────────────────────
const EXPLICIT_NONE: [StepId, RegExp][] = [
  ["symptoms", /no other symptoms|nothing else|ఇతర లక్షణాలు లేవు|कोई अन्य लक्षण नहीं/],
  ["medications", /no medicines|not taking any (medicine|medication|tablet)|no medication|మందులు తీసుకోవడం లేదు|మందులు లేవు|कोई दवा नहीं|दवा नहीं ले/],
  ["allergies", /no allergies|no allergy|అలెర్జీలు లేవు|అలెర్జీ లేదు|कोई एलर्जी नहीं|एलर्जी नहीं है/],
  ["conditions", /no long[- ]term conditions|no chronic (disease|condition)|దీర్ఘకాలిక వ్యాధులు లేవు|कोई पुरानी बीमारी नहीं/],
];

const unionList = (existing: string, additions: string[]): string => {
  const out = parseList(existing);
  for (const a of additions) if (!out.some((x) => x.toLowerCase() === a.toLowerCase())) out.push(a);
  return out.join(", ");
};

/**
 * Extract later-step answers from free text (voice transcript or typed
 * chief complaint), merged over `current` without overwriting answers the
 * patient already gave/edited.
 */
export function extractPrefill(text: string, current: IntakeAnswers): PrefillResult {
  const clauses = clausesOf(text);
  const patch: Partial<IntakeAnswers> = {};
  const summary: PrefillSummaryItem[] = [];
  const explicitNone = EXPLICIT_NONE.filter(([, re]) => re.test(normalizeDigits(text).toLowerCase())).map(([s]) => s);

  const duration = current.duration || extractDuration(text);
  const severity = current.severity ?? extractSeverity(text);
  if (duration && duration !== current.duration) patch.duration = duration;
  if (severity && severity !== current.severity) patch.severity = severity;

  const symptoms = unionList(current.symptoms, extractSymptoms(clauses));
  if (symptoms !== current.symptoms) patch.symptoms = symptoms;
  const medications = unionList(current.medications, extractMedications(clauses));
  if (medications !== current.medications) patch.medications = medications;
  const allergies = unionList(current.allergies, extractAllergies(clauses));
  if (allergies !== current.allergies) patch.allergies = allergies;
  const conditions = unionList(current.conditions, extractConditions(clauses));
  if (conditions !== current.conditions) patch.conditions = conditions;

  const redFlags = extractRedFlags(clauses, text);
  if (redFlags.length) {
    patch.redFlagChecks = [...new Set([...current.redFlagChecks.filter((r) => r !== "none"), ...redFlags])];
  }

  const merged = { ...current, ...patch };
  const filledSteps: StepId[] = [];
  if (merged.duration.trim() && merged.severity) {
    filledSteps.push("durationSeverity");
    summary.push({ step: "durationSeverity", value: `${merged.duration} · ${merged.severity}/5` });
  }
  const listSteps = [
    ["symptoms", merged.symptoms], ["medications", merged.medications],
    ["allergies", merged.allergies], ["conditions", merged.conditions],
  ] as [StepId, string][];
  for (const [step, value] of listSteps) {
    if (value.trim()) { filledSteps.push(step); summary.push({ step, value }); }
    else if (explicitNone.includes(step)) { filledSteps.push(step); summary.push({ step, value: "" }); }
  }
  if (redFlags.length) summary.push({ step: "redFlags", value: redFlags.join(",") });

  const dSlot = extractDurationSlot(text); const sSlot = extractSeveritySlot(text);
  const confirmations = [
    ...(dSlot?.needsConfirm ? [`duration:${dSlot.value}`] : []),
    ...(sSlot?.needsConfirm ? [`severity:${sSlot.value}`] : []),
  ];
  return { patch, filledSteps, explicitNone, redFlags, summary,
    durationFilled: !!merged.duration.trim(), severityFilled: !!merged.severity, confirmations };
}

export interface SlotExtraction<T> { value: T; confidence: number; sourceQuote: string; needsConfirm: boolean }
/** Duration slot with confidence: digit/script exact = high, transliteration
 *  variant (mudu rojulu) = medium-high (skip, shown for edit), fuzzy unit
 *  spelling (rojlu) = low -> confirm-back, never blank re-ask. */
export function extractDurationSlot(text: string): SlotExtraction<string> | undefined {
  const value = extractDuration(text);
  if (!value) return undefined;
  const t = normalizeDigits(text).toLowerCase();
  const fuzzy = /rojlu|roojulu/.test(t);
  const transliterated = /mudu|moodu|rojulu|rendu|nalugu|konchem|chala/.test(t);
  const confidence = fuzzy ? 0.72 : transliterated ? 0.9 : 0.97;
  return { value, confidence, sourceQuote: text.trim().slice(0, 160), needsConfirm: confidence < 0.8 };
}
export function extractSeveritySlot(text: string): SlotExtraction<NonNullable<IntakeAnswers["severity"]>> | undefined {
  const value = extractSeverity(text);
  if (!value) return undefined;
  const t = normalizeDigits(text).toLowerCase();
  const explicit = /[1-5]\s*(\/|out of)\s*5|[1-9]\s*(\/|out of)\s*10/.test(t);
  const confidence = explicit ? 0.97 : 0.88;
  return { value, confidence, sourceQuote: text.trim().slice(0, 160), needsConfirm: confidence < 0.8 };
}
