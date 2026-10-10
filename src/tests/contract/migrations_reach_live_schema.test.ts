/**
 * Contract Test — every migrated table/column actually reflects in the live schema
 * (ROADMAP item 31)
 *
 * WHY THIS EXISTS
 * ----------------
 * Found 2026-10-10: item 11's migration (`20261009120000_previsit_brief_demo.sql`,
 * merged 2026-10-09, its own tests passing, recorded "Done" in ROADMAP.md) never
 * actually reached the live database. Root cause: this repo's CI `deploy` job has
 * never worked (fails at `supabase link` on every run in this repo's history,
 * confirmed by reading them) — Lovable Cloud's real deploy pipeline only applies
 * schema changes made through Lovable's own editor/agent, not commits that arrive
 * purely via GitHub sync. A migration can be merged, reviewed, and tested while
 * silently never running against the live database, with nothing short of a
 * runtime `PGRST205`/`42703` ever surfacing it — the sixth instance of this
 * project's "component silently masks its own failure" pattern (see CLAUDE.md).
 *
 * WHAT IT CHECKS
 * --------------
 * `src/integrations/supabase/types.ts` is auto-generated FROM the live database,
 * not from git (confirmed by item 29's decision record: it had `insights_articles`
 * correctly before any migration file for it existed in git). So for every
 * `CREATE TABLE`/`ADD COLUMN` across all of `supabase/migrations/*.sql`, this
 * asserts the resulting table/column is actually present in `types.ts` — i.e. that
 * Lovable's pipeline has actually run against it, not just that the SQL file exists.
 *
 * THIS IS INTENTIONALLY A BLOCKING TEST, NOT AN OPT-IN LIVE CHECK
 * ----------------------------------------------------------------
 * Unlike `benchmark_parity.test.ts` (opt-in behind `RUN_PARITY_CHECK`, because it
 * needs live network + an authenticated session this sandbox often can't reach),
 * this test needs neither — `types.ts` is a file already committed to the repo. So
 * it runs as a normal, always-on contract test.
 *
 * A direct consequence, BY DESIGN: a PR that adds a new migration WILL fail this
 * test red until that migration has actually been applied (ask Lovable to deploy
 * it — see CLAUDE.md's standing rule) and `types.ts` regenerated to reflect it.
 * That is the fix, not a bug in the test — it forces "confirmed live" before
 * "mergeable," instead of letting a migration merge and silently never run.
 *
 * KNOWN_EXCEPTIONS below is for a table/column genuinely not expected to appear in
 * `types.ts` (e.g. created outside the `public` schema). Empty today — every
 * existing migration passes this check; nothing has been exempted to make it pass.
 */
import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ROOT = process.cwd();
const MIGRATIONS_DIR = join(ROOT, "supabase", "migrations");
const TYPES_PATH = join(ROOT, "src", "integrations", "supabase", "types.ts");

interface ColumnRef {
  table: string;
  column: string;
  file: string;
}

interface TableRef {
  table: string;
  file: string;
}

/** `{ table.column: reason }` or `{ table: reason }` for a deliberate, documented exemption. */
const KNOWN_EXCEPTIONS: Record<string, string> = {};

function parseMigrations(): { tables: TableRef[]; columns: ColumnRef[] } {
  const tables: TableRef[] = [];
  const columns: ColumnRef[] = [];
  const files = readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith(".sql")).sort();

  const createTableRe = /CREATE TABLE\s+(?:IF NOT EXISTS\s+)?public\.(\w+)/gi;
  const addColumnRe = /ALTER TABLE\s+(?:ONLY\s+)?public\.(\w+)\s+ADD COLUMN\s+(?:IF NOT EXISTS\s+)?(\w+)/gi;

  for (const file of files) {
    const text = readFileSync(join(MIGRATIONS_DIR, file), "utf8");
    for (const m of text.matchAll(createTableRe)) {
      tables.push({ table: m[1], file });
    }
    for (const m of text.matchAll(addColumnRe)) {
      columns.push({ table: m[1], column: m[2], file });
    }
  }
  return { tables, columns };
}

function tableBlock(typesSrc: string, table: string): string | null {
  const m = new RegExp(`^\\s{6}${table}:\\s*\\{`, "m").exec(typesSrc);
  if (!m) return null;
  return typesSrc.slice(m.index, m.index + 4000);
}

describe("Contract: migrated schema actually reaches the live database (ROADMAP item 31)", () => {
  const typesSrc = readFileSync(TYPES_PATH, "utf8");
  const { tables, columns } = parseMigrations();

  it("found at least one CREATE TABLE and one ADD COLUMN across migrations (sanity check on the parser itself)", () => {
    expect(tables.length).toBeGreaterThan(0);
    expect(columns.length).toBeGreaterThan(0);
  });

  it("every migrated table exists in the generated types (i.e. is actually live)", () => {
    const missing = tables.filter(
      t => !KNOWN_EXCEPTIONS[t.table] && tableBlock(typesSrc, t.table) === null,
    );
    expect(
      missing,
      missing
        .map(t => `${t.table} (from ${t.file}) is not in types.ts — ask Lovable to apply this migration, then re-check.`)
        .join("\n"),
    ).toEqual([]);
  });

  it("every migrated column exists in the generated types (i.e. is actually live)", () => {
    const missing = columns.filter(c => {
      if (KNOWN_EXCEPTIONS[`${c.table}.${c.column}`]) return false;
      const block = tableBlock(typesSrc, c.table);
      if (block === null) return true; // table itself missing — already reported above
      return !new RegExp(`\\b${c.column}\\b`).test(block);
    });
    expect(
      missing,
      missing
        .map(c => `${c.table}.${c.column} (from ${c.file}) is not in types.ts — ask Lovable to apply this migration, then re-check.`)
        .join("\n"),
    ).toEqual([]);
  });
});
