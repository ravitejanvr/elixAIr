import { useState } from "react";
import TypeformIntake from "./TypeformIntake";
import type { Language } from "../previsit-brief/types";

// Full-screen Typeform-feel intake, minimal chrome. Synthetic/local demo:
// real patient submission must use the visit-token route (/pre-visit-brief)
// once consent, storage, scanning and retention controls are in place.
export default function IntakeFlowPage() {
  const [language, setLanguage] = useState<Language>("en");
  return <TypeformIntake language={language} onLanguageChange={setLanguage} />;
}
