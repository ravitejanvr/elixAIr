import { useState } from "react";
import TypeformIntake from "./TypeformIntake";
import { INTAKE_STRINGS } from "./i18n";
import type { Language } from "../previsit-brief/types";

// Synthetic/local demo of the one-question intake. Real patient submission
// must use the visit-token route (/pre-visit-brief) once consent, storage,
// scanning and retention controls are in place. Language state lives here so
// the page header translates together with the flow when Telugu/Hindi is
// selected.
export default function IntakeFlowPage() {
  const [language, setLanguage] = useState<Language>("en");
  const t = INTAKE_STRINGS[language];
  return (
    <main className="container mx-auto px-4 py-12" lang={language}>
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary">{t.pageEyebrow}</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{t.pageTitle}</h1>
        <p className="mt-3 text-sm text-muted-foreground">{t.pageIntro}</p>
      </div>
      <TypeformIntake language={language} onLanguageChange={setLanguage} />
    </main>
  );
}
