import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const src = readFileSync("src/features/previsit-brief/PreVisitBriefCard.tsx", "utf8");
describe("modern brief card", () => {
  it("alert strip, two columns, nothing important collapsed, sticky sign-off", () => {
    expect(src).toContain('data-testid="alert-strip"');
    expect(src).toContain("md:grid-cols-2");
    expect(src).toContain("<section aria-label={t.unmappedTitle}");
    expect(src).not.toContain("<details");
    expect(src).toContain("t.historyTitle");
    expect(src).toContain("checkNewPrescription");
    expect(src).toContain('data-testid="sticky-signoff"');
    expect(src).toContain("sticky bottom-0");
  });
});
