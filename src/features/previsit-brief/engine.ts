import type {DoctorSignature,IntakeInput,PreVisitBrief,RedFlag,CodedTerm,InteractionResult} from "./types";
import {BRIEF_STRINGS} from "./i18n";
import {checkInteractionsLocal, resolveDrug} from "./interactions";
import {canonicalize} from "@/services/canonical";
import {intakeToPipelineInput, projectPipelineToBrief, evaluateIntakeSafety, type BriefProjection} from "./pipeline_adapter";
// Phase 1 guideline integration: the brief is a projection of the single
// clinical pipeline entrypoint (brief mode: deterministic stages, no LLM
// SOAP). Red-flag rules live in the shared must-not-miss evaluator inside
// the pipeline — no regex safety rules remain in this module.
export const BRIEF_PIPELINE_DEADLINE_MS=2500;
// SNOMED coding via the canonical map (same source the pipeline uses).
export const codeTerm=(text:string):CodedTerm=>{const f=canonicalize([text],"patient").features[0];return{text,system:"SNOMED CT",code:f?.snomed_id??null,status:f?.snomed_id?"coded":"uncoded"}};
/** Synchronous safety check (historical API): same adapter input and
 *  shared must-not-miss evaluator the pipeline safety stage uses.
 *  Negation-aware via the adapter ("no chest pain" cannot flag). */
export function detectRedFlags(i:IntakeInput):RedFlag[]{
 return evaluateIntakeSafety(i).redFlags}
// Curated local check (brand->generic + high-risk pairs, see interactions.ts)
// + loud failure if an external checker is unavailable or a medicine is
// unrecognised. Never silent clean.
export async function checkInteractions(meds:{name:string}[],checker?:()=>Promise<InteractionResult>):Promise<InteractionResult>{
 if(meds.length<2)return{status:"not_applicable",flags:[]};
 if(checker){try{return await checker()}catch(e){return{status:"unavailable",flags:[],error:`Interaction check unavailable: ${e instanceof Error?e.message:"error"} — NOT checked, manual review required`}}}
 return checkInteractionsLocal(meds);
}
async function runBriefPipeline(i:IntakeInput):Promise<{projection:BriefProjection|null;stabilised:ReturnType<typeof intakeToPipelineInput>["stabilised"];error?:string}>{
 const {input,stabilised}=intakeToPipelineInput(i);
 try{
  // Dynamic import keeps the orchestrator graph out of the intake bundle;
 // brief mode itself runs deterministic stages only (no LLM SOAP).
 const {runClinicalPipeline}=await import("@/services/pipeline");
 const output=await Promise.race([
   runClinicalPipeline(input,{mode:"brief"}),
   new Promise<never>((_,reject)=>setTimeout(()=>reject(new Error(`pipeline deadline ${BRIEF_PIPELINE_DEADLINE_MS}ms exceeded`)),BRIEF_PIPELINE_DEADLINE_MS)),
  ]);
  return{projection:projectPipelineToBrief(i,output),stabilised};
 }catch(e){
  // Structured INCOMPLETE, never a crash and never silent-clean: the
  // brief is still delivered, flagged for manual review by buildBrief.
  return{projection:null,stabilised,error:e instanceof Error?e.message:"pipeline unavailable"};
 }
}
export async function buildBrief(i:IntakeInput,checker?:()=>Promise<InteractionResult>):Promise<PreVisitBrief>{
 const [{projection,stabilised:stab,error:pipelineError},interaction]=await Promise.all([runBriefPipeline(i),checkInteractions(i.medications,checker)]);
 const redFlags=projection?.redFlags??[];
 const symptoms=projection?.symptoms??i.symptoms.map(codeTerm);
 const unmapped=stab.unmapped.filter(u=>!/red-flag checklist|consent given|documents provided|details:|family\/social history|brief preparation/i.test(u));
 const lowConfidence=stab.lowConfidence.map(e=>({text:e.matchedText,label:e.label,confidence:e.confidence}));
 const now=new Date().toISOString();
 return{id:`pvb-${Date.now()}`,createdAt:now,patientRef:i.patientRef,language:i.language,
 pipelineStatus:projection?.status??"INCOMPLETE",
 missingFields:projection?.missingFields??["pipeline"],
 doctorQuestions:projection?.doctorQuestions??[],
 summary:(()=>{const t=BRIEF_STRINGS[i.language].summary;return `${i.chiefComplaint}${i.duration?` (${i.duration})`:""}${i.severity?`, ${t.severity} ${i.severity}/5`:""}. ${t.meds}: ${i.medications.map(m=>m.name).join(", ")||t.noneStated}. ${t.allergies}: ${i.allergies.join(", ")||t.noneStated}.`})(),
 symptoms,history:i.history??[],unmapped,lowConfidence,negatedSymptoms:stab.negatedSymptoms.map(e=>e.label),medications:i.medications,allergies:i.allergies,conditions:i.conditions,redFlags,interaction,
 requiresManualReview:pipelineError!=null||redFlags.length>0||interaction.status==="unavailable"||interaction.flags.length>0,
 signOff:{status:"pending"},audit:[{event:"brief_created",at:now,detail:`lang=${i.language} pipeline=${projection?.status??"INCOMPLETE"}${pipelineError?` pipelineError=${pipelineError}`:""} redFlags=${redFlags.length} interaction=${interaction.status} unmapped=${unmapped.length} lowConf=${lowConfidence.length} coded=${symptoms.map(t=>`${t.text}:${t.system}:${t.code??"uncoded"}`).join(",")}`}]}}
export interface SignOffOptions{doctorRef:string;doctorName:string;signature:DoctorSignature;signedAt?:string}
const deriveInitials=(name:string)=>name.replace(/^(dr\.?|doctor)\s+/i,"").split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).map(w=>w[0].toUpperCase()).slice(0,3).join("");
const certId=(seed:string)=>{let h=5381;for(let i=0;i<seed.length;i++)h=((h<<5)+h+seed.charCodeAt(i))>>>0;return`cert-${h.toString(16).padStart(8,"0")}`};
export function signOff(b:PreVisitBrief,doctor:string|SignOffOptions,overrideReason?:string):PreVisitBrief{
 if(b.requiresManualReview&&!overrideReason?.trim())throw new Error("Override reason required when red flags / interaction issues present");
 const opts:SignOffOptions=typeof doctor==="string"?{doctorRef:doctor,doctorName:doctor,signature:{method:"typed",value:doctor}}:doctor;
 if(!opts.doctorName.trim())throw new Error("Named doctor required for sign-off");
 if(!opts.signature?.value.trim())throw new Error("Doctor signature required for sign-off");
 if(opts.signature.method==="style"&&!opts.signature.styleId)throw new Error("Signature style required for adopted signature");
 const at=opts.signedAt??new Date().toISOString();const status=overrideReason?"overridden":"signed";
 const signature={...opts.signature,fullName:opts.signature.fullName?.trim()||opts.doctorName.trim(),initials:(opts.signature.initials?.trim()||deriveInitials(opts.doctorName)).toUpperCase()};
 const certificate={id:certId(`${b.id}|${opts.doctorRef}|${at}|${signature.method}|${signature.styleId??""}`),briefId:b.id,signerRef:opts.doctorRef,signerName:opts.doctorName.trim(),initials:signature.initials,method:signature.method,styleId:signature.styleId,signedAt:at};
 return{...b,signOff:{status,doctorRef:opts.doctorRef,doctorName:opts.doctorName.trim(),signature,certificate,overrideReason,signedAt:at},audit:[...b.audit,{event:status,at,detail:`doctor=${opts.doctorName.trim()} (${opts.doctorRef}) signature=${signature.method}${signature.styleId?` style=${signature.styleId}`:""} initials=${signature.initials} certificate=${certificate.id}${overrideReason?` reason=${overrideReason}`:""}`}]};
}
export const DEMO_INTAKE:IntakeInput={patientRef:"SYNTHETIC-001",language:"te",chiefComplaint:"Fever and cough",symptoms:["Fever","Cough"],duration:"3 days",severity:3,medications:[{name:"Paracetamol",dose:"500mg"},{name:"Warfarin"},{name:"Aspirin"}],allergies:["Penicillin"],conditions:["Diabetes"],freeText:"Synthetic demo only"};

/** Post-prescription gate: check a NEW prescription against current
 *  medicines and recorded allergies before it is finalised. Loud failure
 *  (status unavailable) is preserved from the local checker. */
export function checkNewPrescription(
  brief: Pick<PreVisitBrief, "medications" | "allergies">,
  newMedications: { name: string }[],
): InteractionResult {
  const allergyFlags = newMedications.flatMap((m) =>
    brief.allergies
      .filter((a) => a.trim() && m.name.toLowerCase().includes(a.trim().toLowerCase()))
      .map((a) => ({
        drug_a: m.name, drug_b: a, severity: "major",
        description: `New prescription matches recorded allergy: ${a}. Do not prescribe without senior review.`,
      })));
  const combined = checkInteractionsLocal([...brief.medications, ...newMedications]);
  // Only flags involving at least one new medicine belong to this gate;
  // pre-existing pairs were already shown in the pre-visit check.
  const newNames = new Set(newMedications.flatMap((m) =>
    [m.name.toLowerCase(), ...(resolveDrug(m.name) ?? [])]));
  const flags = combined.flags.filter((f) =>
    [...newNames].some((n) => f.drug_a.toLowerCase().includes(n) || f.drug_b.toLowerCase().includes(n)
      || n.includes(f.drug_a.toLowerCase()) || n.includes(f.drug_b.toLowerCase())));
  return { ...combined, flags: [...allergyFlags, ...flags] };
}

export type QuickEditField="patient_age"|"patient_sex"|"duration"|"severity"|"medications"|"allergies";
/** Doctor quick-edit: fill a missing brief field in one tap/type, audited.
 *  Adding a medicine re-runs the local interaction check immediately. */
export function applyDoctorQuickEdit(b:PreVisitBrief,field:QuickEditField,value:string,doctorName="Doctor"):PreVisitBrief{
 const v=value.trim(); if(!v) throw new Error("Quick-edit value required");
 const next:PreVisitBrief={...b,missingFields:(b.missingFields??[]).filter(f=>f!==field)};
 if(field==="patient_age"){const age=Number(v); if(!Number.isInteger(age)||age<0||age>130) throw new Error("Enter age in years"); next.patientAge=age;}
 if(field==="patient_sex") next.patientSex=v;
 if(field==="duration") next.duration=v;
 if(field==="severity"){const sev=Number(v); if(![1,2,3,4,5].includes(sev)) throw new Error("Severity must be 1-5"); next.severity=sev as 1|2|3|4|5;}
 if(field==="medications"){next.medications=[...b.medications,...v.split(",").map(x=>x.trim()).filter(Boolean).map(name=>({name}))]; next.interaction=checkInteractionsLocal(next.medications);}
 if(field==="allergies") next.allergiesConfirmed=true; next.allergies=v.toLowerCase()==="none"?[]:[...b.allergies,...v.split(",").map(x=>x.trim()).filter(Boolean)];
 if((next.missingFields??[]).length===0) next.pipelineStatus="COMPLETE";
 next.requiresManualReview=next.redFlags.length>0||next.interaction.status==="unavailable"||next.interaction.flags.length>0;
 const at=new Date().toISOString();
 next.audit=[...b.audit,{event:"doctor_quick_edit",at,detail:`doctor=${doctorName} field=${field} value=${v}`}];
 return next;
}
