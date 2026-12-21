import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import SEO from "@/components/SEO";
import { motion } from "framer-motion";
import {
  CheckCircle, Clock, Stethoscope, Activity, FlaskConical,
  Pill, CreditCard, FileText, Loader2
} from "lucide-react";
import brainLogo from "@/assets/brain-logo-nobg.png";

type Lang = "en" | "hi" | "te" | "ur";

const JOURNEY_STAGES: { key: string; icon: typeof CheckCircle; label: Record<Lang, string> }[] = [
  { key: "registered", icon: CheckCircle, label: { en: "Visit registered", hi: "विज़िट पंजीकृत", te: "సందర్శన నమోదైంది", ur: "دورہ درج ہو گیا" } },
  { key: "arrived", icon: CheckCircle, label: { en: "Arrived", hi: "पहुँच गए", te: "చేరుకున్నారు", ur: "پہنچ گئے" } },
  { key: "triage", icon: Activity, label: { en: "Initial assessment", hi: "प्रारंभिक जाँच", te: "ప్రారంభ పరిశీలన", ur: "ابتدائی جانچ" } },
  { key: "vitals", icon: Activity, label: { en: "Vitals recorded", hi: "वाइटल्स दर्ज", te: "వైటల్స్ నమోదయ్యాయి", ur: "وائٹلز درج ہو گئے" } },
  { key: "doctor", icon: Stethoscope, label: { en: "Doctor consultation", hi: "डॉक्टर से परामर्श", te: "వైద్యుడి సంప్రదింపు", ur: "ڈاکٹر سے مشورہ" } },
  { key: "consultation_complete", icon: FileText, label: { en: "Consultation complete", hi: "परामर्श पूर्ण", te: "సంప్రదింపు పూర్తయింది", ur: "مشورہ مکمل" } },
  { key: "lab", icon: FlaskConical, label: { en: "Lab tests", hi: "लैब परीक्षण", te: "ల్యాబ్ పరీక్షలు", ur: "لیب ٹیسٹ" } },
  { key: "pharmacy", icon: Pill, label: { en: "Pharmacy", hi: "फार्मेसी", te: "ఫార్మసీ", ur: "فارمیسی" } },
  { key: "billing", icon: CreditCard, label: { en: "Billing", hi: "बिलिंग", te: "బిల్లింగ్", ur: "بلنگ" } },
  { key: "complete", icon: CheckCircle, label: { en: "Visit complete", hi: "विज़िट पूर्ण", te: "సందర్శన పూర్తయింది", ur: "دورہ مکمل" } },
];

const STATUS_ORDER = JOURNEY_STAGES.map(s => s.key);

interface VisitData {
  id: string;
  status: string;
  token_number: number | null;
  check_in_time: string;
  chief_complaint: string | null;
  clinic: { name: string } | null;
  patient: { name: string } | null;
}

export default function VisitJourney() {
  const { visitId } = useParams<{ visitId: string }>();
  const [visit, setVisit] = useState<VisitData | null>(null);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<Lang>("en");
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    if (!visitId) return;
    fetchVisit();
    // Poll for updates every 10 seconds
    const interval = setInterval(fetchVisit, 10000);
    return () => clearInterval(interval);
  }, [visitId]);

  const fetchVisit = async () => {
    if (!visitId) return;
    const { data, error } = await supabase
      .from("patient_visits")
      .select("id, status, token_number, check_in_time, chief_complaint, clinic_id")
      .eq("id", visitId)
      .maybeSingle();

    if (error) {
      // Keep polling; a transient failure is not "visit not found".
      setLoadError(true);
      setLoading(false);
      return;
    }
    setLoadError(false);
    if (data) {
      // Fetch clinic name
      let clinicName = "";
      if (data.clinic_id) {
        const { data: clinic } = await supabase.from("clinics").select("name").eq("id", data.clinic_id).maybeSingle();
        clinicName = clinic?.name || "";
      }
      // Fetch patient name
      const { data: pvData } = await supabase.from("patient_visits").select("patient_id").eq("id", visitId).maybeSingle();
      let patientName = "";
      if (pvData?.patient_id) {
        const { data: patient } = await supabase.from("patients").select("name").eq("id", pvData.patient_id).maybeSingle();
        patientName = patient?.name || "";
      }

      setVisit({
        id: data.id,
        status: data.status,
        token_number: data.token_number,
        check_in_time: data.check_in_time,
        chief_complaint: data.chief_complaint,
        clinic: { name: clinicName },
        patient: { name: patientName },
      });
    }
    setLoading(false);
  };

  const currentIndex = visit ? STATUS_ORDER.indexOf(visit.status) : -1;

  const labels: Record<Lang, Record<string, string>> = {
    en: { title: "Visit progress", token: "Token", inProgress: "In progress…", waitNote: "Waiting times vary. Reception can give you the latest estimate — this page updates automatically." },
    hi: { title: "विज़िट की प्रगति", token: "टोकन", inProgress: "जारी है…", waitNote: "प्रतीक्षा समय बदल सकता है। ताज़ा जानकारी के लिए रिसेप्शन से पूछें — यह पेज अपने आप अपडेट होता है।" },
    te: { title: "సందర్శన పురోగతి", token: "టోకెన్", inProgress: "జరుగుతోంది…", waitNote: "వేచి ఉండే సమయం మారవచ్చు. తాజా సమాచారం కోసం రిసెప్షన్‌ను అడగండి — ఈ పేజీ స్వయంచాలకంగా నవీకరించబడుతుంది." },
    ur: { title: "دورے کی پیشرفت", token: "ٹوکن", inProgress: "جاری ہے…", waitNote: "انتظار کا وقت بدل سکتا ہے۔ تازہ معلومات کے لیے استقبالیہ سے پوچھیں — یہ صفحہ خود بخود اپ ڈیٹ ہوتا ہے۔" },
  };

  const t = labels[language] || labels.en;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!visit) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <SEO title="Visit Progress — DATAelixAIr" description="Track your clinic visit." noindex />
        <p className="text-muted-foreground text-center text-sm">
          {loadError
            ? "We could not load your visit just now. This page will keep trying — or please ask reception."
            : "Visit not found. Please check the link, or ask reception for help."}
        </p>
      </div>
    );
  }

  return (
    <>
      <SEO title="Visit Progress — DATAelixAIr" description="Track your clinic visit." noindex />
      <div className="page-hero min-h-screen bg-background pb-20">
        {/* Header */}
        <div className="bg-card border-b border-border px-4 py-4">
          <div className="max-w-md mx-auto flex items-center gap-3">
            <img src={brainLogo} alt="DATAelixAIr" className="h-8 w-8" />
            <div className="flex-1">
              <h1 className="text-sm font-bold text-foreground">{visit.clinic?.name || "Clinic"}</h1>
              <p className="text-[10px] text-muted-foreground">Powered by DATAelixAIr™</p>
            </div>
            {/* Language Toggle */}
            <div className="flex gap-1">
              {(["en", "hi", "te", "ur"] as const).map(l => (
                <button
                  key={l}
                  onClick={() => setLanguage(l)}
                  className={`px-2 py-1 text-[10px] rounded-md border transition-colors ${language === l ? "bg-primary text-primary-foreground border-primary" : "bg-background border-border text-muted-foreground hover:bg-muted"}`}
                >
                  {l === "en" ? "EN" : l === "hi" ? "हि" : l === "te" ? "తె" : "اردو"}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="max-w-md mx-auto px-4 pt-6 space-y-6">
          {/* Patient Card */}
          <Card>
            <CardContent className="p-4 text-center">
              <p className="text-lg font-bold text-foreground">{visit.patient?.name || "Patient"}</p>
              {visit.token_number && (
                <div className="mt-2">
                  <p className="text-[10px] text-muted-foreground uppercase">{t.token}</p>
                  <p className="text-3xl font-black text-primary">{visit.token_number}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Journey Timeline */}
          <div>
            <h2 className="text-sm font-semibold text-foreground mb-4">{t.title}</h2>
            <div className="space-y-0">
              {JOURNEY_STAGES.map((stage, idx) => {
                const isDone = idx < currentIndex || visit.status === "complete";
                const isActive = idx === currentIndex && visit.status !== "complete";
                const Icon = stage.icon;

                return (
                  <div key={stage.key} className="flex items-start gap-3">
                    {/* Vertical line + circle */}
                    <div className="flex flex-col items-center">
                      <motion.div
                        initial={{ scale: 0.8 }}
                        animate={{ scale: isActive ? 1.1 : 1 }}
                        className={`h-8 w-8 rounded-full flex items-center justify-center shrink-0 border-2 transition-colors ${
                          isDone ? "bg-primary border-primary" :
                          isActive ? "bg-primary/20 border-primary animate-pulse" :
                          "bg-muted border-border"
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle className="h-4 w-4 text-primary-foreground" />
                        ) : isActive ? (
                          <Clock className="h-4 w-4 text-primary" />
                        ) : (
                          <Icon className="h-4 w-4 text-muted-foreground" />
                        )}
                      </motion.div>
                      {idx < JOURNEY_STAGES.length - 1 && (
                        <div className={`w-0.5 h-8 ${isDone ? "bg-primary" : "bg-border"}`} />
                      )}
                    </div>

                    {/* Label */}
                    <div className="pt-1.5">
                      <p className={`text-sm font-medium ${isDone || isActive ? "text-foreground" : "text-muted-foreground"}`}>
                        {stage.label[language]}
                      </p>
                      {isActive && (
                        <p className="text-[10px] text-primary font-medium mt-0.5">{t.inProgress}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Waiting note — no invented estimate */}
          {visit.status !== "complete" && (
            <p className="text-xs text-muted-foreground text-center leading-relaxed">{t.waitNote}</p>
          )}

          {/* Visit time */}
          <p className="text-[10px] text-muted-foreground text-center">
            Checked in at {new Date(visit.check_in_time).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
      </div>
    </>
  );
}
