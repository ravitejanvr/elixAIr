import { describe, expect, it } from "vitest";
import * as fs from "fs";
import { buildBrief, signOff, DEMO_INTAKE } from "../features/previsit-brief/engine";
import { SIGNATURE_STYLES, deriveInitials } from "../features/previsit-brief/SignaturePad";
import { BRIEF_STRINGS } from "../features/previsit-brief/i18n";

describe("modern adopt-signature sign-off", () => {
  it("one adopted signature only, derives initials", () => {
    expect(SIGNATURE_STYLES.length).toBe(1);
    expect(deriveInitials("Dr Asha Rao")).toBe("AR");
    expect(deriveInitials("Dr Demo (synthetic)")).toBe("D");
  });

  it("adopted style signature produces certificate details and audit", async () => {
    const brief = await buildBrief({ ...DEMO_INTAKE, medications: [{ name: "Paracetamol" }], chiefComplaint: "Fever", symptoms: ["Fever"] });
    const at = "2026-12-21T09:30:00.000Z";
    const signed = signOff(brief, {
      doctorRef: "doctor-42", doctorName: "Dr Asha Rao", signedAt: at,
      signature: { method: "style", value: "Dr Asha Rao", styleId: "great-vibes", fullName: "Dr Asha Rao", initials: "AR" },
    });
    expect(signed.signOff.certificate).toMatchObject({
      briefId: brief.id, signerRef: "doctor-42", signerName: "Dr Asha Rao",
      initials: "AR", method: "style", styleId: "great-vibes", signedAt: at,
    });
    expect(signed.signOff.certificate?.id).toMatch(/^cert-[0-9a-f]{8}$/);
    expect(signed.audit.at(-1)?.detail).toContain("style=great-vibes initials=AR certificate=cert-");
    expect(() => signOff(brief, { doctorRef: "d", doctorName: "Dr X", signature: { method: "style", value: "Dr X" } })).toThrow();
  });

  it("UI is simple acknowledgement/name/signature/date, demo shows en/te/hi", () => {
    const pad = fs.readFileSync("src/features/previsit-brief/SignaturePad.tsx", "utf8");
    for (const needle of ["acknowledgement", "doctorLabel", "nameLabel", "signatureLabel", "dateLabel"])
      expect(pad).toContain(needle);
    for (const banned of ["onPointerDown", "Choose style", "radiogroup"])
      expect(pad).not.toContain(banned);
    const demo = fs.readFileSync("src/features/previsit-brief/PreVisitDemo.tsx", "utf8");
    for (const needle of ['"en"', '"te"', '"hi"', "English", "తెలుగు", "हिन्दी"]) expect(demo).toContain(needle);
    expect(BRIEF_STRINGS.te.acknowledgement).toContain("సంతకం");
    expect(BRIEF_STRINGS.te.doctorLabel).toBe("వైద్యుడు");
    for (const lang of ["en", "te", "hi"] as const) {
      expect(BRIEF_STRINGS[lang].adoptAndSign.length).toBeGreaterThan(3);
      expect(BRIEF_STRINGS[lang].certificate.length).toBeGreaterThan(3);
    }
  });
});
