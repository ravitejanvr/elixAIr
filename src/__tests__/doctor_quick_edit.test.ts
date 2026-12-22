import {describe,it,expect} from "vitest"; import {readFileSync} from "fs";
import {applyDoctorQuickEdit, buildBrief, DEMO_INTAKE} from "@/features/previsit-brief/engine";
describe("doctor quick edit",()=>{
 it("fills missing age/sex, completes, audits",async()=>{
  const b=await buildBrief({...DEMO_INTAKE,language:"en"});
  expect(b.missingFields).toContain("patient_age");
  let n=applyDoctorQuickEdit(b,"patient_age","42","Dr Demo");
  n=applyDoctorQuickEdit(n,"patient_sex","Female","Dr Demo");
  expect(n.patientAge).toBe(42); expect(n.patientSex).toBe("Female");
  expect(n.missingFields).not.toContain("patient_age");
  expect(n.audit.some(a=>a.event==="doctor_quick_edit")).toBe(true);
 });
 it("adding medicine rechecks interactions; allergy none confirms",async()=>{
  const b=await buildBrief({...DEMO_INTAKE,language:"en",medications:[{name:"Warfarin"}],allergies:[]});
  const n=applyDoctorQuickEdit(b,"medications","Aspirin");
  expect(n.interaction.flags.length).toBeGreaterThan(0);
  const a=applyDoctorQuickEdit(b,"allergies","none");
  expect(a.allergiesConfirmed).toBe(true); expect(a.allergies).toEqual([]);
 });
 it("chips in card",()=>{const src=readFileSync("src/features/previsit-brief/PreVisitBriefCard.tsx","utf8");expect(src).toContain('data-testid="doctor-quick-edit"');expect(src).toContain("quickEditTitle")});
});
