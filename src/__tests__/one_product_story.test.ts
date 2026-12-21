import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

const read = (f: string) => readFileSync(join(process.cwd(), f), "utf8");

describe("one product story", () => {
  it("homepage sections run Hero→Problem→Solution→How→Workspace→Safety→Platform→Pilot", () => {
    const index = read("src/pages/Index.tsx");
    const markers = [
      'id="product"', 'id="problem"', 'id="solution"', 'id="how-it-works"',
      'id="workspace"', 'id="security"', 'id="platform"', 'id="pilot"',
    ];
    const positions = markers.map((m) => index.indexOf(m));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((a, b) => a - b)).toEqual(positions);
  });

  it("keeps assistive positioning and honest pilot status", () => {
    for (const f of ["src/pages/Index.tsx", "src/pages/Vision.tsx", "src/pages/Security.tsx"]) {
      const text = read(f);
      expect(text, f).toContain("No live-patient pilot is running yet");
    }
    expect(read("src/pages/Index.tsx")).toContain("Assistive, not autonomous");
  });

  it("labels platform items as roadmap, not live products", () => {
    const index = read("src/pages/Index.tsx");
    expect(index).toContain("Roadmap — not live");
    expect(index).toContain("FHIR/ABDM integration is on the roadmap, not yet live");
    expect(read("src/pages/Vision.tsx")).toContain("Roadmap — not live");
  });

  it("security page claims no certification and routes exist", () => {
    const security = read("src/pages/Security.tsx");
    expect(security).toContain("no certification is claimed yet");
    expect(security).toContain("never a silent all-clear");
    expect(read("src/App.tsx")).toContain('path="/security"');
    expect(read("src/components/Navbar.tsx")).toContain('path: "/security"');
  });

  it("public story files carry no fabricated stats or compliance badges", () => {
    const banned = [
      "Clinics Live", "Notes Generated", "2,847", "Mumbai DC", "TLS 1.3",
      "Enterprise-Grade", "MCI Guidelines Followed", "Signed DPA",
      "end-to-end encryption", "100% Compliant", "Add Paracetamol",
      "One-click lab orders", "SMS and WhatsApp delivery",
    ];
    for (const f of [
      "src/pages/Index.tsx", "src/pages/Vision.tsx", "src/pages/Security.tsx",
      "src/components/TrustBar.tsx", "src/components/TrustSection.tsx",
      "src/components/Navbar.tsx", "src/components/SEO.tsx",
    ]) {
      const text = read(f);
      for (const phrase of banned) {
        expect(text, `${f} must not contain "${phrase}"`).not.toContain(phrase);
      }
    }
  });
});
