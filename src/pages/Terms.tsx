import SEO from "@/components/SEO";

const Terms = () => (
  <div className="page-hero container mx-auto max-w-3xl px-4 pb-24 pt-32">
    <SEO title="Terms of Use — DATAelixAIr™ by elixAIr" description="Terms for using DATAelixAIr™, the pre-visit brief and medication-safety support tool for Indian primary care, developed by elixAIr." />
    <h1 className="font-display text-3xl font-extrabold text-foreground mb-8">Terms of Use</h1>
    <p className="text-xs text-muted-foreground mb-8">Last updated: December 2026</p>

    <div className="prose prose-sm max-w-none space-y-6 text-foreground/90">
      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">1. Who may use DATAelixAIr™</h2>
        <p className="text-sm text-muted-foreground">
          Clinic accounts are for <strong className="text-foreground">registered healthcare
          professionals</strong> and authorised representatives of healthcare institutions.
          By opening a clinic account, you confirm that you hold valid registration (for
          example, with the National Medical Commission in India or the GMC in the UK) or
          are acting for a registered healthcare institution. Patients may use the
          registration, intake and visit-status links their clinic shares with them; those
          links do not create a clinic account.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">2. Assistive tool, not medical advice</h2>
        <p className="text-sm text-muted-foreground">
          DATAelixAIr™ prepares assistive drafts — such as a pre-visit brief and
          medication-safety flags — for a doctor to review. It does <strong className="text-foreground">not</strong> provide
          medical advice, a diagnosis or a treatment recommendation, and nothing it
          produces is final until the treating doctor has reviewed and signed it off.
          Medication checks cover a limited, curated set of known interactions and allergy
          conflicts; the absence of a flag is not a guarantee that a medicine is safe for a
          particular patient. All clinical decisions remain the sole responsibility of the
          treating doctor.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">3. No emergency use</h2>
        <p className="text-sm text-muted-foreground">
          DATAelixAIr™ is <strong className="text-foreground">not designed for emergency or
          life-threatening situations</strong> and must not delay urgent care. In an
          emergency, call your local emergency number immediately (112 in India) or go to
          the nearest hospital.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">4. Development and pilot software</h2>
        <p className="text-sm text-muted-foreground">
          DATAelixAIr™ is in development and pilot preparation. Features may change, be
          unavailable, or be withdrawn, and pilot features are provided "as is" without
          warranty. Demo pages use synthetic sample data only.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">5. Limitation of liability</h2>
        <p className="text-sm text-muted-foreground">
          To the maximum extent permitted by law, elixAIr's total liability arising from
          DATAelixAIr™ is limited to the fees, if any, paid for the service in the
          12 months preceding the claim. We are not liable for indirect, incidental or
          consequential damages. Nothing in these terms limits liability that cannot be
          limited by law.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">6. Acceptable use</h2>
        <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
          <li>Do not enter real patient data into demo or trial environments.</li>
          <li>Do not share patient links, or another person's visit details, with anyone who does not need them for that visit.</li>
          <li>Do not attempt to reverse-engineer, misuse or disrupt the service or its AI models.</li>
          <li>Comply with all applicable healthcare and data-protection laws in your jurisdiction.</li>
        </ul>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">7. Governing law</h2>
        <p className="text-sm text-muted-foreground">
          These terms are governed by the laws of England and Wales. This does not affect
          any mandatory rights you have under the law of the country where you live or
          receive care.
        </p>
      </section>

      <section>
        <h2 className="font-display text-xl font-bold text-foreground mb-3">8. Contact</h2>
        <p className="text-sm text-muted-foreground">
          Questions about these terms? Contact us at{" "}
          <a href="mailto:raviteja.nvr@elixair.uk" className="text-primary hover:underline">raviteja.nvr@elixair.uk</a>
        </p>
      </section>
    </div>
  </div>
);

export default Terms;
