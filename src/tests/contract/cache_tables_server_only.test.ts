/**
 * Regression test (2026-10-02 sync-recovery audit): reasoning_cache /
 * knowledge_cache can hold case wording from real consultations. They must
 * stay server-only. The "Authenticated users can read {X} cache" SELECT
 * policies were created early (20260311215521 / 20260312050343) and never
 * dropped in git even after INSERT/UPDATE were later locked to service_role —
 * fixed live well before git had a record of it (see ROADMAP.md item 29).
 * Fails if any migration after the lock-down re-grants client access or adds
 * a client-facing policy.
 */
import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync } from "fs";
import { join } from "path";

const dir = join(__dirname, "../../../supabase/migrations");
const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();

for (const table of ["reasoning_cache", "knowledge_cache"]) {
  describe(`${table} is server-only`, () => {
    it("latest migration state revokes client access and adds no client policy", () => {
      const grant = new RegExp(`GRANT[^;]*ON\\s+(public\\.)?${table}\\s+TO[^;]*(anon|authenticated|public)`, "i");
      const revoke = new RegExp(`REVOKE[^;]*ON\\s+(public\\.)?${table}\\s+FROM[^;]*(anon|authenticated)`, "i");
      const clientPolicy = new RegExp(`CREATE POLICY[^;]*ON\\s+(public\\.)?${table}[^;]*TO\\s+(anon|authenticated|public)`, "i");
      const dropClientPolicy = new RegExp(`DROP POLICY[^;]*ON\\s+(public\\.)?${table}`, "i");

      let lastRevoke = -1;
      files.forEach((f, i) => {
        if (revoke.test(readFileSync(join(dir, f), "utf8"))) lastRevoke = i;
      });
      expect(lastRevoke, `no migration revokes client access on ${table}`).toBeGreaterThanOrEqual(0);

      for (const f of files.slice(lastRevoke + 1)) {
        const sql = readFileSync(join(dir, f), "utf8");
        expect(grant.test(sql), `${f} re-grants ${table}`).toBe(false);
        expect(
          clientPolicy.test(sql) && !dropClientPolicy.test(sql),
          `${f} adds a client-facing policy on ${table}`,
        ).toBe(false);
      }
    });
  });
}
