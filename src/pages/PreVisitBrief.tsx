/**
 * Pre-Visit Brief — patient-facing intake (ROADMAP item 11).
 *
 * Narrow, one-language (English) demo of: free-text intake → LLM extraction
 * with provenance tags → missing-info follow-up → brief → stored for the
 * doctor. Deliberately separate from the live production chip-tap intake
 * (`PatientSelfIntake.tsx` / `/patient-intake`), which this page does not
 * touch — see src/tests/contract/previsit_brief_separation.test.ts.
 *
 * English-only is a deliberate scope choice, not a shortcut around something
 * robust: `language_processor.ts`'s multi-lingual support is itself
 * demo-grade outside en/hi/te/ta with no real translation behind it.
 */
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import SEO from "@/components/SEO";
import { AlertTriangle, CheckCircle2, Loader2 } from "lucide-react";
import { buildPrevisitBrief } from "@/services/previsit_brief/build_brief";
import type { ExtractedField } from "../../supabase/functions/_shared/previsit_extraction.ts";
import type { MissingField } from "@/services/context_engine/context_completion";

type Step = "intake" | "followup" | "submitting" | "done" | "error";

const MAX_FOLLOW_UP_QUESTIONS = 2;

export default function PreVisitBrief() {
  const [searchParams] = useSearchParams();
  const visitToken = searchParams.get("token");

  const [visitValid, setVisitValid] = useState<boolean | null>(null);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [patientId, setPatientId] = useState<string | null>(null);

  const [step, setStep] = useState<Step>("intake");
  const [rawText, setRawText] = useState("");
  const [fields, setFields] = useState<ExtractedField[]>([]);
  const [droppedFields, setDroppedFields] = useState<string[]>([]);
  const [followUpQuestions, setFollowUpQuestions] = useState<MissingField[]>([]);
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!visitToken) { setVisitValid(false); return; }
    (async () => {
      const { data, error } = await supabase.functions.invoke("validate-intake", {
        body: { visit_token: visitToken },
      });
      if (error || !data?.visit_id) {
        setVisitValid(false);
      } else {
        setVisitValid(true);
        setVisitId(data.visit_id);
        setPatientId(data.patient_id ?? null);
      }
    })();
  }, [visitToken]);

  const handleExtract = async () => {
    if (!visitToken || !rawText.trim()) return;
    setStep("submitting");
    setErrorMessage(null);
    try {
      const { data, error } = await supabase.functions.invoke("previsit-brief-extract", {
        body: { visit_token: visitToken, raw_text: rawText },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);

      const extractedFields: ExtractedField[] = data.fields ?? [];
      setFields(extractedFields);
      setDroppedFields(data.dropped_fields ?? []);

      if (!patientId) throw new Error("Missing patient context");
      const draftBrief = await buildPrevisitBrief({
        visit_id: data.visit_id,
        patient_id: patientId,
        raw_text: rawText,
        extracted_fields: extractedFields,
        dropped_fields: data.dropped_fields ?? [],
      });

      const questions = draftBrief.missing_fields
        .filter(m => m.suggested_questions && m.suggested_questions.length > 0)
        .slice(0, MAX_FOLLOW_UP_QUESTIONS);

      if (questions.length > 0) {
        setFollowUpQuestions(questions);
        setStep("followup");
      } else {
        await submitBrief(extractedFields, data.dropped_fields ?? [], data.visit_id);
      }
    } catch (e) {
      console.error("Pre-visit brief error:", e);
      setErrorMessage("We could not prepare your brief just now. Please try again, or tell reception when you arrive.");
      setStep("error");
    }
  };

  const submitBrief = async (
    baseFields: ExtractedField[],
    baseDropped: string[],
    resolvedVisitId: string,
  ) => {
    if (!patientId) return;
    setStep("submitting");
    try {
      // Follow-up answers are the patient's own literal text, so the value
      // and source_quote are identical by construction — no LLM involved,
      // no hallucination risk to guard against.
      const followUpFields: ExtractedField[] = Object.entries(followUpAnswers)
        .filter(([, answer]) => answer.trim().length > 0)
        .map(([field, answer], i) => ({
          field_name: `followup[${i}]:${field}`,
          value: answer,
          source_quote: answer,
        }));

      const finalBrief = await buildPrevisitBrief({
        visit_id: resolvedVisitId,
        patient_id: patientId,
        raw_text: rawText,
        extracted_fields: [...baseFields, ...followUpFields],
        dropped_fields: baseDropped,
      });

      const { error } = await supabase.functions.invoke("submit-previsit-brief", {
        body: { visit_token: visitToken, brief: finalBrief },
      });
      if (error) throw new Error(error.message);

      setStep("done");
    } catch (e) {
      console.error("Pre-visit brief error:", e);
      setErrorMessage("We could not prepare your brief just now. Please try again, or tell reception when you arrive.");
      setStep("error");
    }
  };

  // ── Invalid link ──
  if (visitValid === false) {
    return (
      <div className="page-hero min-h-screen bg-background flex items-center justify-center p-4">
        <SEO title="Pre-Visit Brief | DATAelixAIr" description="Tell us what is bringing you in today." noindex />
        <Card className="max-w-sm w-full text-center">
          <CardContent className="pt-8 pb-6 space-y-3">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
            <h2 className="text-lg font-semibold text-foreground">Invalid link</h2>
            <p className="text-sm text-muted-foreground">This intake link is invalid or has expired. Please ask reception for a new link.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Loading token ──
  if (visitValid === null) {
    return (
      <div className="page-hero min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  // ── Done ──
  if (step === "done") {
    return (
      <div className="page-hero min-h-screen bg-background flex items-center justify-center p-4">
        <SEO title="Pre-Visit Brief Complete | DATAelixAIr" description="Your pre-visit brief has been submitted." noindex />
        <Card className="max-w-sm w-full text-center">
          <CardContent className="pt-8 pb-6 space-y-3">
            <CheckCircle2 className="h-14 w-14 text-primary mx-auto" />
            <h2 className="text-xl font-semibold text-foreground">Thank you!</h2>
            <p className="text-sm text-muted-foreground">Your pre-visit brief has been prepared for your doctor.</p>
            <p className="text-xs text-muted-foreground">You may close this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="page-hero min-h-screen bg-background flex items-center justify-center p-4">
      <SEO title="Pre-Visit Brief | DATAelixAIr" description="Tell us what is bringing you in today." noindex />
      <Card className="max-w-md w-full">
        <CardContent className="pt-6 pb-6 space-y-4">
          {step === "intake" && (
            <>
              <h2 className="text-lg font-semibold text-foreground">What brings you in today?</h2>
              <p className="text-sm text-muted-foreground">
                Describe what you are experiencing in your own words, including any
                medicines you take and allergies you know of. Your words are saved as
                written and summarised into a brief for your doctor to review — the
                summary does not replace what you wrote.
              </p>
              <p className="text-xs text-destructive/90 leading-relaxed">
                If this is an emergency, call 112 or go to the nearest hospital — do
                not wait to finish this form.
              </p>
              <Textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="e.g. I've had a bad headache for 2 days, and some nausea too"
                rows={5}
                maxLength={4000}
              />
              <Button className="w-full" disabled={!rawText.trim()} onClick={handleExtract}>
                Continue
              </Button>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Your clinic's care team will see this information. See our{" "}
                <Link to="/privacy" className="text-primary underline">Privacy Policy</Link>.
              </p>
            </>
          )}

          {step === "followup" && (
            <>
              <h2 className="text-lg font-semibold text-foreground">
                {followUpQuestions.length === 1 ? "One more question" : "A few more questions"}
              </h2>
              <p className="text-sm text-muted-foreground">These help your doctor prepare — feel free to skip any of them.</p>
              {followUpQuestions.map((q) => (
                <div key={q.field} className="space-y-1">
                  <label htmlFor={`followup-${q.field}`} className="text-sm font-medium text-foreground">{q.suggested_questions?.[0]}</label>
                  <Textarea
                    id={`followup-${q.field}`}
                    value={followUpAnswers[q.field] ?? ""}
                    onChange={(e) => setFollowUpAnswers(prev => ({ ...prev, [q.field]: e.target.value }))}
                    rows={2}
                    maxLength={1000}
                  />
                </div>
              ))}
              <Button
                className="w-full"
                disabled={!visitId}
                onClick={() => visitId && submitBrief(fields, droppedFields, visitId)}
              >
                Submit
              </Button>
            </>
          )}

          {step === "submitting" && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          )}

          {step === "error" && (
            <>
              <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />
              <p role="alert" className="text-sm text-destructive text-center">{errorMessage}</p>
              <Button className="w-full" variant="outline" onClick={() => setStep("intake")}>
                Try again
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
