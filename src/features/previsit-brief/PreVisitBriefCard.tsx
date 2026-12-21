import {useState} from "react";import type {PreVisitBrief} from "./types";import {signOff} from "./engine";
export default function PreVisitBriefCard({brief:initial}:{brief:PreVisitBrief}){
 const[brief,setBrief]=useState(initial);const[reason,setReason]=useState("");const[err,setErr]=useState("");
 return <section aria-label="Pre-visit brief" style={{border:"1px solid #ccc",borderRadius:12,padding:16,maxWidth:760}}>
  <h2>Pre-Visit Brief — {brief.patientRef}</h2><p>{brief.summary}</p>
  {brief.redFlags.map(f=><p key={f.code} role="alert">⚠ {f.label}: {f.action}</p>)}
  <p>Symptoms: {brief.symptoms.map(s=>`${s.text}${s.code?` [SNOMED ${s.code}]`:" [uncoded]"}`).join(", ")}</p>
  <p>Interaction: {brief.interaction.status==="unavailable"?`NOT CHECKED — ${brief.interaction.error}`:brief.interaction.flags.length?brief.interaction.flags.map(f=>`${f.drug_a}+${f.drug_b}: ${f.description}`).join("; "):"No known pair in local check"}</p>
  {brief.signOff.status==="pending"?<><input aria-label="Override reason" value={reason} onChange={e=>setReason(e.target.value)} placeholder="Override reason (required if flagged)"/>
  <button onClick={()=>{try{setBrief(signOff(brief,"doctor-demo",reason||undefined))}catch(e){setErr(String(e))}}}>Doctor sign-off</button>{err&&<p role="alert">{err}</p>}</>
  :<p>Signed: {brief.signOff.status} by {brief.signOff.doctorRef} {brief.signOff.signedAt}</p>}
  <details><summary>Audit ledger</summary>{brief.audit.map((a,i)=><p key={i}>{a.at} {a.event} {a.detail}</p>)}</details>
 </section>}
