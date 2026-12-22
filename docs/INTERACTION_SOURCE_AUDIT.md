# Interaction Source Audit — Phase 3 (2026-12-22)

## Sources found
| Source | State | Wired into brief? |
|---|---|---|
| Curated local list `src/features/previsit-brief/interactions.ts` | Expanded Phase 3, versioned `curated-2026.12.22-3` | Yes — brief + post-prescription gate + quick-edit re-check |
| Supabase `drug_interactions` table (migration 20260310143314) | Contents/row count unverified, authenticated-read RLS | No — do not wire in unverified |
| RxNav edge checker `supabase/functions/_shared/drug_interactions.ts` | Upstream endpoint retired, loud-failure only | No |

## Decision
Expand and version the curated high-risk list (Indian brands, combinations,
class rules), pharmacist-review pack generated from the rules themselves
(`docs/PHARMACIST_INTERACTION_REVIEW.md`), and define `InteractionSource`
so a licensed feed (DrugBank / Lexicomp / BNF) can replace/extend it without
changing callers. Loud-failure contract unchanged: unrecognised medicine =
NOT CHECKED, never clean.

## Before pilot
1. Pharmacist sign-off on review pack; apply amendments, bump version.
2. Verify or drop Supabase `drug_interactions` table contents.
3. Licensed-source procurement decision for scale-up.
