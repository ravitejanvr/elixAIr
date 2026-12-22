import { describe, it, expect } from "vitest";
import { checkInteractionsLocal, resolveDrug } from "../features/previsit-brief/interactions";
import { buildBrief, DEMO_INTAKE } from "../features/previsit-brief/engine";

const meds = (...names: string[]) => names.map((name) => ({ name }));

describe("drug interaction check", () => {
  it("warfarin + Bactrim alerts major bleeding/INR (brand mapped)", () => {
    const r = checkInteractionsLocal(meds("warfarin", "bactrim"));
    expect(r.status).toBe("ok");
    const f = r.flags.find((x) => x.drug_b.includes("trimethoprim"));
    expect(f?.severity).toBe("major");
    expect(f?.description).toMatch(/INR/);
    expect(f?.description).toMatch(/bleeding/i);
  });

  it("warfarin + Septran / co-trimoxazole written out also alert", () => {
    for (const name of ["Septran DS", "co-trimoxazole", "trimethoprim sulfamethoxazole"]) {
      const r = checkInteractionsLocal(meds("Warfarin 5mg", name));
      expect(r.flags.some((x) => x.severity === "major"), name).toBe(true);
    }
  });

  it("brand mapping: Ecosprin is aspirin (warfarin + Ecosprin major)", () => {
    expect(resolveDrug("Ecosprin 150")).toEqual(["aspirin"]);
    const r = checkInteractionsLocal(meds("warfarin", "Ecosprin 150"));
    expect(r.flags.some((x) => x.drug_b === "aspirin" && x.severity === "major")).toBe(true);
  });

  it("methotrexate + Bactrim and sildenafil + nitrate are major", () => {
    expect(checkInteractionsLocal(meds("methotrexate", "bactrim")).flags[0]?.severity).toBe("major");
    expect(checkInteractionsLocal(meds("Viagra", "Sorbitrate")).flags.some((f) => f.severity === "major")).toBe(true);
  });

  it("SSRI + tramadol (incl. Ultracet combination) alerts", () => {
    expect(checkInteractionsLocal(meds("sertraline", "tramadol")).flags.length).toBeGreaterThan(0);
    expect(checkInteractionsLocal(meds("escitalopram", "Ultracet")).flags.length).toBeGreaterThan(0);
  });

  it("unknown medicine is loud NOT CHECKED, never clean, flags still shown", () => {
    const r = checkInteractionsLocal(meds("warfarin", "bactrim", "Zqxwonderdrug"));
    expect(r.status).toBe("unavailable");
    expect(r.error).toMatch(/NOT CHECKED/);
    expect(r.error).toMatch(/Zqxwonderdrug/);
    expect(r.flags.some((f) => f.severity === "major")).toBe(true);
  });

  it("recognised pair with no curated rule is ok with no flags", () => {
    const r = checkInteractionsLocal(meds("paracetamol", "cetirizine"));
    expect(r).toEqual({ status: "ok", flags: [] });
  });

  it("duplicate ingredient under brand + generic is flagged", () => {
    const r = checkInteractionsLocal(meds("Ecosprin", "aspirin"));
    expect(r.flags.some((f) => /Duplicate aspirin/.test(f.description))).toBe(true);
  });

  it("single medicine is not_applicable", () => {
    expect(checkInteractionsLocal(meds("warfarin")).status).toBe("not_applicable");
  });

  it("brief with warfarin+bactrim requires manual review", async () => {
    const b = await buildBrief({
      ...DEMO_INTAKE,
      medications: meds("warfarin", "bactrim"),
      symptoms: ["Fever"],
      chiefComplaint: "fever",
    });
    expect(b.interaction.flags.some((f) => f.severity === "major")).toBe(true);
    expect(b.requiresManualReview).toBe(true);
  });
});

import {
  CURATED_RULE_COUNT, INTERACTION_RULES, INTERACTION_RULESET_VERSION,
  curatedInteractionSource,
} from "../features/previsit-brief/interactions";
import { readFileSync } from "node:fs";

describe("phase 3 interaction expansion", () => {
  it("ruleset is versioned and expanded", () => {
    expect(INTERACTION_RULESET_VERSION).toBe("curated-2026.12.22-2");
    expect(CURATED_RULE_COUNT).toBeGreaterThan(110);
    expect(curatedInteractionSource.version).toBe(INTERACTION_RULESET_VERSION);
  });
  it("new major pairs alert (brands and classes)", () => {
    const cases: [string, string][] = [
      ["warfarin", "sertraline"], ["apixaban", "Clopilet"], ["Rozavel", "Canditral"],
      ["morphine", "alprazolam"], ["pregabalin", "tramadol"], ["colchicine", "Claribid"],
      ["valproate", "lamotrigine"], ["phenytoin", "isoniazid"], ["clozapine", "Tegretol"],
      ["tacrolimus", "Forcan"], ["rifampicin", "estradiol"], ["gentamicin", "Lasix"],
      ["methotrexate", "leflunomide"], ["Telma", "Aldactone"], ["digoxin", "Claribid"],
    ];
    for (const [a, b] of cases) {
      const r = checkInteractionsLocal(meds(a, b));
      expect(r.flags.some((f) => f.severity === "major"), `${a}+${b}`).toBe(true);
    }
  });
  it("combination brands expand (Ecosprin Gold, Glycomet GP, Pan-D)", () => {
    expect(resolveDrug("Ecosprin Gold")).toEqual(["aspirin", "atorvastatin", "clopidogrel"]);
    expect(resolveDrug("Glycomet GP")).toEqual(["metformin", "glimepiride"]);
    const r = checkInteractionsLocal(meds("Pan-D", "escitalopram")); // domperidone+escitalopram QT
    expect(r.flags.some((f) => f.severity === "major")).toBe(true);
  });
  it("pharmacist review pack lists every rule", () => {
    const pack = readFileSync("docs/PHARMACIST_INTERACTION_REVIEW.md", "utf8");
    expect(pack).toContain(INTERACTION_RULESET_VERSION);
    for (const rule of INTERACTION_RULES) expect(pack).toContain(rule.description);
  });
});
