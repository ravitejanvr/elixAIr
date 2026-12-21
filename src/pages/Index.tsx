import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  Mic, FileText, ShieldCheck, Lock, Globe, ArrowRight,
  UserCheck, ClipboardCheck, PenLine, AlertTriangle, Layers, Clock,
  HeartPulse, Eye, Pill, CheckCircle2, Sparkles, Activity,
  Languages, ListChecks, Database, FlaskConical, Monitor,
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

/*
 * One product story, in order:
 * Hero → Problem → Solution → How it works → Doctor workspace →
 * Patient safety / governance → Platform (roadmap) → Early access / pilot.
 * The workspace and platform support the brief; they are not separate
 * products being sold today.
 */

const workflowSteps = [
  { icon: ClipboardCheck, label: "Patient Intake" },
  { icon: FileText, label: "Draft Brief" },
  { icon: Pill, label: "Safety Checks" },
  { icon: UserCheck, label: "Doctor Sign-Off" },
  { icon: Monitor, label: "Consultation" },
];

const problems = [
  {
    icon: Clock,
    title: "Intake Starts From Zero",
    desc: "Symptoms, medication lists and allergies are collected verbally inside a short consultation, so the history competes with the examination for the same minutes.",
  },
  {
    icon: Languages,
    title: "Language Gaps Hide Detail",
    desc: "Patients describe symptoms in Telugu, Hindi or English. Detail can be lost when that account is compressed into a note under time pressure.",
  },
  {
    icon: Pill,
    title: "Medication Risk Surfaces Late",
    desc: "Long medication lists and allergies are often reviewed at prescribing time — the last moment, not the first.",
  },
];

const solutionPoints = [
  {
    icon: ClipboardCheck,
    title: "One-Page Pre-Visit Brief",
    desc: "Symptoms and timeline, current medications, allergies and relevant history — structured before the consultation starts.",
  },
  {
    icon: AlertTriangle,
    title: "Red Flags Up Front",
    desc: "Must-not-miss presentations are flagged for urgent doctor review. They are never reassured away by the system.",
  },
  {
    icon: Pill,
    title: "Medication-Safety Checks",
    desc: "Known interaction pairs and allergy conflicts are flagged for the doctor to judge. If a check cannot run, it says so — never a silent all-clear.",
  },
];

const howItWorks = [
  { icon: Mic, title: "Patient Intake", desc: "The patient answers in Telugu, Hindi or English before the visit, by link or with front-desk help." },
  { icon: FileText, title: "Draft Brief", desc: "Intake becomes a structured one-page draft: complaint, timeline, medications, allergies." },
  { icon: ShieldCheck, title: "Safety Checks", desc: "Red flags, known interaction pairs and allergy conflicts are checked and shown with their triggers." },
  { icon: UserCheck, title: "Doctor Sign-Off", desc: "The brief stays a draft until the doctor reviews it. Overriding a flag requires a recorded reason." },
  { icon: Monitor, title: "Consultation", desc: "The doctor starts informed and spends the visit examining, deciding and explaining." },
];

const safetyItems = [
  { icon: UserCheck, title: "Clinician-in-the-Loop by Default", desc: "Assistive, not autonomous. Nothing is finalised without the doctor's explicit review and sign-off." },
  { icon: AlertTriangle, title: "Loud Failure, Never Silent", desc: "If a safety check cannot run, the brief states that it was not checked and requires manual review." },
  { icon: HeartPulse, title: "Red Flags Escalate", desc: "Must-not-miss symptoms are surfaced for urgent review, with the triggering words shown." },
  { icon: Eye, title: "Flags Show Their Triggers", desc: "Each flag states what triggered it, so the doctor can accept or override it with a recorded reason." },
  { icon: Lock, title: "Access Controls & Audit", desc: "Role-based access, encryption in transit and at rest, and audit logging of sign-offs and overrides." },
  { icon: ShieldCheck, title: "Compliance Stated Plainly", desc: "Formal DPDP/GDPR compliance assessment is in development. We do not claim certifications we do not hold." },
];

const platformRoadmap = [
  {
    icon: Database,
    status: "Underlying platform",
    title: "Terminology & Structured Records",
    desc: "SNOMED CT coding and structured clinical data sit underneath the brief, so intake is coded rather than free text alone.",
  },
  {
    icon: Monitor,
    status: "In evaluation",
    title: "Doctor Workspace",
    desc: "The workspace where briefs are reviewed and signed off. Broader documentation modules are evaluated only after pilot evidence.",
  },
  {
    icon: Layers,
    status: "Roadmap — not live",
    title: "Interoperability",
    desc: "FHIR/ABDM integration is on the roadmap, not yet live. We will not claim interoperability until it is demonstrated.",
  },
  {
    icon: FlaskConical,
    status: "Roadmap — evidence first",
    title: "Clinic Operations",
    desc: "Prescriptions, lab orders, billing and messaging are future modules, sequenced after the brief proves safety and time value.",
  },
];

const SectionHeading = ({
  eyebrow, title, accent, intro,
}: { eyebrow: string; title: string; accent: string; intro?: string }) => (
  <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }} className="text-center max-w-2xl mx-auto mb-14">
    <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">{eyebrow}</p>
    <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
      {title} <em className="not-italic text-primary">{accent}</em>
    </h2>
    {intro && <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">{intro}</p>}
  </motion.div>
);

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
        description="One product for Indian primary care: patient intake in Telugu, Hindi or English becomes a one-page pre-visit brief with red flags, medication-safety checks and doctor sign-off."
        jsonLd={[ORG_JSONLD, PRODUCT_JSONLD]}
      />

      {/* ═══ 1. HERO ═══ */}
      <section id="product" className="relative overflow-hidden flex items-center min-h-[90vh] scroll-mt-20">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,hsl(var(--primary)/0.07),transparent_70%)]" />
        <div aria-hidden className="hero-3d-grid absolute inset-x-0 bottom-0 h-72 pointer-events-none" />
        <div aria-hidden className="hero-3d-orb absolute top-24 left-[8%] w-28 h-28 pointer-events-none hidden md:block" />
        <div aria-hidden className="hero-3d-orb absolute top-40 right-[6%] w-20 h-20 pointer-events-none hidden md:block" />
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
              Patient intake in Telugu, Hindi or English becomes a one-page brief — symptoms, medications,
              allergies, red flags and interaction checks — ready for doctor review.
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

            <motion.div variants={fadeUp} custom={4} className="mt-10 flex flex-wrap justify-center gap-6 text-xs text-muted-foreground">
              {[
                { icon: FileText, text: "One-page draft brief" },
                { icon: UserCheck, text: "Doctor signs off" },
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

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, duration: 0.9 }}
            className="mt-16 max-w-3xl mx-auto hero-3d-scene relative"
          >
            <div aria-hidden className="hero-3d-chip absolute -top-5 -left-3 md:-left-10 z-10 hidden sm:flex items-center gap-1.5 rounded-full border border-destructive/30 bg-card px-3 py-1.5 text-[0.65rem] font-semibold text-destructive">
              <AlertTriangle className="w-3.5 h-3.5" /> Red flag flagged
            </div>
            <div aria-hidden className="hero-3d-chip hero-3d-chip-delay absolute -bottom-5 -right-3 md:-right-10 z-10 hidden sm:flex items-center gap-1.5 rounded-full border border-primary/30 bg-card px-3 py-1.5 text-[0.65rem] font-semibold text-primary">
              <UserCheck className="w-3.5 h-3.5" /> Doctor sign-off
            </div>
            <div className="hero-3d-card bg-card border border-border rounded-2xl overflow-hidden">
              <div className="h-[3px] gradient-teal" />
              <div className="px-6 pt-5 pb-2 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="text-xs font-medium uppercase tracking-[0.08em] text-muted-foreground">Pre-Visit Workflow</span>
              </div>
              <div className="px-6 py-5 hero-3d-layer">
                <div className="grid grid-cols-3 md:grid-cols-5 gap-3">
                  {workflowSteps.map((s, i) => (
                    <motion.div
                      key={s.label}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.9 + i * 0.08 }}
                      className="relative text-center"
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

      {/* ═══ 2. PROBLEM ═══ */}
      <section id="problem" className="py-24 bg-card border-y border-border scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="The Problem" title="The Consultation Starts" accent="From Zero" />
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

      {/* ═══ 3. SOLUTION ═══ */}
      <section id="solution" className="py-24 bg-background scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="The Solution"
            title="One Product:"
            accent="The Pre-Visit Brief"
            intro="Not another EMR and not an autonomous diagnosis engine. One narrow product that prepares the doctor before the visit and surfaces medication risk early."
          />
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {solutionPoints.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="border border-border rounded-2xl p-7 bg-card hover:border-primary/30 transition-all"
              >
                <div className="w-11 h-11 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                  <s.icon className="text-primary" size={20} />
                </div>
                <h3 className="font-display text-base font-bold text-foreground mb-2">{s.title}</h3>
                <p className="text-sm text-muted-foreground font-light leading-relaxed">{s.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 4. HOW IT WORKS ═══ */}
      <section id="how-it-works" className="py-24 bg-card border-y border-border scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="How It Works"
            title="Intake to Brief to"
            accent="Doctor Sign-Off"
            intro="No workflow replacement: the brief arrives before the visit, and the doctor remains the decision-maker."
          />
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-5 max-w-5xl mx-auto">
            {howItWorks.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="relative border border-border rounded-2xl p-6 bg-background hover:border-primary/30 hover:shadow-card-hover transition-all text-center"
              >
                <span className="text-[0.55rem] font-mono font-bold text-primary/40 uppercase tracking-widest">{String(i + 1).padStart(2, "0")}</span>
                <div className="w-11 h-11 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mx-auto mt-2 mb-3">
                  <s.icon className="text-primary" size={20} />
                </div>
                <h3 className="font-display text-sm font-bold text-foreground mb-1.5">{s.title}</h3>
                <p className="text-xs text-muted-foreground font-light leading-relaxed">{s.desc}</p>
                {i < howItWorks.length - 1 && (
                  <ArrowRight className="hidden lg:block absolute -right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary/20 z-10" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 5. DOCTOR WORKSPACE ═══ */}
      <section id="workspace" className="py-24 bg-background scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="Doctor Workspace"
            title="Review the Brief,"
            accent="Then Decide"
            intro="The workspace exists to review, correct and sign off the brief — not to replace clinical judgement."
          />
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="max-w-4xl mx-auto"
          >
            <div className="border border-border rounded-2xl bg-card overflow-hidden shadow-card">
              <div className="h-[3px] gradient-teal" />
              <div className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <FileText className="w-4 h-4 text-primary" />
                  <span className="text-xs font-semibold text-foreground uppercase tracking-wide">Pre-Visit Brief — Draft</span>
                  <span className="ml-auto text-[0.55rem] px-2 py-0.5 rounded-full bg-primary/10 text-primary font-bold uppercase">Awaiting sign-off</span>
                </div>
                <div className="grid grid-cols-12 gap-3">
                  <div className="col-span-12 md:col-span-4 space-y-2">
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <Activity className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Presenting Complaint</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-light leading-relaxed">
                        Fever and cough, 3 days. Severity and timeline captured at intake.
                      </p>
                      <div className="mt-3 flex gap-1 flex-wrap">
                        {["Fever", "Cough"].map((s) => (
                          <span key={s} className="text-[0.5rem] px-1.5 py-0.5 rounded-full border border-primary/30 text-primary font-medium">{s}</span>
                        ))}
                      </div>
                    </div>
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <ListChecks className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Medications & Allergies</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-light leading-relaxed">
                        Current medications and allergies listed for review before prescribing.
                      </p>
                    </div>
                  </div>

                  <div className="col-span-12 md:col-span-4 space-y-2">
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Safety Checks</span>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[0.6rem]">
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                          <span className="text-muted-foreground">Interaction check shown</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[0.6rem]">
                          <CheckCircle2 className="w-3 h-3 text-green-500" />
                          <span className="text-muted-foreground">Allergies surfaced</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[0.6rem]">
                          <AlertTriangle className="w-3 h-3 text-yellow-500" />
                          <span className="text-muted-foreground">Flagged pair — doctor to judge</span>
                        </div>
                      </div>
                    </div>
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <Eye className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Why Flagged</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-light leading-relaxed">
                        Every flag names its trigger. No hidden scores, no silent all-clear.
                      </p>
                    </div>
                  </div>

                  <div className="col-span-12 md:col-span-4 space-y-2">
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <UserCheck className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Doctor Sign-Off</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-light leading-relaxed">
                        Accept the brief, edit it, or override a flag with a recorded reason.
                      </p>
                    </div>
                    <div className="border border-border rounded-xl p-3 bg-background">
                      <div className="flex items-center gap-2 mb-2">
                        <Lock className="w-3.5 h-3.5 text-primary" />
                        <span className="text-[0.6rem] font-semibold text-foreground uppercase tracking-wide">Audit Trail</span>
                      </div>
                      <p className="text-xs text-muted-foreground font-light leading-relaxed">
                        Sign-offs and overrides are logged for later review.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="mt-5 text-center">
                  <Button variant="outline" size="sm" asChild>
                    <Link to="/previsit-demo">Open the Synthetic Demo Brief</Link>
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══ 6. PATIENT SAFETY / GOVERNANCE (Security anchor) ═══ */}
      <section id="security" className="py-24 bg-card border-y border-border scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="Patient Safety & Governance"
            title="Designed for"
            accent="Safe Clinical Use"
            intro="Safety is the product, not a feature list. Our current position is stated plainly, including what is not yet claimed."
          />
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
          <div className="text-center mt-10">
            <Button variant="outline" asChild>
              <Link to="/security">Read Our Security & Governance Position</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* ═══ 7. PLATFORM (ROADMAP) ═══ */}
      <section id="platform" className="py-24 bg-background scroll-mt-20">
        <div className="container mx-auto px-4">
          <SectionHeading
            eyebrow="Platform & Roadmap"
            title="One Product Today,"
            accent="Platform Underneath"
            intro="The brief is the product. Everything below either supports it or is explicitly roadmap — not separate products being sold today."
          />
          <div className="grid sm:grid-cols-2 gap-5 max-w-4xl mx-auto">
            {platformRoadmap.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="border border-border rounded-2xl p-6 bg-card hover:border-primary/30 transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center">
                    <item.icon className="text-primary" size={18} />
                  </div>
                  <span className="text-[0.55rem] font-mono font-bold text-primary/70 uppercase tracking-widest">{item.status}</span>
                </div>
                <h3 className="font-display text-sm font-bold text-foreground mb-1.5">{item.title}</h3>
                <p className="text-xs text-muted-foreground font-light leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══ 8. EARLY ACCESS / PILOT ═══ */}
      <section id="pilot" className="page-hero scroll-mt-20 border-y border-border bg-card py-24">
        <div className="modern-card container mx-auto max-w-3xl px-6 py-14 text-center sm:px-12">
          <motion.div initial="hidden" whileInView="visible" variants={sectionIn} viewport={{ once: true }}>
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Early Access</p>
            <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.8rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
              Pilot the Brief.{" "}
              <em className="not-italic text-primary">Measure Before Live Use.</em>
            </h2>
            <p className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
              Pilots start with synthetic cases and a doctor test — safety sensitivity, medication-risk
              catch rate and time saved — before any live-patient use. No live-patient pilot is running yet.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Button variant="default" size="lg" asChild>
                <Link to="/onboard">Request Pilot Access →</Link>
              </Button>
              <Button variant="outline" size="lg" asChild>
                <Link to="/previsit-demo">See the Demo Brief</Link>
              </Button>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default Index;
