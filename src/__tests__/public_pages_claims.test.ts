import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

// Line audit (public pages set 2): legal/contact/patient pages must not
// carry unsupported claims, and token/demo pages must stay out of search.
const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");

const FILES = [
  "index.html",
  "src/pages/Privacy.tsx",
  "src/pages/Terms.tsx",
  "src/pages/Contact.tsx",
  "src/pages/NotFound.tsx",
  "src/pages/PatientSelfIntake.tsx",
  "src/pages/PreVisitBrief.tsx",
  "src/pages/QRVisitRegistration.tsx",
  "src/pages/VisitJourney.tsx",
  "src/pages/VisitStatus.tsx",
  "src/pages/ReportPreview.tsx",
  "src/components/CookieConsentBanner.tsx",
  "src/components/PatientTrustBanner.tsx",
];

const BANNED = [
  "Automate notes, prescriptions",
  "clinical reasoning workspace",
  "probabilistic decision",
  "Mumbai DC",
  "Plausible Analytics",
  "Stripe / Razorpay",
  "within 24 hours",
  "Only your doctor can access",
  "HL7 FHIR R4 interoperability",
  "TLS 1.3 at rest",
  "report will be sent to you shortly",
  "Track your clinic visit in real-time",
  "Tamil",
];

describe("public pages claims (set 2)", () => {
  it("contains no banned unsupported claims", () => {
    for (const f of FILES) {
      const text = read(f);
      for (const phrase of BANNED) {
        expect(text, `${f} should not contain "${phrase}"`).not.toContain(phrase);
      }
    }
  });

  it("keeps token and demo pages noindex", () => {
    for (const f of [
      "src/pages/PatientSelfIntake.tsx",
      "src/pages/PreVisitBrief.tsx",
      "src/pages/QRVisitRegistration.tsx",
      "src/pages/VisitJourney.tsx",
      "src/pages/VisitStatus.tsx",
      "src/pages/ReportPreview.tsx",
      "src/pages/NotFound.tsx",
    ]) {
      expect(read(f), `${f} should set noindex`).toContain("noindex");
    }
  });

  it("keeps privacy and terms indexable and in the sitemap", () => {
    expect(read("src/pages/Privacy.tsx")).not.toContain("noindex");
    expect(read("src/pages/Terms.tsx")).not.toContain("noindex");
    const sitemap = read("public/sitemap.xml");
    expect(sitemap).toContain("https://elixair.uk/privacy");
    expect(sitemap).not.toContain("patient-intake");
    expect(sitemap).not.toContain("report-preview");
  });
});
