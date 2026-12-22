// Pilot phase 1 (2026-12-22): pure visit-token evaluation, shared by the
// token edge functions (validate-intake, submit-intake, submit-previsit-brief)
// and unit-tested from src/__tests__/pilot_auth_token.test.ts.
// A visit token is a single-use, expiring credential: it must not work after
// expiry, after a successful intake submission consumed it, or once the visit
// has moved past intake states.
export interface VisitTokenState {
  status: string;
  visit_token_expires_at: string | null;
  visit_token_consumed_at: string | null;
}

export type VisitTokenVerdict =
  | { ok: true }
  | { ok: false; reason: "expired" | "consumed" | "processed" };

export const INTAKE_OPEN_STATUSES = ["registered", "triage"];

export function evaluateVisitToken(
  visit: VisitTokenState,
  now: Date = new Date(),
): VisitTokenVerdict {
  if (visit.visit_token_consumed_at) return { ok: false, reason: "consumed" };
  if (
    visit.visit_token_expires_at &&
    new Date(visit.visit_token_expires_at).getTime() <= now.getTime()
  ) {
    return { ok: false, reason: "expired" };
  }
  if (!INTAKE_OPEN_STATUSES.includes(visit.status)) {
    return { ok: false, reason: "processed" };
  }
  return { ok: true };
}
