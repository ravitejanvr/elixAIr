# Site alignment audit — 2026-12-21

Positioning: **Pre-Visit Brief + Medication Safety for Indian primary care** (assistive, doctor sign-off).

## Fixed in this PR
- PreVisitBriefCard: bare inline styles → site design system (Card/Badge/Button/Input), overlap fixed, sections for symptoms/meds/allergies/interaction, loud NOT CHECKED state, override reason + audit ledger.
- /previsit-demo: page wrapper explaining synthetic demo.
- Homepage hero/SEO/trust/safety/CTA: generic "AI clinical workspace / diagnosis" → Pre-Visit Brief + medication safety, Telugu/Hindi/English intake, demo link, assistive-not-autonomous.
- Homepage mock safety panel: "No drug interactions / No allergy conflicts" (silent all-clear) → check shown / allergies surfaced.
- PatientTrustBanner: "encrypted end-to-end" (false) → in transit and at rest.
- Blog ProductInsightBlock + ArticleDetail: FHIR/seamless claims → roadmap/not live; quantified time claims (60%, 15→2 min, seconds) → illustrative, unproven.
- SEO structured data: "probabilistic diagnosis support" → pre-visit/medication-safety.
- Redirect-only Services/ServiceDetail code: "100% Compliant", standards-compliant → in development/roadmap.
- HeroDashboard (unused): "under 60 seconds" removed.

## Checked, OK
- Routes: /, /vision, /blog, /privacy, /terms, /contact live; /services, /solutions, /pricing, /affiliate, /clinic-locator redirect (no broken pages); /pre-visit-brief requires visit token by design ("invalid link" without one); /previsit-demo public synthetic.
- Compliance wording now "assessment in development" across Index/TrustSection/CookieConsent/ServiceDetail.

## Remaining (not in this PR)
- Vision/Blog/Solutions content still broader platform narrative; align after doctor test.
- Privacy page rights wording should be lawyer-reviewed before pilot.
- Pricing/affiliate/clinic-locator are redirects — remove nav links if any point there.
- Interaction check is local curated pairs only; commercial source at pilot stage.
- No FHIR/ABDM live; SNOMED fixture in demo engine, production terminology service separate.
