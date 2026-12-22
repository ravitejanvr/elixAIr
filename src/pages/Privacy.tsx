import SEO from "@/components/SEO";

const Privacy = () => (
  <div className="page-hero container mx-auto max-w-3xl px-4 pb-24 pt-32">
    <SEO title="Privacy Policy — DATAelixAIr™ by elixAIr" description="How elixAIr handles personal data on the DATAelixAIr™ website and in patient intake, registration and visit-status pages." />
    <h1 className="font-display text-3xl font-extrabold text-foreground mb-8">Privacy Policy</h1>
    <p className="text-xs text-muted-foreground mb-8">Last updated: December 2026</p>

    <div className="prose prose-sm max-w-none space-y-6 text-foreground/90">
      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">1. Scope</h2>
        <p className="text-sm text-muted-foreground">
          This policy covers the DATAelixAIr™ website and the patient-facing pages a clinic
          may share with you, such as visit registration, pre-visit intake and visit status.
          DATAelixAIr™ is in development and pilot preparation; it is not yet in routine
          clinical use. Our formal DPDP/GDPR compliance assessment is in development, and
          this policy will be updated as that work completes.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">2. What we collect</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
          <li><strong className="text-foreground">Enquiries:</strong> If you email us, we receive your name, email address, organisation and message.</li>
          <li><strong className="text-foreground">Clinic accounts:</strong> Name, email address, role and clinic details for authorised clinic users.</li>
          <li><strong className="text-foreground">Patient visit information:</strong> When a clinic gives you a registration or intake link, the details you enter — such as name, age, gender, phone number, symptoms, existing conditions, medicines and allergies — are stored for that clinic so its care team can prepare for and manage your visit.</li>
          <li><strong className="text-foreground">Device storage:</strong> Your cookie-consent choices and, for signed-in clinic users, session information are stored in your browser. We do not store health information in cookies.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">3. What we do not do</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
          <li>We do not sell personal data or share it with advertisers.</li>
          <li>Demo pages use synthetic sample data. Please do not enter real patient information into a demo or into the contact form.</li>
          <li>AI features prepare drafts for a doctor to review; they do not make clinical decisions about you.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">4. Storage and security</h2>
        <p className="text-sm text-muted-foreground">
          Data is held with cloud hosting and database providers using encryption in transit
          and at rest, with access limited by role. No system is completely secure, so
          please tell your clinic — and us — promptly if you believe a link shared with
          you has been used by someone else.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">5. Service providers</h2>
        <p className="text-sm text-muted-foreground">
          We use service providers for cloud hosting, databases and authentication. Where a
          clinic enables an AI feature, the text needed for that feature (for example, your
          own description of your symptoms) may be processed by an AI model provider to
          prepare a draft brief for your doctor. Providers process data only to run the
          service for us and your clinic.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">6. Your rights</h2>
        <p className="text-sm text-muted-foreground">
          Depending on the law that applies to you — including India's Digital Personal
          Data Protection Act and UK/EU GDPR — you may have rights to access, correct or
          erase your personal data, withdraw consent, and complain to a supervisory
          authority. For visit information, your clinic is usually the first point of
          contact, as it decides how your care records are kept; you can also contact us
          using the details below and we will help route your request. Withdrawing
          consent stops further use of your intake answers for a brief; it does not
          delete a care record your clinic must keep by law.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">7. Retention</h2>
        <p className="text-sm text-muted-foreground">
          Pilot defaults: a pre-visit brief and the answers behind it are kept for up to
          90 days, uploaded prescriptions or reports for up to 30 days, and a record that
          you consented (without clinical details) for up to 3 years. Your clinic may
          need to keep your care record longer where the law requires it, and may set
          shorter periods. You may ask us to delete enquiry emails you have sent us at
          any time.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">8. Contact</h2>
        <p className="text-sm text-muted-foreground">
          For privacy enquiries, data access requests or complaints:<br />
          <strong className="text-foreground">Email:</strong>{" "}
          <a href="mailto:raviteja.nvr@elixair.uk" className="text-primary hover:underline">raviteja.nvr@elixair.uk</a>
        </p>
      </section>
    </div>
  </div>
);

export default Privacy;
