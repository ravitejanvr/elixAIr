import { useEffect, useState } from "react";
import { buildBrief, DEMO_INTAKE } from "./engine";
import PreVisitBriefCard from "./PreVisitBriefCard";
import type { PreVisitBrief } from "./types";

// Synthetic demo only — no real patient data.
export default function PreVisitDemo() {
  const [brief, setBrief] = useState<PreVisitBrief | null>(null);
  useEffect(() => { buildBrief(DEMO_INTAKE).then(setBrief); }, []);
  return (
    <main className="container mx-auto px-4 py-12">
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary">Synthetic demo</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">One-page brief before the consultation</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Patient intake in Telugu, Hindi or English becomes a structured brief with red flags,
          medication-safety checks and doctor sign-off. No real patient data is used here.
        </p>
      </div>
      {brief ? <PreVisitBriefCard brief={brief} /> : <p className="text-center text-sm text-muted-foreground">Loading synthetic demo…</p>}
    </main>
  );
}
