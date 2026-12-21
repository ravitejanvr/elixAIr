# Containment status 2026-12-21 (local only, not pushed/deployed)
- git fetch origin: GitHub main still e2b6452 (2026-10-02). Lovable live HEAD 4ea177fb (2026-12-21) is NOT on GitHub, so rebase onto live HEAD is impossible from git until Lovable syncs/pushes or live files are exported. Do not force.
- Fetched read-only via Lovable: elevenlabs-custom-llm, previsit-brief-extract, submit-previsit-brief + _shared/elevenlabs_llm_adapter.ts, _shared/previsit_extraction.ts. Installed locally with hardening:
  - elevenlabs-custom-llm: already shared-secret fail-closed; added POST-only + constant-time compare.
  - previsit-brief-extract: visit_token credential, one-extraction marker; generic 500 (no error leak). TODO atomic claim before LLM call, token expiry, rate limit.
  - submit-previsit-brief: visit_token credential; added 32KB cap, idempotency 409, generic 500. TODO token expiry, rate limit.
  - Note: previsit functions absent from live supabase/config.toml (only elevenlabs-custom-llm verify_jwt=false listed) — verify intended JWT posture before deploy.
- Remaining live-only drift (~73 files) still not in local repo. Full rebase requires GitHub sync of live HEAD.
- Tests: emergency_containment 5 + previsit_brief 4 = 9/9 pass; tsc --noEmit passes. Edge functions not runtime-checked (no Deno).

## Ported onto live code 2026-12-21 (elixair-repo, HEAD 4ea177fb)
Branch `emergency-containment-live-2026-12-21`. 77 files copied cleanly,
App.tsx + clinical-safety merged (live PreVisitBrief route and
symptom_duration retained). Extra fixes beyond the stale-repo port:
- `_shared/auth.ts`: removed unsigned-JWT payload.role fallback (N9) —
  forged service_role tokens rejected; this also hardens auth_guard.ts,
  which imports isServiceRoleToken. Contract test updated accordingly.
- `load-reasoning-context`: added requireAuth (was header-presence only).
- CI: package-lock.json synced (Lovable added two vite-plugin
  devDependencies to package.json/bun.lock only, breaking `npm ci`);
  typecheck step now `-p tsconfig.app.json` (bare tsc was a no-op).
Verified locally: npm ci OK, tsc app OK, vitest 45 files / 275 passed / 4 skipped.
Not pushed, not deployed. Edge functions not runtime-checked (no Deno).
