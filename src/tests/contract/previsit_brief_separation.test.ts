/**
 * Contract test (ROADMAP item 11): the Pre-Visit Brief demo path must never
 * write into `triage`, the live production self-intake table. This is a
 * narrow demo feature deliberately kept separate from production patient
 * data — pattern borrowed from must_not_miss_single_path.test.ts's
 * "no second rule set" structural check.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
import { join } from "path";

const REPO_ROOT = join(__dirname, "..", "..", "..");

const PREVISIT_BRIEF_FUNCTIONS = [
  "supabase/functions/previsit-brief-extract/index.ts",
  "supabase/functions/submit-previsit-brief/index.ts",
];

describe("previsit brief demo path never touches the live triage table", () => {
  it.each(PREVISIT_BRIEF_FUNCTIONS)("%s does not write to the triage table", (relPath) => {
    // Matches a table reference specifically (`.from("triage")`), not the
    // unrelated visit-status enum value "triage" that both functions
    // legitimately check as part of the status gate.
    const src = readFileSync(join(REPO_ROOT, relPath), "utf8");
    expect(src).not.toMatch(/from\(["']triage["']\)/);
  });

  it("writes only to previsit_briefs, never triage", () => {
    const src = readFileSync(join(REPO_ROOT, "supabase/functions/submit-previsit-brief/index.ts"), "utf8");
    expect(src).toMatch(/from\("previsit_briefs"\)/);
  });
});
