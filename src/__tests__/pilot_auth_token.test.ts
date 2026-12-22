import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { evaluateVisitToken } from "../../supabase/functions/_shared/visit_token_core";

const root = join(__dirname, "..", "..");
const now = new Date("2026-12-22T12:00:00Z");
const future = "2026-12-29T12:00:00Z";
const past = "2026-12-21T12:00:00Z";

describe("visit token evaluation (pilot phase 1)", () => {
  it("accepts an unexpired, unconsumed token for an open visit", () => {
    expect(
      evaluateVisitToken(
        { status: "registered", visit_token_expires_at: future, visit_token_consumed_at: null },
        now,
      ),
    ).toEqual({ ok: true });
  });
  it("rejects an expired token", () => {
    expect(
      evaluateVisitToken(
        { status: "registered", visit_token_expires_at: past, visit_token_consumed_at: null },
        now,
      ),
    ).toEqual({ ok: false, reason: "expired" });
  });
  it("rejects a consumed token even before expiry (single-use)", () => {
    expect(
      evaluateVisitToken(
        { status: "triage", visit_token_expires_at: future, visit_token_consumed_at: past },
        now,
      ),
    ).toEqual({ ok: false, reason: "consumed" });
  });
  it("rejects a visit already past intake", () => {
    expect(
      evaluateVisitToken(
        { status: "completed", visit_token_expires_at: future, visit_token_consumed_at: null },
        now,
      ),
    ).toEqual({ ok: false, reason: "processed" });
  });
});

describe("auth guard placement (pilot phase 1)", () => {
  it("no edge function keeps requireAuth inside its OPTIONS branch", () => {
    const fnDir = join(root, "supabase", "functions");
    const offenders: string[] = [];
    for (const name of readdirSync(fnDir)) {
      let src: string;
      try {
        src = readFileSync(join(fnDir, name, "index.ts"), "utf8");
      } catch {
        continue;
      }
      const m = src.match(/if\s*\(\s*req\.method\s*===?\s*["']OPTIONS["']\s*\)\s*\{/);
      if (!m || m.index === undefined) continue;
      let depth = 0;
      let i = m.index + m[0].length - 1;
      const start = i;
      for (; i < src.length; i++) {
        if (src[i] === "{") depth++;
        else if (src[i] === "}" && --depth === 0) break;
      }
      if (src.slice(start, i).includes("requireAuth")) offenders.push(name);
    }
    expect(offenders).toEqual([]);
  });
});

describe("token enforcement wiring (pilot phase 1)", () => {
  it.each(["validate-intake", "submit-intake", "submit-previsit-brief"])(
    "%s evaluates expiry/consumption",
    (fn) => {
      const src = readFileSync(join(root, "supabase", "functions", fn, "index.ts"), "utf8");
      expect(src).toContain("evaluateVisitToken");
      expect(src).toContain("visit_token_expires_at");
      expect(src).toContain("visit_token_consumed_at");
    },
  );
  it.each(["submit-intake", "submit-previsit-brief"])(
    "%s claims the token atomically",
    (fn) => {
      const src = readFileSync(join(root, "supabase", "functions", fn, "index.ts"), "utf8");
      expect(src).toContain('.is("visit_token_consumed_at", null)');
    },
  );
  it("migration adds expiry, consumption and one-brief-per-visit", () => {
    const sql = readFileSync(
      join(root, "supabase", "migrations", "20261222120000_pilot_visit_token_expiry.sql"),
      "utf8",
    );
    expect(sql).toContain("visit_token_expires_at");
    expect(sql).toContain("visit_token_consumed_at");
    expect(sql).toContain("uq_previsit_briefs_visit_id");
  });
});
