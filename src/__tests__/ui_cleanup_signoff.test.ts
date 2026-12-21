import { describe, expect, it } from "vitest";
import * as fs from "fs";
import { buildBrief, signOff, DEMO_INTAKE } from "../features/previsit-brief/engine";
import { INTAKE_STRINGS } from "../features/intake-flow/i18n";

describe("UI cleanup + named doctor digital sign-off", () => {
  it("language subtext is only the small demo warning", () => {
    expect(INTAKE_STRINGS.en.pageIntro).toBe("Demo only — do not enter real patient details.");
    for (const lang of ["en", "te", "hi"] as const) expect(INTAKE_STRINGS[lang].pageIntro.length).toBeLessThan(70);
    const src = fs.readFileSync("src/features/intake-flow/TypeformIntake.tsx", "utf8");
    expect(src).toContain('step === "language" && <p className="mt-3 text-xs');
  });

  it("SNOMED codes hidden in doctor UI but kept in data and audit", async () => {
    const brief = await buildBrief(DEMO_INTAKE);
    expect(brief.symptoms[0]).toMatchObject({ text: "Fever", system: "SNOMED CT", code: "386661006" });
    expect(brief.audit[0].detail).toContain("Fever:SNOMED CT:386661006");
    for (const file of [
      "src/features/previsit-brief/PreVisitBriefCard.tsx",
      "src/features/doctor-demo/DoctorDemoPage.tsx",
      "src/features/speciality-config/CustomiseDemoPage.tsx",
    ]) {
      const src = fs.readFileSync(file, "utf8");
      expect(src, file).not.toContain("SNOMED");
      expect(src, file).not.toContain("English intake");
      expect(src, file).not.toContain("intakeBadge");
    }
  });

  it("sign-off is specific to named doctor with drawn/typed signature, timestamp and audit", async () => {
    const brief = await buildBrief({ ...DEMO_INTAKE, medications: [{ name: "Paracetamol" }], chiefComplaint: "Fever", symptoms: ["Fever"] });
    const at = "2026-12-21T09:00:00.000Z";
    const signed = signOff(brief, {
      doctorRef: "doctor-42", doctorName: "Dr Asha Rao",
      signature: { method: "drawn", value: "data:image/png;base64,abc" }, signedAt: at,
    });
    expect(signed.signOff).toMatchObject({
      status: "signed", doctorRef: "doctor-42", doctorName: "Dr Asha Rao", signedAt: at,
      signature: { method: "drawn" },
    });
    expect(signed.audit.at(-1)).toMatchObject({ event: "signed", at });
    expect(signed.audit.at(-1)?.detail).toContain("doctor=Dr Asha Rao (doctor-42) signature=drawn");
    expect(() => signOff(brief, { doctorRef: "d", doctorName: " ", signature: { method: "typed", value: "x" } })).toThrow();
    expect(() => signOff(brief, { doctorRef: "d", doctorName: "Dr X", signature: { method: "typed", value: " " } })).toThrow();
  });

  it("signature pad offers draw and type in brief and doctor demo", () => {
    const pad = fs.readFileSync("src/features/previsit-brief/SignaturePad.tsx", "utf8");
    expect(pad).toContain("onPointerDown");
    expect(pad).toContain("toDataURL");
    expect(pad).toContain('method: "typed"');
    expect(fs.readFileSync("src/features/previsit-brief/PreVisitBriefCard.tsx", "utf8")).toContain("SignaturePad");
    expect(fs.readFileSync("src/features/doctor-demo/DoctorDemoPage.tsx", "utf8")).toContain("SignaturePad");
  });
});
