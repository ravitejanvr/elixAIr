/**
 * True only when `token` is exactly this project's service-role key
 * (constant-time comparison). Emergency containment 2026-12-21: the
 * previous fallback decoded the token as an UNSIGNED JWT and trusted
 * payload.role === "service_role" — anyone could forge such a token
 * (header.payload.anything) and be treated as service role by
 * ddx-engine, calculate-diagnostic-probabilities{,-v2,-v3} and
 * generate-physiological-context. Never trust unverified JWT claims.
 * Inter-function callers must send the raw SUPABASE_SERVICE_ROLE_KEY.
 */
export function isServiceRoleToken(token: string, serviceRoleKey: string): boolean {
  if (!token || !serviceRoleKey) return false;
  let diff = token.length ^ serviceRoleKey.length;
  const n = Math.max(token.length, serviceRoleKey.length);
  for (let i = 0; i < n; i++)
    diff |= (token.charCodeAt(i) || 0) ^ (serviceRoleKey.charCodeAt(i) || 0);
  return diff === 0;
}
