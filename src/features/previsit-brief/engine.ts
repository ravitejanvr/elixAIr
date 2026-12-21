import type {DoctorSignature,IntakeInput,PreVisitBrief,RedFlag,CodedTerm,InteractionResult} from "./types";
import {BRIEF_STRINGS} from "./i18n";
import {checkInteractionsLocal, resolveDrug} from "./interactions";
import {stabiliseText} from "../intake-flow/stabilise";
// Deterministic must-not-miss (assistive only, doctor decides)
const RULES:{re:RegExp;flag:RedFlag}[]=[
{re:/chest pain|ఛాతీ నొప్పి|सीने में दर्द/i,flag:{code:"RF-CHEST-PAIN",label:"Chest pain — rule out ACS",action:"ECG, vitals, escalate per protocol"}},
{re:/breath|shortness|శ్వాస|साँस/i,flag:{code:"RF-BREATHLESS",label:"Breathing difficulty",action:"SpO2, respiratory exam, urgent review"}},
{re:/weakness|slurred|face droop|పక్షవాతం|लकवा/i,flag:{code:"RF-STROKE",label:"Possible stroke symptoms",action:"FAST assessment, immediate escalation"}},
{re:/suicid|self.harm|ఆత్మహత్య|आत्महत्या/i,flag:{code:"RF-SELF-HARM",label:"Self-harm risk disclosed",action:"Safety assessment, do not leave alone"}},
{re:/bleed|blood vomit|రక్తం|खून/i,flag:{code:"RF-BLEED",label:"Bleeding reported",action:"Assess severity/source urgently"}},
{re:/pregnan.*(pain|bleed)|గర్భం/i,flag:{code:"RF-PREG",label:"Pregnancy with pain/bleeding",action:"Urgent obstetric review"}},
{re:/low blood sugar|hypoglyc|షుగర్ తగ్గ|शुगर कम/i,flag:{code:"RF-HYPOGLYCAEMIA",label:"Low blood sugar episode reported",action:"Check glucose, review diabetes medicines urgently"}},
{re:/foot (wound|ulcer)|పాదాల గాయం|पैर का घाव/i,flag:{code:"RF-FOOT-ULCER",label:"Foot wound/ulcer in diabetes context",action:"Examine foot, assess infection and circulation"}},
{re:/faint|palpitation|మూర్ఛపోవడం|बेहोशी/i,flag:{code:"RF-SYNCOPE",label:"Fainting or palpitations reported",action:"ECG, BP lying/standing, urgent cardiac review"}},
{re:/baby.*fever|child.*fever|poor feeding|పిల్లలకు జ్వరం|बच्चे को बुखार/i,flag:{code:"RF-CHILD-FEVER",label:"Child fever with poor feeding",action:"Assess hydration and danger signs urgently"}},
{re:/reduced (baby|fetal) movement|baby movements reduced|బిడ్డ కదలికలు తగ్గ|बच्चे की हलचल कम/i,flag:{code:"RF-FETAL-MOVEMENT",label:"Reduced fetal movements",action:"Urgent obstetric assessment today"}},
{re:/severe headache|vision changes|తీవ్రమైన తలనొప్పి|तेज़ सिर दर्द/i,flag:{code:"RF-HEADACHE-VISION",label:"Severe headache / vision changes",action:"Check BP, urgent review (pre-eclampsia if pregnant)"}},
];
// SNOMED hook: local fixture only; production must call terminology-service
const SNOMED:Record<string,string>={fever:"386661006",cough:"49727002","chest pain":"29857009",headache:"25064002","stomach pain":"21522001",diabetes:"73211009",hypertension:"38341003",asthma:"195967001"};
export const codeTerm=(text:string):CodedTerm=>{const c=SNOMED[text.toLowerCase().trim()];return{text,system:"SNOMED CT",code:c??null,status:c?"coded":"uncoded"}};
export function detectRedFlags(i:IntakeInput):RedFlag[]{
 // Negation-aware: "no chest pain" must not flag. Checklist text in
 // freeText is canonical positive wording and still flags via stabilise.
 const hay=[i.chiefComplaint,...i.symptoms,i.freeText??"",i.voiceTranscript??""].join(". ");
 const stab=stabiliseText(hay);
 const positive=new Set(stab.redFlagPhrases.map(e=>e.label));
 const negated=new Set(stab.negatedSymptoms.map(e=>e.label.toLowerCase()));
 return RULES.filter(r=>{
   if(!r.re.test(hay))return false;
   // Suppress when the only evidence is a negated mention.
   const label=r.flag.label.toLowerCase();
   if([...negated].some(n=>label.includes(n))&&positive.size===0)return false;
   return true;
 }).map(r=>r.flag)}
// Curated local check (brand->generic + high-risk pairs, see interactions.ts)
// + loud failure if an external checker is unavailable or a medicine is
// unrecognised. Never silent clean.
export async function checkInteractions(meds:{name:string}[],checker?:()=>Promise<InteractionResult>):Promise<InteractionResult>{
 if(meds.length<2)return{status:"not_applicable",flags:[]};
 if(checker){try{return await checker()}catch(e){return{status:"unavailable",flags:[],error:`Interaction check unavailable: ${e instanceof Error?e.message:"error"} — NOT checked, manual review required`}}}
 return checkInteractionsLocal(meds);
}
export async function buildBrief(i:IntakeInput,checker?:()=>Promise<InteractionResult>):Promise<PreVisitBrief>{
 const redFlags=detectRedFlags(i);const interaction=await checkInteractions(i.medications,checker);
 const stab=stabiliseText([i.chiefComplaint,i.freeText??"",i.voiceTranscript??""].join(". "));
 const unmapped=stab.unmapped.filter(u=>!/red-flag checklist|consent given|documents provided|details:/i.test(u));
 const lowConfidence=stab.lowConfidence.map(e=>({text:e.matchedText,label:e.label,confidence:e.confidence}));
 const now=new Date().toISOString();
 return{id:`pvb-${Date.now()}`,createdAt:now,patientRef:i.patientRef,language:i.language,
 summary:(()=>{const t=BRIEF_STRINGS[i.language].summary;return `${i.chiefComplaint}${i.duration?` (${i.duration})`:""}${i.severity?`, ${t.severity} ${i.severity}/5`:""}. ${t.meds}: ${i.medications.map(m=>m.name).join(", ")||t.noneStated}. ${t.allergies}: ${i.allergies.join(", ")||t.noneStated}.`})(),
 symptoms:i.symptoms.map(codeTerm),history:i.history??[],unmapped,lowConfidence,negatedSymptoms:stab.negatedSymptoms.map(e=>e.label),medications:i.medications,allergies:i.allergies,conditions:i.conditions,redFlags,interaction,
 requiresManualReview:redFlags.length>0||interaction.status==="unavailable"||interaction.flags.length>0,
 signOff:{status:"pending"},audit:[{event:"brief_created",at:now,detail:`lang=${i.language} redFlags=${redFlags.length} interaction=${interaction.status} unmapped=${unmapped.length} lowConf=${lowConfidence.length} coded=${i.symptoms.map(codeTerm).map(t=>`${t.text}:${t.system}:${t.code??"uncoded"}`).join(",")}`}]};
}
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
