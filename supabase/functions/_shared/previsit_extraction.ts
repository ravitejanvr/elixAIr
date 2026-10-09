/**
 * Pre-Visit Brief — extraction provenance guard (ROADMAP item 11).
 *
 * Pure, dual-runtime module (zero imports), following the pattern established
 * by `must_not_miss.ts`: a single file importable via plain relative `.ts`
 * paths from both the Deno edge function that calls the LLM and from
 * Vite/Vitest for unit testing — no build step, no duplication.
 *
 * The LLM extraction step (`previsit-brief-extract`) asks the model to return,
 * per field, both a structured value AND the literal text it was lifted from
 * (a "source_quote"). That instruction alone is not a safety property — a
 * model can hallucinate a quote as easily as a value. `parseExtractionToolCall`
 * is what makes the provenance tag real: it independently verifies every
 * `source_quote` actually appears in the patient's raw text, and drops any
 * field whose quote doesn't verify, rather than trusting the model's claim.
 */

export interface ExtractedField {
  /** e.g. "chief_complaint", "duration", "severity", or "symptoms[0]" for array fields. */
  field_name: string;
  value: string;
  source_quote: string;
}

export interface ExtractionParseResult {
  fields: ExtractedField[];
  /** Field names whose claimed source_quote did not verify against the raw text — dropped, not kept. */
  dropped_fields: string[];
}

/**
 * Normalizes text for provenance comparison: lowercase, Unicode-normalized,
 * smart quotes folded to ASCII, common punctuation stripped, whitespace
 * collapsed. Models reliably alter whitespace/punctuation even under
 * "quote verbatim" instructions — without this, a naive substring check
 * would silently drop fields that are actually faithful quotes. This is
 * deliberately NOT fuzzy/edit-distance matching: loosening further would
 * reopen the hallucination hole the guard exists to close.
 */
function normalizeForProvenance(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[.,;:!?"'`()[\]{}]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface RawFieldObject {
  value?: unknown;
  source_quote?: unknown;
}

function isRawFieldObject(v: unknown): v is RawFieldObject {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function toCandidate(fieldName: string, obj: RawFieldObject): ExtractedField | null {
  const value = typeof obj.value === "string" ? obj.value : null;
  const sourceQuote = typeof obj.source_quote === "string" ? obj.source_quote : null;
  if (value === null || sourceQuote === null) return null;
  return { field_name: fieldName, value, source_quote: sourceQuote };
}

/** Walks the tool-call arguments object, collecting every {value, source_quote} field, including array entries. */
function extractCandidateFields(parsed: Record<string, unknown>): ExtractedField[] {
  const candidates: ExtractedField[] = [];
  for (const [key, raw] of Object.entries(parsed)) {
    if (Array.isArray(raw)) {
      raw.forEach((entry, i) => {
        if (isRawFieldObject(entry)) {
          const c = toCandidate(`${key}[${i}]`, entry);
          if (c) candidates.push(c);
        }
      });
    } else if (isRawFieldObject(raw)) {
      const c = toCandidate(key, raw);
      if (c) candidates.push(c);
    }
  }
  return candidates;
}

/**
 * Parses and provenance-checks an LLM tool-call's JSON arguments string
 * against the patient's raw input text. Malformed JSON, a non-object
 * payload, or a field with no usable value are all handled by returning an
 * empty/partial result rather than throwing — this runs in a patient-facing
 * request path and must degrade gracefully, not 500.
 */
export function parseExtractionToolCall(toolCallArgsJson: string, rawSourceText: string): ExtractionParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(toolCallArgsJson);
  } catch {
    return { fields: [], dropped_fields: [] };
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    return { fields: [], dropped_fields: [] };
  }

  const normalizedSource = normalizeForProvenance(rawSourceText);
  const fields: ExtractedField[] = [];
  const dropped_fields: string[] = [];

  for (const candidate of extractCandidateFields(parsed as Record<string, unknown>)) {
    if (!candidate.value.trim()) continue; // nothing claimed — not a provenance failure, just skip
    const normalizedQuote = normalizeForProvenance(candidate.source_quote);
    if (!normalizedQuote || !normalizedSource.includes(normalizedQuote)) {
      dropped_fields.push(candidate.field_name);
      continue;
    }
    fields.push(candidate);
  }

  return { fields, dropped_fields };
}
