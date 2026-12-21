import { useState } from "react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import SEO, { ORG_JSONLD } from "@/components/SEO";
import { User, Mail, MapPin, Handshake, Languages, Send } from "lucide-react";

const CONTACT_EMAIL = "raviteja.nvr@elixair.uk";

const contactJsonLd = {
  ...ORG_JSONLD,
  contactPoint: [
    {
      "@type": "ContactPoint",
      telephone: "+44-7471-522177",
      contactType: "Pilot and partnership enquiries",
      areaServed: "GB",
      email: CONTACT_EMAIL,
      availableLanguage: "English",
    },
    {
      "@type": "ContactPoint",
      telephone: "+91-9985-937007",
      contactType: "Pilot and partnership enquiries",
      areaServed: "IN",
      email: CONTACT_EMAIL,
      availableLanguage: ["English", "Hindi", "Telugu"],
    },
  ],
};

const inputClass =
  "bg-dark-foreground/[0.04] border border-dark-foreground/10 rounded-xl px-4 py-3.5 text-sm text-dark-foreground placeholder:text-dark-foreground/60 outline-none focus:border-primary focus:bg-primary/5 transition-all";
const labelClass = "text-xs font-medium uppercase tracking-[0.06em] text-dark-muted";

const Contact = () => {
  const { toast } = useToast();
  const [submitted, setSubmitted] = useState(false);

  // There is no contact-form backend yet, so the form composes an email in
  // the visitor's own mail app instead of pretending to store the message.
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const firstName = String(form.get("firstName") || "").trim();
    const lastName = String(form.get("lastName") || "").trim();
    const email = String(form.get("email") || "").trim();
    const organisation = String(form.get("organisation") || "").trim();
    const type = String(form.get("type") || "").trim();
    const message = String(form.get("message") || "").trim();

    const subject = `DATAelixAIr enquiry — ${type || "General"}`;
    const body = [
      `Name: ${firstName} ${lastName}`.trim(),
      `Email: ${email}`,
      organisation ? `Organisation: ${organisation}` : null,
      type ? `I am a: ${type}` : null,
      "",
      message,
    ]
      .filter((line) => line !== null)
      .join("\n");

    window.location.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSubmitted(true);
    toast({
      title: "Opening your email app",
      description: "Please press send there so your message reaches us.",
    });
  };

  const contactRows: { icon: React.ReactNode; label: string; value: string; href?: string }[] = [
    { icon: <User className="h-5 w-5" />, label: "Lead Product Manager", value: "Raviteja Natukula, MBA — Global Healthcare Management" },
    { icon: <Mail className="h-5 w-5" />, label: "Email", value: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
    { icon: <MapPin className="h-5 w-5" />, label: "UK", value: "+44 7471 522177", href: "tel:+447471522177" },
    { icon: <MapPin className="h-5 w-5" />, label: "India", value: "+91 9985 937007", href: "tel:+919985937007" },
    { icon: <Handshake className="h-5 w-5" />, label: "Open To", value: "Clinic pilots, partners, investors and advisors" },
    { icon: <Languages className="h-5 w-5" />, label: "Languages", value: "English, Hindi and Telugu" },
  ];

  return (
    <div>
      <SEO title="Contact Us — DATAelixAIr™ by elixAIr" description="Talk to elixAIr about a DATAelixAIr™ pilot: pre-visit brief and medication-safety support for Indian primary care clinics, with doctor sign-off." />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(contactJsonLd) }} />

      <section className="bg-dark page-hero pt-32 pb-24">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-2xl">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary-light mb-3.5">Get in Touch</p>
            <h1 className="font-display text-[clamp(2.2rem,4vw,3.5rem)] font-extrabold leading-[1.1] tracking-tight text-dark-foreground">
              Interested in a Pilot for <em className="not-italic text-primary">Your Clinic?</em>
            </h1>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-20 mt-16 items-start">
            {/* Contact Info */}
            <motion.div initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              <p className="text-dark-muted font-light leading-relaxed mb-10">
                DATAelixAIr™ is in development and pilot preparation: a pre-visit brief
                and medication-safety checks for Indian primary care, always as a draft
                for the doctor to sign off. If you run a clinic, or would like to partner,
                invest or advise, we would love to hear from you.
              </p>

              <div className="space-y-7">
                {contactRows.map((c) => (
                  <div key={c.label} className="flex items-start gap-4">
                    <div className="w-[42px] h-[42px] rounded-xl teal-muted-bg border teal-muted-border flex items-center justify-center text-base shrink-0">
                      {c.icon}
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-[0.08em] text-dark-muted">{c.label}</p>
                      {c.href ? (
                        <a href={c.href} className="block text-sm text-dark-foreground mt-1 hover:text-primary transition-colors">
                          {c.value}
                        </a>
                      ) : (
                        <p className="text-sm text-dark-foreground mt-1">{c.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Form */}
            <motion.div initial={{ opacity: 0, x: 20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }}>
              {submitted ? (
                <div className="text-center p-10 teal-muted-bg border teal-muted-border rounded-[20px]">
                  <Send className="mx-auto mb-3 h-10 w-10 text-primary" />
                  <h3 className="font-display text-xl font-bold text-dark-foreground">Almost there</h3>
                  <p className="text-sm text-dark-muted mt-2">
                    Your email app should have opened with your message ready — please
                    press send there so it reaches us. If nothing opened, email us
                    directly at{" "}
                    <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary underline">
                      {CONTACT_EMAIL}
                    </a>.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="flex flex-col gap-4 rounded-3xl border border-dark-foreground/10 bg-dark-foreground/[0.03] p-6 shadow-2xl backdrop-blur sm:p-8">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label htmlFor="contact-first-name" className={labelClass}>First Name</label>
                      <input id="contact-first-name" name="firstName" required autoComplete="given-name" placeholder="Your first name" className={inputClass} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label htmlFor="contact-last-name" className={labelClass}>Last Name</label>
                      <input id="contact-last-name" name="lastName" required autoComplete="family-name" placeholder="Your last name" className={inputClass} />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="contact-email" className={labelClass}>Work Email</label>
                    <input id="contact-email" name="email" required type="email" autoComplete="email" placeholder="you@clinic.org" className={inputClass} />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="contact-organisation" className={labelClass}>Organisation (optional)</label>
                    <input id="contact-organisation" name="organisation" autoComplete="organization" placeholder="Clinic / company name" className={inputClass} />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="contact-type" className={labelClass}>I am a…</label>
                    <select id="contact-type" name="type" required defaultValue="" className={inputClass}>
                      <option value="" disabled>Select type…</option>
                      <option>Clinic owner / doctor</option>
                      <option>Clinic or hospital leader</option>
                      <option>Investor</option>
                      <option>Advisor / consultant</option>
                      <option>Technology partner</option>
                      <option>Other</option>
                    </select>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label htmlFor="contact-message" className={labelClass}>How can we collaborate?</label>
                    <textarea id="contact-message" name="message" required rows={4} placeholder="Tell us about your clinic, pilot interest or partnership idea…" className={`${inputClass} resize-y min-h-[120px]`} />
                  </div>

                  <p className="text-xs text-dark-muted leading-relaxed">
                    This form opens your email app with the message ready to send;
                    nothing is stored on this website. Please do not include patient
                    information.
                  </p>

                  <Button variant="default" size="lg" type="submit" className="self-start mt-2">
                    Send via Email →
                  </Button>
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
