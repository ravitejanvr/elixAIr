export type Language="en"|"te"|"hi";
export interface Medication{name:string;dose?:string;frequency?:string;rxcui?:string}
export interface HistoryLine{symptom:string;category:string;question:string;answer:string}
export interface IntakeInput{patientRef:string;language:Language;chiefComplaint:string;symptoms:string[];duration?:string;severity?:1|2|3|4|5;medications:Medication[];allergies:string[];conditions:string[];freeText?:string;voiceTranscript?:string;history?:HistoryLine[]}
export interface RedFlag{code:string;label:string;action:string}
export interface CodedTerm{text:string;system:"SNOMED CT";code:string|null;status:"coded"|"uncoded"}
export interface InteractionResult{status:"ok"|"unavailable"|"not_applicable";flags:{drug_a:string;drug_b:string;severity:string;description:string}[];error?:string}
export interface DoctorIdentity{id:string;name:string}
export interface DoctorSignature{method:"drawn"|"typed"|"style";value:string;styleId?:string;fullName?:string;initials?:string}
export interface SigningCertificate{id:string;briefId:string;signerRef:string;signerName:string;initials?:string;method:DoctorSignature["method"];styleId?:string;signedAt:string}
export interface ParseNote{text:string;label:string;confidence:number}
export interface PreVisitBrief{allergiesConfirmed?:boolean;patientAge?:number;patientSex?:string;duration?:string;severity?:1|2|3|4|5;pipelineStatus?:"COMPLETE"|"INCOMPLETE";missingFields?:string[];doctorQuestions?:string[];history?:HistoryLine[];unmapped?:string[];lowConfidence?:ParseNote[];negatedSymptoms?:string[];id:string;createdAt:string;patientRef:string;language:Language;summary:string;symptoms:CodedTerm[];medications:Medication[];allergies:string[];conditions:string[];redFlags:RedFlag[];interaction:InteractionResult;requiresManualReview:boolean;signOff:{status:"pending"|"signed"|"overridden";doctorRef?:string;doctorName?:string;signature?:DoctorSignature;certificate?:SigningCertificate;overrideReason?:string;signedAt?:string};audit:{event:string;at:string;detail:string}[]}
