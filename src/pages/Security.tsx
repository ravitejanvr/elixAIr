import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import SEO from "@/components/SEO";
import {
  ShieldCheck, Lock, UserCheck, AlertTriangle, Eye, Database,
  FileCheck, ArrowRight, HeartPulse, ClipboardCheck,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.1, duration: 0.6 } }),
};

/*
 * Security & governance position for the one product we sell today:
 * Pre-Visit Brief + Medication Safety. Controls that exist are stated as
 * controls; assessments still in development are stated as such.
 * No compliance certification is claimed.
 */

const clinicalSafety = [
  {
    icon: UserCheck,
    title: "Doctor Sign-Off Required",
    desc: "Assistive, not autonomous. Every brief is a draft until the doctor reviews and signs it off.",
  },
  {
    icon: AlertTriangle,
    title: "Loud Failure",
    desc: "If an interaction or allergy check cannot run, the brief says it was not checked and requires manual review — never a silent all-clear.",
  },
  {
    icon: HeartPulse,
    title: "Red Flags Escalate",
    desc: "Must-not-miss presentations are flagged for urgent review with their triggering words shown.",
  },
  {
    icon: Eye,
    title: "Overrides Need a Reason",
    desc: "Overriding a safety flag requires a recorded reason, so decisions can be reviewed later.",
  },
];

const dataControls = [
  {
    icon: Lock,
    title: "Encryption & Access Control",
    desc: "Encryption in transit and at rest, with role-based access so each care-team role sees only what it needs.",
  },
  {
    icon: ClipboardCheck,
    title: "Audit Logging",
    desc: "Sign-offs, overrides and access are logged to support clinic review and incident investigation.",
  },
  {
    icon: Database,
    title: "Synthetic-First Pilots",
    desc: "The public demo uses synthetic data only. Pilots start with synthetic cases and a doctor test before any live-patient use.",
  },
  {
    icon: ShieldCheck,
    title: "Minimum Necessary Data",
    desc: "The brief collects what the consultation needs — symptoms, medications, allergies — and is designed to avoid collecting more.",
  },
];

const inDevelopment = [
  "Formal DPDP (India) and GDPR (UK) compliance assessment — in development; no certification is claimed yet.",
  "Patient consent records, retention and deletion workflows — being built and assessed before live-patient pilots.",
  "Data-residency options — to be confirmed per pilot, not promised in advance.",
  "Expanded interaction-check coverage — known pairs are flagged today; this is not an exhaustive guarantee.",
];

const Security = () => (
  <div>
    <SEO
      title="Security & Governance — DATAelixAIr™ Pre-Visit Brief + Medication Safety"
      description="How DATAelixAIr handles patient safety and data governance for the pre-visit brief: doctor sign-off, loud failure, access controls, audit logging, and compliance assessment in development."
    />

    <section className="page-hero pt-32 pb-16 bg-background">
      <div className="container mx-auto px-4">
        <motion.div initial="hidden" animate="visible" className="max-w-2xl mx-auto text-center">
          <motion.p variants={fadeUp} custom={0} className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3.5">
            Security & Governance
          </motion.p>
          <motion.h1 variants={fadeUp} custom={1} className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-foreground">
            Safety and Security,{" "}
            <em className="not-italic text-primary">Stated Plainly</em>
          </motion.h1>
          <motion.p variants={fadeUp} custom={2} className="mt-5 text-muted-foreground font-light leading-relaxed max-w-lg mx-auto">
            DATAelixAIr is one product — a pre-visit brief with medication-safety checks. This page states
            what controls exist today, what is still being assessed, and what we do not claim.
          </motion.p>
        </motion.div>
      </div>
    </section>

    {/* Clinical safety */}
    <section className="py-20 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Patient Safety</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] font-extrabold text-foreground">
            The Doctor Decides. <em className="not-italic text-primary">The System Flags.</em>
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
          {clinicalSafety.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-7 bg-background hover:border-primary/30 transition-all"
            >
              <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <item.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* Data controls */}
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4">
        <div className="text-center mb-14">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">Data Controls</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] font-extrabold text-foreground">
            Controls in Place <em className="not-italic text-primary">Today</em>
          </h2>
        </div>
        <div className="grid md:grid-cols-2 gap-5 max-w-4xl mx-auto">
          {dataControls.map((item, i) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="border border-border rounded-2xl p-7 bg-card hover:border-primary/30 transition-all"
            >
              <div className="w-10 h-10 rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center mb-4">
                <item.icon className="text-primary" size={20} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground mb-2">{item.title}</h3>
              <p className="text-sm text-muted-foreground font-light leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>

    {/* In development / not claimed */}
    <section className="py-20 bg-card border-y border-border">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto">
          <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary mb-3">In Development</p>
          <h2 className="font-display text-[clamp(1.8rem,3.5vw,2.5rem)] font-extrabold text-foreground mb-4">
            What We Do <em className="not-italic text-primary">Not Claim Yet</em>
          </h2>
          <p className="text-muted-foreground font-light leading-relaxed mb-8">
            We would rather state this plainly than badge it. Each item below is being built or assessed
            before live-patient pilots, and none should be read as a current certification.
          </p>
          <div className="space-y-4">
            {inDevelopment.map((line) => (
              <div key={line} className="flex items-start gap-3 border border-border rounded-xl p-4 bg-background">
                <FileCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p className="text-sm text-foreground font-medium leading-relaxed">{line}</p>
              </div>
            ))}
          </div>
          <p className="mt-8 text-sm text-muted-foreground font-light leading-relaxed">
            Not for emergency use. If a patient describes emergency symptoms, follow your clinic's urgent-care
            pathway immediately — do not wait for a brief.
          </p>
        </div>
      </div>
    </section>

    {/* CTA */}
    <section className="py-20 bg-background">
      <div className="container mx-auto px-4 text-center">
        <h2 className="font-display text-2xl font-bold text-foreground">Questions Before a Pilot?</h2>
        <p className="mt-3 text-muted-foreground font-light max-w-md mx-auto">
          Pilots start with synthetic cases and a doctor test. No live-patient pilot is running yet.
        </p>
        <div className="flex flex-wrap justify-center gap-4 mt-8">
          <Button variant="default" asChild>
            <Link to="/onboard">Apply for Pilot <ArrowRight className="ml-1 h-4 w-4" /></Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/previsit-demo">See the Demo Brief</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/contact">Get in Touch</Link>
          </Button>
        </div>
      </div>
    </section>
  </div>
);

export default Security;
