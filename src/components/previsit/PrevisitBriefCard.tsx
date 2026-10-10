/**
 * Doctor-facing Pre-Visit Brief view (ROADMAP item 11) — renders the brief
 * the patient submitted, each extracted field with its literal source quote
 * made visible (the provenance tag, surfaced, not just stored), the
 * missing-info list, and prior-encounter context. Accept/Edit per field
 * feeds the existing `capture-learning` doctor-feedback channel.
 *
 * Renders nothing if the patient has no submitted brief — most patients in
 * this demo won't.
 */
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/hooks/use-toast";
import { FileText, Info, Check, Pencil } from "lucide-react";
import type { PrevisitBrief } from "@/services/previsit_brief/types";
import { getCanonicalEntry } from "@/services/canonical";

interface PrevisitBriefCardProps {
  patientId: string;
}

interface CorrectionState {
  [fieldName: string]: string | undefined;
}

export default function PrevisitBriefCard({ patientId }: PrevisitBriefCardProps) {
  const { toast } = useToast();
  const [brief, setBrief] = useState<PrevisitBrief | null>(null);
  const [visitId, setVisitId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [corrections, setCorrections] = useState<CorrectionState>({});
  const [savedFields, setSavedFields] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        // This demo table is absent from the checked-in generated database types.
        .from("previsit_briefs" as any)
        .select("visit_id, brief")
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!error && data) {
        const row = data as unknown as { brief: unknown; visit_id: string };
        setBrief(row.brief as PrevisitBrief);
        setVisitId(row.visit_id);
      }
    })();
  }, [patientId]);

  if (!brief) return null;

  const saveCorrection = async (fieldName: string, aiValue: string, canonicalId: string | null) => {
    const doctorValue = corrections[fieldName];
    if (doctorValue === undefined) return;
    try {
      // supabase.functions.invoke() attaches the current doctor session's
      // JWT automatically — no manual Authorization header needed, same as
      // every other authenticated edge-function call in this codebase (e.g.
      // oversight_engine/client.ts's recordAIDecisions()).
      await supabase.functions.invoke("capture-learning", {
        body: {
          // NEVER include the raw source_quote here — doctor_learning_signals'
          // own migration comment states no patient-identifiable data may be
          // stored in this table.
          signal_type: "previsit_brief_correction",
          visit_id: visitId,
          signal_data: {
            field_name: fieldName,
            canonical_id: canonicalId,
            ai_value: aiValue,
            doctor_value: doctorValue,
          },
        },
      });
      setSavedFields(prev => new Set(prev).add(fieldName));
      setEditingField(null);
      toast({ title: "Correction saved" });
    } catch (e) {
      toast({ title: "Could not save correction", variant: "destructive" });
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" /> Pre-Visit Brief
          <Badge variant="outline" className="text-[10px] ml-1">Patient-submitted</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {brief.extracted_fields.map((f) => {
          const isEditing = editingField === f.field_name;
          const isSaved = savedFields.has(f.field_name);
          return (
            <div key={f.field_name} className="flex items-start justify-between gap-2 border-b border-border pb-2 last:border-0">
              <div className="flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-medium text-muted-foreground">{f.field_name.replace(/\[\d+\]$/, "")}</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Info className="h-3 w-3 text-muted-foreground opacity-60 cursor-help" />
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs text-xs">
                        "{f.source_quote}"
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                  {isSaved && <Check className="h-3 w-3 text-primary" />}
                </div>
                {isEditing ? (
                  <Input
                    autoFocus
                    value={corrections[f.field_name] ?? f.value}
                    onChange={(e) => setCorrections(prev => ({ ...prev, [f.field_name]: e.target.value }))}
                    onBlur={() => saveCorrection(f.field_name, f.value, null)}
                    onKeyDown={(e) => e.key === "Enter" && saveCorrection(f.field_name, f.value, null)}
                    className="h-7 text-sm"
                  />
                ) : (
                  <p className="text-sm text-foreground">{corrections[f.field_name] ?? f.value}</p>
                )}
              </div>
              {!isEditing && (
                <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => setEditingField(f.field_name)}>
                  <Pencil className="h-3 w-3" />
                </Button>
              )}
            </div>
          );
        })}

        {brief.canonical_features.length > 0 && (
          <div className="pt-1">
            <p className="text-xs font-medium text-muted-foreground mb-1">Canonical features recognized</p>
            <div className="flex flex-wrap gap-1">
              {brief.canonical_features.map((cf, i) => (
                <Badge key={`${cf.feature_id}-${i}`} variant="secondary" className="text-[10px]">
                  {getCanonicalEntry(cf.feature_id)?.label ?? cf.feature_id}
                </Badge>
              ))}
            </div>
          </div>
        )}

        {brief.dropped_fields.length > 0 && (
          <p className="text-xs text-muted-foreground italic">
            {brief.dropped_fields.length} field(s) could not be verified against the patient's text and were omitted.
          </p>
        )}

        {brief.missing_fields.length > 0 && (
          <div className="pt-2">
            <p className="text-xs font-medium text-muted-foreground mb-1">Missing / follow-up</p>
            <div className="flex flex-wrap gap-1">
              {brief.missing_fields.map(m => (
                <Badge key={m.field} variant="outline" className="text-[10px]">{m.field.replace(/_/g, " ")}</Badge>
              ))}
            </div>
          </div>
        )}

        {brief.prior_history && brief.prior_history.recent_consultations.length > 0 && (
          <div className="pt-2">
            <p className="text-xs font-medium text-muted-foreground mb-1">Prior visits</p>
            <p className="text-xs text-foreground">
              {brief.prior_history.recent_consultations.length} prior consultation(s) on file.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
