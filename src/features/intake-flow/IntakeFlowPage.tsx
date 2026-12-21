import TypeformIntake from "./TypeformIntake";

// Synthetic/local demo of the one-question intake. Real patient submission
// must use the visit-token route (/pre-visit-brief) once consent, storage,
// scanning and retention controls are in place.
export default function IntakeFlowPage() {
  return (
    <main className="container mx-auto px-4 py-12">
      <div className="mx-auto mb-8 max-w-2xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary">Pre-Visit Brief intake</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">One question at a time</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Type or speak in Telugu, Hindi or English, add previous prescriptions or reports,
          review, and a one-page brief is prepared for your doctor. Demo only — do not enter real patient details.
        </p>
      </div>
      <TypeformIntake />
    </main>
  );
}
