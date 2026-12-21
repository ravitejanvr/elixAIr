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
