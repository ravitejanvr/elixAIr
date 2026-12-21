import {describe,it,expect} from "vitest";import {buildBrief,signOff,DEMO_INTAKE,detectRedFlags} from "../features/previsit-brief/engine";
describe("previsit brief",()=>{
 it("red flag chest pain multilingual",()=>{expect(detectRedFlags({...DEMO_INTAKE,chiefComplaint:"ఛాతీ నొప్పి"})[0].code).toBe("RF-CHEST-PAIN")});
 it("interaction known pair + SNOMED coding",async()=>{const b=await buildBrief(DEMO_INTAKE);expect(b.interaction.flags.length).toBeGreaterThan(0);expect(b.symptoms[0].code).toBe("386661006")});
 it("loud failure never clean",async()=>{const b=await buildBrief(DEMO_INTAKE,async()=>{throw new Error("404")});expect(b.interaction.status).toBe("unavailable");expect(b.requiresManualReview).toBe(true)});
 it("sign-off requires override reason when flagged, audit appended",async()=>{const b=await buildBrief(DEMO_INTAKE);expect(()=>signOff(b,"dr1")).toThrow();const s=signOff(b,"dr1","Reviewed bleeding risk");expect(s.signOff.status).toBe("overridden");expect(s.audit.length).toBe(2)});
});
