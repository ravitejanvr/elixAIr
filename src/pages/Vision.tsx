import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";
import {
  Brain, ShieldCheck, Users, Globe, Heart, BookOpen, ArrowRight,
  ClipboardCheck, Pill, Monitor, Layers,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.6 } }),
};

const principles = [
  {
    icon: Heart,
    title: "Safety Before Automation",
    desc: "Systems assist, never override clinical judgement. A check that cannot run says so — never a silent all-clear.",
  },
  {
    icon: ShieldCheck,
    title: "Clinician-in-the-Loop",
    desc: "Every brief is a draft until the doctor signs off. Overriding a flag requires a recorded reason.",
  },
  {
    icon: Brain,
    title: "Explainable by Default",
    desc: "Flags show what triggered them; uncertainty is labelled, not hidden behind a score.",
  },
  {
    icon: Globe,
    title: "Honest About Integration",
    desc: "Interoperability (FHIR/ABDM) is on the roadmap, not yet live. We claim only what we can demonstrate.",
  },
  {
    icon: Users,
    title: "Built for Care Teams",
    desc: "Front desk, nurse and doctor each see the part of the brief their role needs — no more.",
  },
  {
    icon: BookOpen,
    title: "Grounded in Evidence",
    desc: "We cite evidence where we use it and do not claim guideline endorsement we do not have.",
  },
];

const roadmap = [
  {
    icon: ClipboardCheck,
    status: "Now — the product",
    title: "Pre-Visit Brief + Medication Safety",
    desc: "Patient intake in Telugu, Hindi or English becomes a one-page draft brief with red flags and interaction checks, for doctor sign-off.",
  },
  {
    icon: Pill,
    status: "Next — pilot evidence",
    title: "Doctor Test, Then Clinic Pilot",
    desc: "Synthetic cases first: measure safety sensitivity, medication-risk catch rate and time saved with doctors before any live-patient use.",
  },
  {
    icon: Monitor,
    status: "Later — if evidence supports it",
    title: "Workspace Documentation",
    desc: "Broader consultation documentation inside the same workspace, sequenced only after the brief proves its value.",
  },
  {
    icon: Layers,
    status: "Roadmap — not live",
    title: "Interoperability & Clinic Operations",
    desc: "FHIR/ABDM integration, prescriptions, lab orders and billing are future modules, not products being sold today.",
  },
];

const Vision = () => (
  <div>
    <SEO
      title="Vision — DATAelixAIr™ Pre-Visit Brief + Medication Safety"
      description="Why DATAelixAIr starts with one product — a pre-visit brief and medication-safety checks for Indian primary care — assistive drafts, doctor sign-off, no autonomous diagnosis."
    />

    <section className="page-hero pt-32 pb-16 bg-background">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" animate="visible" className="max-w-2xl mx-auto text-center">
          <motion.p variants={fadeUp} custom={0} className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3.5">
            Vision
          </motion.p>
          <motion.h1 variants={fadeUp} custom={1} className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Start Narrow.{" "}
            <em className="not-italic text-primary">Earn the Right to Expand.</em>
          </motion.h1>
          <motion.p variants={fadeUp} custom={2} className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            We are building one product first — a pre-visit brief with medication-safety checks for Indian
            primary care — because a doctor who starts informed makes safer decisions. The platform grows
            only as pilot evidence earns it.
          </motion.p>
        </motion.div>
      </div>
    </section>

    {/* Problem today / first product */}
    <section className="py-16 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <div className="border border-primary/30 rounded-2xl p-8 bg-background">
            <p className="text-xs font-mono font-bold text-primary uppercase tracking-widest mb-3">The Problem Today</p>
            <h3 className="font-display text-lg font-bold text-foreground mb-3">Intake Starts From Zero</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              Symptoms, medication lists and allergies are collected verbally in a short consultation,
              often across a language gap — and medication risk surfaces at prescribing time, the last moment.
            </p>
          </div>
          <div className="border border-border rounded-2xl p-8 bg-background">
            <p className="text-xs font-mono font-bold text-muted-foreground uppercase tracking-widest mb-3">What We Are Building First</p>
            <h3 className="font-display text-lg font-bold text-foreground mb-3">Pre-Visit Brief + Medication Safety</h3>
            <p className="text-sm text-muted-foreground font-light leading-relaxed">
              Patient intake in Telugu, Hindi or English becomes a one-page draft brief with red flags and
              interaction checks — for doctor sign-off, never autonomous diagnosis.
            </p>
          </div>
        </div>
      </div>
    </section>

    {/* Roadmap */}
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3.5">Roadmap</p>
          <h2 className="font-display text-[clamp(2rem,3.5vw,2.5rem)] font-extrabold text-foreground">
            One Product, <em className="not-italic text-primary">Then the Platform</em>
          </h2>
          <p className="mt-4 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            Each stage is labelled honestly: what exists, what is being tested, and what is still roadmap.
          </p>
        </div>
        <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
          {roadmap.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-7 bg-card hover:border-primary/30 transition-all"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center">
                  <item.icon className="text-primary" size={20} />
                </div>
                <span className="text-[0.55rem] font-mono font-bold text-primary/70 uppercase tracking-widest">{item.status}</span>
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{item.title}</h3>
              <p className="text-xs text-muted-foreground font-light leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* Principles */}
    <section className="py-24 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3.5">Our Principles</p>
          <h2 className="font-display text-[clamp(2rem,3.5vw,2.5rem)] font-extrabold text-foreground">
            How We <em className="not-italic text-primary">Build</em>
          </h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 max-w-5xl mx-auto">
          {principles.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-7 bg-background hover:border-primary/30 transition-all"
            >
              <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <p.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{p.title}</h3>
              <p className="text-xs text-muted-foreground font-light leading-relaxed">{p.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* Doctrine */}
    <section className="py-24 bg-background">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3.5">Doctrine</p>
          <h2 className="font-display text-[clamp(2rem,3.5vw,2.5rem)] font-extrabold text-foreground mb-8">
            How Clinical Systems <em className="not-italic text-primary">Should Work</em>
          </h2>
          <div className="space-y-4">
            {[
              "Intake happens before the consultation, in the patient's language.",
              "The brief is a draft until the doctor signs off.",
              "If a safety check cannot run, it says so — never a silent all-clear.",
              "Red flags escalate to urgent review; they are never reassured away.",
              "Expansion follows pilot evidence, not the other way round.",
            ].map((line) => (
              <div key={line} className="flex items-start gap-3 border border-border rounded-xl p-4 bg-card">
                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0" />
                <p className="text-sm text-foreground font-medium leading-relaxed">{line}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-20 bg-card border-t border-border">
      <div className="container mx-auto px-4 text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">Pilot With Synthetic Cases First</h2>
        <p className="mt-3 text-muted-foreground font-light max-w-md mx-auto">
          We are inviting a small number of clinics to test the brief with synthetic cases and measure
          safety and time before any live-patient use. No live-patient pilot is running yet.
        </p>
        <div className="flex flex-wrap justify-center gap-4 mt-8">
          <Button variant="default" asChild>
            <Link to="/onboard">Apply for Pilot <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/security">Security & Governance</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/contact">Get in Touch</Link>
          </Button>
        </div>
      </div>
    </section>
  </div>
);

export default Vision;
