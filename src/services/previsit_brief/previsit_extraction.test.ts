/**
 * Provenance-guard unit tests for the Pre-Visit Brief extraction parser
 * (ROADMAP item 11). Lives under src/ per this repo's convention for testing
 * a supabase/functions/_shared/ pure module (see must_not_miss.test.ts) —
 * vitest.config.ts only globs src/**, so the test can't live next to the
 * module it tests.
 */
import { describe, expect, it } from "vitest";
import { parseExtractionToolCall } from "../../../supabase/functions/_shared/previsit_extraction.ts";

const RAW = `I've had a bad headache for 2 days, and it's throbbing. Also some nausea.`;

function toolCallJson(obj: unknown): string {
  return JSON.stringify(obj);
}

describe("parseExtractionToolCall", () => {
  it("keeps a field whose source_quote is a verbatim substring of the raw text", () => {
    const r = parseExtractionToolCall(
      toolCallJson({ chief_complaint: { value: "headache", source_quote: "bad headache for 2 days" } }),
      RAW,
    );
    expect(r.fields).toEqual([{ field_name: "chief_complaint", value: "headache", source_quote: "bad headache for 2 days" }]);
    expect(r.dropped_fields).toEqual([]);
  });

  it("keeps a quote that differs only in case, punctuation, or smart quotes", () => {
    const r = parseExtractionToolCall(
      toolCallJson({ chief_complaint: { value: "headache", source_quote: "Bad Headache for 2 days," } }),
      RAW,
    );
    expect(r.fields).toHaveLength(1);
    expect(r.dropped_fields).toEqual([]);
  });

  it("keeps a quote whose apostrophe is the curly variant the model is prone to using", () => {
    const text = `I’ve had chest pain since yesterday.`;
    const r = parseExtractionToolCall(
      toolCallJson({ chief_complaint: { value: "chest pain", source_quote: "I've had chest pain" } }),
      text,
    );
    expect(r.fields).toHaveLength(1);
  });

  it("drops a field whose source_quote is a paraphrase, not a verbatim quote", () => {
    const r = parseExtractionToolCall(
      toolCallJson({ chief_complaint: { value: "headache", source_quote: "patient reports cephalgia" } }),
      RAW,
    );
    expect(r.fields).toEqual([]);
    expect(r.dropped_fields).toEqual(["chief_complaint"]);
  });

  it("drops a field with an empty source_quote but keeps others that verify", () => {
    const r = parseExtractionToolCall(
      toolCallJson({
        chief_complaint: { value: "headache", source_quote: "" },
        duration: { value: "2 days", source_quote: "for 2 days" },
      }),
      RAW,
    );
    expect(r.fields).toEqual([{ field_name: "duration", value: "2 days", source_quote: "for 2 days" }]);
    expect(r.dropped_fields).toEqual(["chief_complaint"]);
  });

  it("skips (not drops) a field with an empty value — nothing was claimed", () => {
    const r = parseExtractionToolCall(
      toolCallJson({ severity: { value: "", source_quote: "" } }),
      RAW,
    );
    expect(r.fields).toEqual([]);
    expect(r.dropped_fields).toEqual([]);
  });

  it("walks an array field, tagging each entry by index, dropping only the unverified ones", () => {
    const r = parseExtractionToolCall(
      toolCallJson({
        symptoms: [
          { value: "headache", source_quote: "bad headache" },
          { value: "nausea", source_quote: "some nausea" },
          { value: "fever", source_quote: "high fever" }, // not in RAW at all
        ],
      }),
      RAW,
    );
    expect(r.fields).toEqual([
      { field_name: "symptoms[0]", value: "headache", source_quote: "bad headache" },
      { field_name: "symptoms[1]", value: "nausea", source_quote: "some nausea" },
    ]);
    expect(r.dropped_fields).toEqual(["symptoms[2]"]);
  });

  it("handles malformed tool-call JSON without throwing", () => {
    expect(parseExtractionToolCall("{not json", RAW)).toEqual({ fields: [], dropped_fields: [] });
  });

  it("handles a non-object tool-call payload without throwing", () => {
    expect(parseExtractionToolCall("null", RAW)).toEqual({ fields: [], dropped_fields: [] });
    expect(parseExtractionToolCall("[1,2,3]", RAW)).toEqual({ fields: [], dropped_fields: [] });
    expect(parseExtractionToolCall('"just a string"', RAW)).toEqual({ fields: [], dropped_fields: [] });
  });

  it("handles a completely empty extraction", () => {
    expect(parseExtractionToolCall("{}", RAW)).toEqual({ fields: [], dropped_fields: [] });
  });
});
