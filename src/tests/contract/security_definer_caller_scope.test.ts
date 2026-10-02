/**
 * Regression test (2026-10-02 sync-recovery audit): has_role() and
 * is_clinic_member() are SECURITY DEFINER and callable by anon/authenticated.
 * They used to answer for ANY passed-in user id, letting a caller probe other
 * users' roles and clinic membership (fixed live well before git had a record
 * of it — see ROADMAP.md item 29). increment_lexicon_usage() defaulted to
 * PUBLIC EXECUTE.
 *
 * Class of mistake guarded: any SECURITY DEFINER function that takes a user
 * id argument must scope the answer to auth.uid() (or service role), and
 * write-side helpers must not be executable by anon/authenticated.
 *
 * Static check over the migration history: the LATEST definition of each
 * function must contain the caller-scope guard, and the latest grant state
 * for increment_lexicon_usage must revoke anon/authenticated.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const dir = join(__dirname, "../../../supabase/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
const all = files.map((f) => readFileSync(join(dir, f), "utf8"));

function latestDefinition(fn: string): string | null {
  const re = new RegExp(`CREATE\\s+OR\\s+REPLACE\\s+FUNCTION\\s+public\\.${fn}\\s*\\(([\\s\\S]*?)\\$function\\$([\\s\\S]*?)\\$function\\$`, "gi");
  let last: string | null = null;
  for (const sql of all) for (const m of sql.matchAll(re)) last = m[0];
  return last;
}

const UUID_FN_GUARDS = ["has_role", "is_clinic_member"];

describe("SECURITY DEFINER caller scoping", () => {
  for (const fn of UUID_FN_GUARDS) {
    it(`${fn} answers only for auth.uid() or service role`, () => {
      const def = latestDefinition(fn);
      expect(def, `no migration defines ${fn}`).not.toBeNull();
      expect(def!).toMatch(/_user_id\s*=\s*auth\.uid\(\)/i);
      expect(def!).toMatch(/service_role/i);
    });
  }

  it("increment_lexicon_usage is not executable by anon/authenticated", () => {
    let revoked = false;
    for (const sql of all) {
      if (/REVOKE\s+EXECUTE\s+ON\s+FUNCTION\s+public\.increment_lexicon_usage[\s\S]*?FROM[^;]*\banon\b[^;]*\bauthenticated\b/i.test(sql)) revoked = true;
      if (/GRANT\s+EXECUTE\s+ON\s+FUNCTION\s+public\.increment_lexicon_usage[^;]*TO[^;]*\b(anon|authenticated|public)\b/i.test(sql)) revoked = false;
    }
    expect(revoked).toBe(true);
  });
});
