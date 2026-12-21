import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

// Public pages must not carry unsupported claims or link visitors into
// protected routes. See line-audit-public-1.
const PUBLIC_FILES = [
  "src/pages/Index.tsx",
  "src/pages/Vision.tsx",
  "src/pages/Blog.tsx",
  "src/pages/ArticleDetail.tsx",
  "src/lib/blog-data.ts",
  "src/components/Navbar.tsx",
  "src/components/Footer.tsx",
  "src/components/Layout.tsx",
  "src/components/TrustBar.tsx",
  "src/components/TrustSection.tsx",
  "src/components/HeroDashboard.tsx",
  "src/components/SEO.tsx",
  "src/components/PatientTrustBanner.tsx",
  "src/components/blog/ProductInsightBlock.tsx",
  "src/components/blog/KeywordLinker.tsx",
  "public/llms.txt",
];

const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");

const BANNED = [
  "Clinics Live",
  "Notes Generated",
  "Avg. Note Time",
  "Mumbai DC",
  "MCI Guidelines Followed",
  "Signed DPA",
  "TLS 1.3",
  "Enterprise-Grade",
  "strictest healthcare",
  "FHIR-ready",
  "immutable audit",
  "confidence indicators",
  "One-click lab orders",
  "SMS and WhatsApp delivery",
  "Add Paracetamol",
  "Only your doctor can access",
  "probabilistic decision",
  "elixair.uk/logo.png",
  "/admin/dashboard",
  'to="/pilot-request"',
  'path: "/clinical"',
  'featurePath: "/clinical"',
];

describe("public copy claims", () => {
  it("contains no unsupported claims or protected-route CTAs", () => {
    for (const file of PUBLIC_FILES) {
      const text = read(file);
      for (const phrase of BANNED) {
        expect(text, `${file} must not contain "${phrase}"`).not.toContain(phrase);
      }
    }
  });

  it("keeps the assistive / doctor sign-off positioning on the home page", () => {
    const index = read("src/pages/Index.tsx");
    expect(index).toContain("Assistive, not autonomous");
    expect(index).toContain("No live-patient pilot is running yet");
  });
});
