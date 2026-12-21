import { describe, expect, it } from "vitest";
import * as fs from "fs";
import { buildBrief, signOff, DEMO_INTAKE } from "../features/previsit-brief/engine";
import { SIGNATURE_STYLES, deriveInitials } from "../features/previsit-brief/SignaturePad";
import { BRIEF_STRINGS } from "../features/previsit-brief/i18n";

describe("modern adopt-signature sign-off", () => {
  it("offers multiple handwriting styles and derives initials", () => {
    expect(SIGNATURE_STYLES.length).toBeGreaterThanOrEqual(5);
    expect(new Set(SIGNATURE_STYLES.map((s) => s.fontFamily)).size).toBe(SIGNATURE_STYLES.length);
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

  it("UI has choose-style/draw/type, initials, preview, Adopt and Sign, certificate", () => {
    const pad = fs.readFileSync("src/features/previsit-brief/SignaturePad.tsx", "utf8");
    for (const needle of ["SIGNATURE_STYLES", "deriveInitials", "onPointerDown", 'method: "typed"', "SigningCertificateDetails", "adoptNote"])
      expect(pad).toContain(needle);
    expect(fs.readFileSync("src/features/previsit-brief/PreVisitBriefCard.tsx", "utf8")).toContain("adoptAndSign");
    expect(fs.readFileSync("src/features/doctor-demo/DoctorDemoPage.tsx", "utf8")).toContain("Adopt and Sign");
    for (const lang of ["en", "te", "hi"] as const) {
      expect(BRIEF_STRINGS[lang].adoptAndSign.length).toBeGreaterThan(3);
      expect(BRIEF_STRINGS[lang].certificate.length).toBeGreaterThan(3);
    }
  });
});
