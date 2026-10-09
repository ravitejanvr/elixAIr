/**
 * Contract: the ElevenLabs custom-LLM endpoint reuses clinical-entity-extraction
 * rather than reimplementing its own call to the LLM gateway.
 *
 * WHY THIS EXISTS
 * ----------------
 * The voice migration added a second entrypoint into clinical entity extraction
 * (ElevenLabs agent → elevenlabs-custom-llm → ...). Per CLAUDE.md's standing rule on
 * this project's history of silently-diverging parallel pipelines: the risk isn't
 * that a second entrypoint exists (ElevenLabs' agent has to call *something*), it's
 * that the something quietly becomes its own copy of the extraction prompt/schema/
 * gateway call, which can drift from clinical-entity-extraction's language-purity
 * rules and tool schema without either call site's own tests noticing — each would
 * still pass, just against two different implementations.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

describe("elevenlabs-custom-llm reuses clinical-entity-extraction (no second extraction pipeline)", () => {
  const src = read("supabase/functions/elevenlabs-custom-llm/index.ts");

  it("calls clinical-entity-extraction internally", () => {
    expect(src).toContain("/functions/v1/clinical-entity-extraction");
  });

  it("does not call the LLM gateway directly", () => {
    expect(src).not.toContain("ai.gateway.lovable.dev");
  });

  it("does not duplicate clinical-entity-extraction's tool schema or system prompt", () => {
    expect(src).not.toContain("process_clinical_input");
    expect(src).not.toMatch(/LANGUAGE RULES/);
  });

  it("shapes requests/responses only via the shared adapter, not ad hoc", () => {
    expect(src).toContain("elevenlabs_llm_adapter");
    expect(src).toContain("buildExtractionCall");
    expect(src).toContain("toOpenAiResponse");
  });
});
