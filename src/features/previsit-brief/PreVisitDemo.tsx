import {useEffect,useState} from "react";import {buildBrief,DEMO_INTAKE} from "./engine";import PreVisitBriefCard from "./PreVisitBriefCard";import type {PreVisitBrief} from "./types";
// Patient intake placeholder: text + voice transcript field (Telugu/Hindi/English selector in spec); synthetic demo
export default function PreVisitDemo(){const[b,setB]=useState<PreVisitBrief|null>(null);useEffect(()=>{buildBrief(DEMO_INTAKE).then(setB)},[]);return b?<PreVisitBriefCard brief={b}/>:<p>Loading synthetic demo…</p>}
