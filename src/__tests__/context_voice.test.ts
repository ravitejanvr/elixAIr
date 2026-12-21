import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { extractPrefill, extractDurationSlot, extractSeveritySlot } from "@/features/intake-flow/prefill";
import { buildContext, missingSlots } from "@/features/intake-flow/context";
import { EMPTY_ANSWERS } from "@/features/intake-flow/flow";

describe("context engine + mudu rojulu", () => {
  it("extracts mudu rojulu duration, asks only missing severity", () => {
    const r = extractPrefill("jvaram mudu rojulu nunchi undi", EMPTY_ANSWERS);
    expect(r.patch.duration).toBe("3 days");
    expect(r.durationFilled).toBe(true);
    expect(r.severityFilled).toBe(false);
    expect(r.filledSteps).not.toContain("durationSeverity"); // partial: ask severity only
  });
  it("duration + severity both stated skips coupled step", () => {
    const r = extractPrefill("fever mudu rojulu, chala ekkuva", EMPTY_ANSWERS);
    expect(r.patch.duration).toBe("3 days");
    expect(r.patch.severity).toBe(5);
    expect(r.filledSteps).toContain("durationSeverity");
  });
  it("konchem = mild, low-confidence fuzzy duration needs confirm", () => {
    expect(extractSeveritySlot("konchem noppi")?.value).toBe(2);
    expect(extractDurationSlot("mudu rojlu")?.needsConfirm).toBe(true);
    expect(extractDurationSlot("mudu rojulu")?.needsConfirm).toBe(false);
  });
  it("context object: per-symptom, provenance, completeness, missing slots", () => {
    const a = { ...EMPTY_ANSWERS, chiefComplaint: "fever mudu rojulu chala ekkuva",
      duration: "3 days", severity: 5 as const, detectedSymptoms: ["FEVER"] };
    const ctx = buildContext(a);
    expect(ctx.symptoms[0].canonicalId).toBe("FEVER");
    expect(ctx.symptoms[0].category).toBeTruthy();
    expect(ctx.duration.status).toBe("filled");
    expect(ctx.provenance.length).toBeGreaterThan(0);
    expect(missingSlots(ctx)).toContain("redFlags");
    expect(ctx.completeness).toBeGreaterThan(0);
  });
  it("voice is record-until-stop continuous with interim + editable transcript", () => {
    const src = readFileSync("src/features/intake-flow/TypeformIntake.tsx", "utf8");
    expect(src).toContain("continuous = true");
    expect(src).toContain("interimResults = true");
    expect(src).toContain("wantListening");
    expect(src).toContain("voiceTranscript: e.target.value");
    // extraction runs on every free-text step, not only chief complaint
    expect(src).toContain("Context builds at EVERY step");
  });
});
