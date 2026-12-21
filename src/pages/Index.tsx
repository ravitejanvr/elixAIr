import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  FileText, ShieldCheck, Lock, Globe, ArrowRight,
  UserCheck, ClipboardCheck, PenLine, BrainCircuit, MessageSquare,
  AlertTriangle, Layers, Clock, HeartPulse, Eye, FlaskConical, Pill,
  CheckCircle2, Sparkles, Activity
} from "lucide-react";
import SEO, { ORG_JSONLD, PRODUCT_JSONLD } from "@/components/SEO";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.12, duration: 0.7 } }),
};

const sectionIn = {
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

/* ─── Workflow Steps (Hero visual) ─── */
const workflowSteps = [
  { icon: ClipboardCheck, label: "Patient Intake" },
  { icon: Pill, label: "Medication List" },
  { icon: ShieldCheck, label: "Safety Checks" },
  { icon: FileText, label: "Pre-Visit Brief" },
  { icon: UserCheck, label: "Doctor Sign-Off" },
];

/* ─── Problems ─── */
const problems = [
  { icon: Clock, title: "History Collected From Scratch", desc: "In a short consultation, symptoms, medications and allergies are often collected verbally, from scratch, every time." },
  { icon: Layers, title: "Incomplete Medication Lists", desc: "Medicines from other doctors, pharmacies and home remedies are easy to miss — and missed medicines hide interaction risks." },
  { icon: MessageSquare, title: "Language Gaps at Intake", desc: "Patients describe symptoms best in their own language. Intake that only works in English loses detail before the doctor even starts." },
];

/* ─── Solution Steps ─── */
const solutionSteps = [
  { num: "1", icon: ClipboardCheck, title: "Patient Shares Intake", desc: "Before the visit, the patient shares symptoms, medications and allergies in Telugu, Hindi or English." },
  { num: "2", icon: BrainCircuit, title: "Brief and Checks Are Prepared", desc: "Intake becomes a one-page draft brief, with red flags and known interaction pairs flagged for review." },
  { num: "3", icon: UserCheck, title: "Doctor Reviews and Signs Off", desc: "The brief is a draft, not a diagnosis. The doctor checks it against the patient and signs off — or overrides with a reason." },
];

/* ─── Full Workflow (Product Section) ─── */
const productSteps = [
  { icon: ClipboardCheck, title: "Patient Intake", desc: "Symptoms, medications and allergies in Telugu, Hindi or English." },
  { icon: AlertTriangle, title: "Red-Flag Screen", desc: "Urgent symptoms are surfaced prominently, never buried." },
  { icon: ShieldCheck, title: "Medication-Safety Checks", desc: "Known interaction pairs and allergy conflicts are flagged." },
  { icon: FileText, title: "One-Page Brief", desc: "A structured draft the doctor can scan before the visit." },
  { icon: UserCheck, title: "Doctor Sign-Off", desc: "Nothing is final until the doctor reviews and signs off." },
];

/* ─── Benefits ─── */
const benefits = [
  { icon: Clock, title: "Start Informed", desc: "Review symptoms, medications and allergies before the patient sits down, instead of collecting them from scratch." },
  { icon: ShieldCheck, title: "Medication Risks Surfaced Early", desc: "Known interaction pairs and allergy conflicts are flagged before prescribing, for the doctor to judge." },
  { icon: FileText, title: "A Brief, Not a Blank Page", desc: "Intake arrives structured — symptoms, medicines, allergies and open questions — instead of scattered notes." },
];

/* ─── Safety Items ─── */
const safetyItems = [
  { icon: UserCheck, title: "Clinician-in-the-Loop by Default", desc: "Nothing is finalised without the doctor's explicit review and approval." },
  { icon: HeartPulse, title: "Medication-Safety Checks", desc: "Known interaction pairs and allergy conflicts are flagged for doctor review. If a check cannot run, it says so — never a silent all-clear." },
  { icon: Eye, title: "Uncertainty Is Labelled", desc: "Flags show what triggered them. Where the system is unsure or a check could not run, the brief says so." },
  { icon: Lock, title: "Data Handling Controls", desc: "Role-based access and audit logging are built in. Formal DPDP/GDPR compliance assessment is in development — we do not claim certification we do not hold." },
  { icon: AlertTriangle, title: "Red Flags Escalate, Not Reassure", desc: "Emergency symptoms trigger urgent-care guidance and are never softened into routine advice." },
];

/* ─── Clinic Operations ─── */
const clinicOps = [
  { icon: ClipboardCheck, title: "Pre-Visit Intake", desc: "Symptoms, medications and allergies collected before the visit, in Telugu, Hindi or English." },
  { icon: Pill, title: "Medication-Safety Checks", desc: "Known interaction pairs and allergy conflicts flagged for doctor review — not an exhaustive guarantee." },
  { icon: AlertTriangle, title: "Red-Flag Prompts", desc: "Urgent symptoms are highlighted at the top of the brief, with emergency guidance where needed." },
  { icon: FileText, title: "One-Page Brief", desc: "A structured draft summary the doctor can review in the time available." },
  { icon: UserCheck, title: "Doctor Sign-Off", desc: "The doctor approves, edits or overrides with a recorded reason. The system does not diagnose or prescribe." },
  { icon: FlaskConical, title: "Pilot Measurement", desc: "Pilots start with synthetic cases and measure safety flags and time with doctors before any live use." },
];

const Index = () => {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      setTimeout(() => {
        document.querySelector(location.hash)?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  }, [location.hash]);

  return (
  <div>
    <SEO
      title="DATAelixAIr™ — Pre-Visit Brief + Medication Safety"
      description="Pre-visit brief and medication-safety checks for Indian primary care: patient intake in Telugu, Hindi or English, red flags, interaction checks and doctor sign-off."
      jsonLd={[ORG_JSONLD, PRODUCT_JSONLD]}
    />

    {/* ════════════════════════════════════════════
        HERO
    ════════════════════════════════════════════ */}
    <section className="relative overflow-hidden flex items-center min-h-[90vh]">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,hsl(var(--primary)/0.07),transparent_70%)]" />

      <div className="container mx-auto px-4 py-24 relative z-10">
        <motion.div initial="hidden" animate="visible" className="text-center max-w-3xl mx-auto">
          <motion.div variants={fadeUp} custom={0} className="inline-flex items-center gap-2 mb-7 px-4 py-1.5 rounded-full border border-border bg-card text-xs font-medium text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
            Pre-Visit Brief + Medication Safety
          </motion.div>

          <motion.h1 variants={fadeUp} custom={1} className="font-display text-[clamp(2.2rem,5vw,3.6rem)] font-extrabold leading-[1.08] tracking-tight text-foreground">
            Know the Patient Before{" "}
            <em className="not-italic text-primary">They Sit Down</em>
          </motion.h1>

          <motion.p variants={fadeUp} custom={2} className="mt-6 text-[clamp(0.95rem,1.3vw,1.1rem)] font-light leading-relaxed text-muted-foreground max-w-2xl mx-auto">
            Patient intake in Telugu, Hindi or English becomes a one-page brief — symptoms, medications, allergies, red flags and interaction checks — for doctor review.
          </motion.p>

          <motion.p variants={fadeUp} custom={2.5} className="mt-4 text-[clamp(0.85rem,1.1vw,0.95rem)] font-light leading-relaxed text-muted-foreground max-w-2xl mx-auto">
            Assistive, not autonomous: every brief is a draft until the doctor signs off.
            <br />
            Built for Indian primary care, where consultation time is short and medication lists are long.
          </motion.p>

          <motion.div variants={fadeUp} custom={3} className="mt-9 flex flex-wrap justify-center gap-4">
            <Button variant="default" size="lg" asChild>
              <Link to="/onboard">Request Pilot →</Link>
            </Button>
            <Button variant="outline" size="lg" asChild>
              <Link to="/previsit-demo">See the Demo Brief</Link>
            </Button>
          </motion.div>

          {/* Trust signals */}
          <motion.div variants={fadeUp} custom={4} className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-muted-foreground">
            {[
              { icon: FileText, text: "One-page pre-visit brief" },
              { icon: UserCheck, text: "Doctor-controlled decisions" },
              { icon: Globe, text: "Telugu / Hindi / English intake" },
              { icon: ShieldCheck, text: "Medication-safety checks" },
            ].map((t) => (
              <span key={t.text} className="flex items-center gap-1.5">
                <t.icon className="w-3.5 h-3.5 text-primary" />
                {t.text}
              </span>
            ))}
          </motion.div>
        </motion.div>

        {/* ── Workflow Visual ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7, duration: 0.9 }}
          className="mt-16 max-w-3xl mx-auto"
        >
          <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
            <div className="h-[3px] gradient-teal" />
            <div className="px-6 pt-5 pb-2 flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Pre-Visit Workflow</span>
            </div>
            <div className="px-6 py-5">
              <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                {workflowSteps.map((s, i) => (
                  <motion.div
                    key={s.label}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.9 + i * 0.08 }}
                    className="relative text-center group"
                  >
                    <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mx-auto mb-2">
                      <s.icon className="w-5 h-5 text-primary" />
                    </div>
                    <p className="text-[0.6rem] font-semibold text-foreground leading-tight">{s.label}</p>
                    {i < workflowSteps.length - 1 && (
                      <ArrowRight className="hidden md:block absolute -right-2 top-5 w-3.5 h-3.5 text-primary/25" />
                    )}
                  </motion.div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        PROBLEM
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">The Problem</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            The Consultation Starts{" "}
            <em className="not-italic text-primary">From Zero</em>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {problems.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="border border-border rounded-2xl p-7 bg-background"
            >
              <div className="w-11 h-11 rounded-xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mb-4">
                <p.icon className="text-destructive" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{p.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        SOLUTION
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">The Solution</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            From Patient Intake to{" "}
            <em className="not-italic text-primary">Doctor Sign-Off</em>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {solutionSteps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="relative border border-border rounded-2xl p-7 bg-card hover:border-primary/30 transition-all"
            >
              <span className="text-[0.6rem] font-mono font-bold text-primary/50 uppercase tracking-widest">Step {s.num}</span>
              <div className="w-11 h-11 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mt-3 mb-4">
                <s.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-base font-bold text-foreground mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{s.desc}</p>
              {i < solutionSteps.length - 1 && (
                <ArrowRight className="hidden md:block absolute -right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-primary/20 z-10" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        CLINICAL WORKSPACE
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Workspace</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            One Page Before{" "}
            <em className="not-italic text-primary">the Consultation</em>
          </h2>
          <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            An illustrative brief layout. Demo data only — no real patient information.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="max-w-4xl mx-auto"
        >
          <div className="border border-border rounded-2xl bg-background overflow-hidden shadow-card">
            <div className="h-[3px] gradient-teal" />
            <div className="p-6">
              <div className="grid grid-cols-12 gap-3">
                {/* Left panel */}
                <div className="col-span-12 md:col-span-3 space-y-2">
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <Activity className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Intake Summary</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 rounded-full bg-muted w-full" />
                      <div className="h-2 rounded-full bg-muted w-3/4" />
                      <div className="h-2 rounded-full bg-muted w-5/6" />
                    </div>
                    <div className="mt-3 flex gap-1 flex-wrap">
                      {["BP: 130/85", "Pulse: 78", "SpO₂: 98%"].map(v => (
                        <span key={v} className="text-[0.5rem] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium">{v}</span>
                      ))}
                    </div>
                  </div>
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <HeartPulse className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Symptoms</span>
                    </div>
                    <div className="flex gap-1 flex-wrap">
                      {["Fever", "Cough", "Fatigue"].map(s => (
                        <span key={s} className="text-[0.5rem] px-1.5 py-0.5 rounded-full border border-primary/30 text-primary font-medium">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Center panel */}
                <div className="col-span-12 md:col-span-6 space-y-2">
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <PenLine className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Pre-Visit Brief</span>
                    </div>
                    <div className="space-y-1.5">
                      <div className="h-2 rounded-full bg-muted w-full" />
                      <div className="h-2 rounded-full bg-muted w-5/6" />
                      <div className="h-2 rounded-full bg-muted w-full" />
                      <div className="h-2 rounded-full bg-muted w-2/3" />
                    </div>
                  </div>
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <BrainCircuit className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Brief Sections</span>
                      <span className="ml-auto text-[0.45rem] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold uppercase">Draft</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {["Symptoms", "Medications", "Allergies", "Red Flags"].map(item => (
                        <div key={item} className="border border-primary/20 rounded-lg p-2 bg-primary/5">
                          <span className="text-[0.5rem] font-semibold text-primary">{item}</span>
                          <div className="mt-1 h-1.5 rounded-full bg-primary/20 w-full" />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right panel */}
                <div className="col-span-12 md:col-span-3 space-y-2">
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Safety</span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-[0.5rem]">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                        <span className="text-muted-foreground">Interaction check shown</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.5rem]">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                        <span className="text-muted-foreground">Allergies surfaced</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.5rem]">
                        <AlertTriangle className="w-3 h-3 text-yellow-500" />
                        <span className="text-muted-foreground">Confirm dose and duration</span>
                      </div>
                    </div>
                  </div>
                  <div className="border border-border rounded-xl p-3 bg-card">
                    <div className="flex items-center gap-2 mb-2">
                      <Sparkles className="w-3.5 h-3.5 text-primary" />
                      <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">For Doctor to Confirm</span>
                    </div>
                    <div className="space-y-1">
                      {["Confirm allergy history", "Review interaction flag", "Ask about home remedies"].map(s => (
                        <div key={s} className="text-[0.5rem] px-1.5 py-1 rounded bg-muted text-muted-foreground">{s}</div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        PRODUCT WORKFLOW
    ════════════════════════════════════════════ */}
    <section id="product" className="py-24 bg-background scroll-mt-20">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Product</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            How the Pre-Visit Brief{" "}
            <em className="not-italic text-primary">Works</em>
          </h2>
          <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            Assistive at every step: the system prepares a draft, the doctor decides.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5 max-w-5xl mx-auto">
          {productSteps.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="relative border border-border rounded-2xl p-6 bg-card hover:border-primary/30 hover:shadow-card-hover transition-all text-center"
            >
              <span className="text-[0.55rem] font-mono font-bold text-primary/40 uppercase tracking-widest">{String(i + 1).padStart(2, "0")}</span>
              <div className="w-11 h-11 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mx-auto mt-2 mb-3">
                <s.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
              <p className="text-xs text-muted-foreground font-light leading-relaxed">{s.desc}</p>
              {i < productSteps.length - 1 && (
                <ArrowRight className="hidden lg:block absolute -right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/20 z-10" />
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        CLINIC OPERATIONS
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Platform</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            What the Pilot{" "}
            <em className="not-italic text-primary">Covers</em>
          </h2>
          <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            Deliberately narrow: pre-visit brief plus medication safety, measured with doctors before wider claims are made.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
          {clinicOps.map((op, i) => (
            <motion.div
              key={op.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-6 bg-background hover:border-primary/30 transition-all"
            >
              <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <op.icon className="text-primary" size={18} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-1.5">{op.title}</h3>
              <p className="text-xs text-muted-foreground font-light leading-relaxed">{op.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        BENEFITS
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Benefits</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Built for Short Consultations and{" "}
            <em className="not-italic text-primary">Long Medication Lists</em>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="border border-border rounded-2xl p-7 bg-card hover:border-primary/30 transition-all"
            >
              <div className="w-11 h-11 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <b.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{b.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{b.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        SAFETY
    ════════════════════════════════════════════ */}
    <section id="security" className="py-24 bg-card border-y border-border scroll-mt-20">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Patient Safety</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Designed for{" "}
            <em className="not-italic text-primary">Safe Clinical Use</em>
          </h2>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 max-w-4xl mx-auto">
          {safetyItems.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-6 bg-background hover:border-primary/30 transition-all"
            >
              <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <s.icon className="text-primary" size={18} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
              <p className="text-xs text-muted-foreground font-light leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* ════════════════════════════════════════════
        PILOT INVITATION
    ════════════════════════════════════════════ */}
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4 text-center max-w-2xl">
        <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }}>
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Early Access</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Start With Synthetic Cases.{" "}
            <em className="not-italic text-primary">Measure Before Scaling.</em>
          </h2>
          <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            Pilot the pre-visit brief with synthetic cases first, then measure safety flags and time with your doctors. No live-patient pilot is running yet.
          </p>
          <Button variant="default" size="lg" className="mt-10" asChild>
            <Link to="/onboard">Request Pilot Access →</Link>
          </Button>
        </motion.div>
      </div>
    </section>
  </div>
  );
};

export default Index;
