import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertTriangle } from "lucide-react";
import TypeformIntake from "./TypeformIntake";
import type { Language } from "../previsit-brief/types";
import { browserVisitStore } from "../visit-qr/visitToken";
import { decodeConfigParam } from "../speciality-config/config";

// Full-screen Typeform-feel intake, minimal chrome.
// - No ?visit= token: synthetic/local demo, brief shown on screen.
// - With ?visit= token (QR demo, see /qr-demo): token must be valid,
//   unexpired and unused; submitting consumes it and the brief appears in
//   the doctor view. Demo/local only — production must use the server
//   visit-token route (/pre-visit-brief) with hashed expiring tokens,
//   atomic consume, storage RLS, scanning, retention and DPDP records.
export default function IntakeFlowPage() {
  const [language, setLanguage] = useState<Language>("en");
  const [params] = useSearchParams();
  const token = params.get("visit");
  // ?config= carries the exact speciality/clinic/doctor config (admin preview
  // link); otherwise TypeformIntake uses the saved demo config / GP preset.
  const config = decodeConfigParam(params.get("config")) ?? undefined;
  const opened = useMemo(
    () => (token ? browserVisitStore().open(token) : null),
    [token],
  );

  if (token && opened && opened.status !== "valid") {
    const message =
      opened.status === "expired"
        ? "This intake link has expired. Please ask reception for a new QR code."
        : opened.status === "used"
          ? "This intake link has already been used. Please ask reception if you need a new one."
          : "This intake link is invalid. Please ask reception for a new QR code.";
    return (
      <div className="flex min-h-[100dvh] items-center justify-center p-6 text-center">
        <div className="max-w-sm space-y-3">
          <AlertTriangle className="mx-auto h-10 w-10 text-destructive" />
          <h1 className="text-lg font-semibold">Link not available</h1>
          <p className="text-sm text-muted-foreground">{message}</p>
        </div>
      </div>
    );
  }

  if (token && opened?.payload) {
    const payload = opened.payload;
    return (
      <TypeformIntake
        config={config}
        language={language}
        onLanguageChange={setLanguage}
        patientRef={payload.patientRef}
        onComplete={(brief) => {
          const result = browserVisitStore().submit(token, brief);
          if (result.ok === false) throw new Error("Visit link " + result.status);
        }}
      />
    );
  }

  return <TypeformIntake config={config} language={language} onLanguageChange={setLanguage} />;
}
