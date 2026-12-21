import { describe, expect, it } from "vitest";
import * as fs from "fs";
import { resolveConfig } from "../features/speciality-config/config";

// Modern clinic customisation UI: SaaS settings layout with preset gallery
// and a live phone preview. Functionality and safety guardrails unchanged.
describe("modern clinic customisation UI", () => {
  const src = fs.readFileSync(
    "src/features/speciality-config/CustomiseDemoPage.tsx", "utf8",
  );

  it("has preset gallery, settings cards and live phone preview", () => {
    expect(src).toContain("Speciality preset");
    expect(src).toContain("Live preview");
    expect(src).toContain("PhonePreview");
    expect(src).toContain("Patient questions");
    expect(src).toContain("Red-flag checklist");
    expect(src).toContain("Doctor brief sections");
    expect(src).toContain("Advanced · config JSON");
    // Preview reflects the effective config, not static mock content.
    expect(src).toContain("effective.specialityQuestion[lang]");
    expect(src).toContain("stepsForConfig(effective)");
    expect(src).toContain("effective.briefSections.includes(s)");
  });

  it("keeps safety locks visible and enforced", () => {
    expect(src).toContain("Safety locked");
    expect(src).toContain("LOCKED_STEPS.includes(step)");
    expect(src).toContain("LOCKED_BRIEF_SECTIONS.includes(id)");
    expect(src).toContain("Safety checks always on");
    // Guardrails still hold even if a config tries to disable safety.
    const c = resolveConfig({
      doctor: {
        speciality: "diabetes",
        enabledSteps: ["chiefComplaint"],
        briefSections: ["summary"],
        languages: [],
        redFlagOptions: [],
      },
    });
    expect(c.enabledSteps).toEqual(
      expect.arrayContaining(["language", "chiefComplaint", "redFlags", "consent", "review"]),
    );
    expect(c.briefSections).toEqual(
      expect.arrayContaining(["redFlags", "interaction", "signOff"]),
    );
    expect(c.languages.length).toBeGreaterThan(0);
    expect(c.redFlagOptions.length).toBeGreaterThan(1);
  });

  it("keeps import/export and preview-link functionality", () => {
    expect(src).toContain("Copy layers JSON");
    expect(src).toContain("Import config");
    expect(src).toContain("encodeConfigParam(effective)");
    expect(src).toContain("Open patient intake preview");
    expect(src).not.toContain("SNOMED");
  });
});
