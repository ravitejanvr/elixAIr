import { describe, expect, it } from "vitest";
import { editBrief, loadDemoCases, signOff, sortQueue } from "../features/doctor-demo/demoCases";

describe("doctor demo", () => {
  it("loads 3 synthetic cases, red-flag first", async () => {
    const cases = await loadDemoCases();
    expect(cases).toHaveLength(3);
    expect(cases[0].id).toBe("case-chest-pain");
    expect(cases[0].brief.redFlags.length).toBeGreaterThan(0);
    expect(cases[1].brief.interaction.flags.length).toBeGreaterThan(0);
    expect(cases[2].brief.redFlags).toHaveLength(0);
    expect(cases.every((c) => c.brief.patientRef.startsWith("SYNTHETIC-"))).toBe(true);
  });
  it("sortQueue is stable red-flag ordering regardless of input order", async () => {
    const cases = await loadDemoCases();
    expect(sortQueue([...cases].reverse())[0].id).toBe("case-chest-pain");
  });
  it("edit is audited and flagged sign-off needs a reason", async () => {
    const [flagged] = await loadDemoCases();
    const edited = editBrief(flagged.brief, "Edited summary", ["Aspirin"]);
    expect(edited.summary).toBe("Edited summary");
    expect(edited.audit.at(-1)?.event).toBe("doctor_edit");
    expect(() => signOff(flagged.brief, "doctor-demo-1")).toThrow();
    expect(signOff(flagged.brief, "doctor-demo-1", "ECG ordered").signOff.status).toBe("overridden");
  });
});
