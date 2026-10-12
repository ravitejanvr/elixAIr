# DATAelixAIr — Roadmap to Pilot-Ready
Drafted 2026-09-18, from the current forensic audit, benchmark remeasurement, and tonight's CI work.

---

## Definition of "pilot-ready"

Pulled from your own original build plan (Slice 3) and everything confirmed since. Pilot-ready
means all of the following are true, not just the product demo working:

1. A real Supabase project you own, with CI that tests before it deploys.
2. The system's deterministic guarantees (must-not-miss escalation, guideline currency, drug
   interaction bounds) are verified correct — not just present in the architecture diagram.
3. The Pre-Visit Brief — the actual product wedge — exists and has been used by real doctors on
   real (or realistically real) cases, with their feedback captured.
4. Every accuracy or safety claim you'd tell a pilot clinic is backed by evaluation with external
   ground truth, not AI-generated cases graded against themselves.
5. A clinical safety case, a DPDP data-protection assessment, clinician-override logging, and an
   incident process exist as real documents, not TODOs.
6. 2–3 clinics have agreed to pilot it.

Nothing below ships to a pilot clinic until all six are true.

---

## Roadmap — five phases

```
Phase 0: Foundation & Hardening        (own infra, CI closes the loop, cheap safety fixes)
Phase 1: Reasoning Engine Resolution   (decide V1 vs V3, stop chasing differential-accuracy)
Phase 2: Pre-Visit Brief MVP           (the actual product — LLM+retrieval for breadth)
Phase 3: Real Evaluation               (external ground truth, the doctor test)
Phase 4: Pilot Governance              (safety case, DPDP, override logging, incident process)
```

Research (the governance/verification paper, the terminology-platform paper, PhD program search)
runs in parallel throughout — it isn't a phase, it's a lane that draws evidence from every phase
as it happens.

**Publication priority — complete, 2026-10-03.** Published via Zenodo rather than arXiv as
originally planned (decision made outside this session; DOI/link not yet recorded here — add once
available). Engineering is the active focus again as of this date. Items 25 and 13 already shipped
during the nominal "paused" window; this backlog now resumes in full, starting from item 13's
known-incomplete state — SNOMED resolution is wired and proven correct for some terms, but a real
`terminology_canonicalize` timeout bug (tracked separately, see item 13's row below) means common
diagnosis names currently fail silently.

---

## Publication priority (active, 2026-09-25)

**Why this jumps the queue.** A PhD application needs evidence of real research capability now, not
after the product is pilot-ready — that timeline doesn't fit an application cycle.

**Revised 2026-09-24→25** after weighing options against a live Supabase backup (accessed by a
separate session/agent this one can't reach) and validating every material claim through Lovable
before committing to a plan — see the decision record below. The original three engineering-session
candidates (terminology pipeline, verification-masking taxonomy, decoupled safety evaluation) are
superseded by two better-evidenced candidates found in the backup's actual usage/benchmark history.

### LEAD PAPER — Unrecorded metric provenance during active engine tuning

**Revised 2026-09-25 after a deliberate adversarial/blind re-check** — the 2026-09-25 "confirmed
mechanism" write-up below this line (in prior revisions) overstated the finding. Two AI-generated
accounts (mine and Lovable's) had converged on a dramatic, tidy explanation — weak evidence on its
own, since both are more likely to agree on an interesting story than a boring one, and the prompts
that produced it were leading. Re-checked via a blind prompt that withheld the prior conclusion and
asked Lovable to reconstruct events independently, actively look for a benign explanation, and
attack the claim rather than confirm it. Recorded here in full because the correction *is* the
finding — this is exactly the discipline gap the paper itself is about, caught in the act of writing
the paper about it.

**What's actually confirmed, narrower than before:**

On 2026-09-08, the benchmark dashboard's fast path (`runBenchmarkPipeline`, "O2") scored a candidate
list produced directly by the diagnosis-scoring engine — the exact component that day's tuning was
changing (five same-day notes: missing candidates, unused priors, prior compression, specificity
weighting; most measurements that day ran the engine directly, ~0.6s/case, and said so). That is a
defensible choice *for engine-tuning work* — the fast path measured the thing being changed. It
stops being defensible only once those numbers get reported as end-to-end product accuracy, because
the fast path's list is not the same as the final, post-processed list a doctor actually sees.
Nothing in `benchmark_suite_runs`/`benchmark_suite_results` recorded which list, or which underlying
engine (V1/V3), any given stored row actually scored — only a cosmetic `pipeline_mode` phase label,
identical across Sep 8/18/20 regardless of what ran underneath. Real per-case engine tracking only
started 2026-09-19.

**What's ruled out, checked rather than assumed:**
- **Speed as a motive or as forensic evidence** — tested twice, failed both times. The fast path
  wasn't measurably faster in practice (5.1–6.5s/case on Sep 8 vs. 5.3s on a warm confirmed-production
  run on Sep 18), so "hard-coded for speed" isn't even the right motive to attribute; and a
  latency-based attempt to tell O1/O2 apart post hoc failed (confirmed-O1 runs ranged 5.2s–32.6s,
  fully overlapping the Sep 8 range).
- **Code drift between Sep 8 and the Sep 18 remeasurement** — essentially none; the only changes to
  shared/engine code between the last Sep 8 run (09:29) and the first Sep 18 remeasurement (09:11)
  were to the benchmark runner itself.
- **Case-set instability or non-determinism** — zero; repeat runs on the same pipeline match
  case-for-case.
- **Deliberate concealment** — no evidence found. The relevant default (`executionMode: "benchmark"`)
  was set with no comment in the commit that introduced it (`5f1e00fc`, 2026-03-25); nothing suggests
  anyone knowingly chose it for this specific day's work.

**What does NOT hold up, corrected 2026-09-25:** the original "56% (benchmark) vs. 28% (production)"
headline comparison is not a clean before/after on the same instrument, and should not be presented
as one. Nobody ran real production on Sep 8, before or after tuning — there is no valid pre-tuning
production baseline at all. The Sep 18 "28%" remeasurement itself is contaminated: `engine_force.ts`
(deterministic engine pinning) wasn't added until 2026-09-19, so those runs went through the
probabilistic rollout, not a forced engine, and worked out (from routing each case's `visit_id`
under the then-live 10% rollout) to ~84% V1 / 16% V3 — V1 being the weaker engine later replaced by
V3 as production default. Pinned-engine runs confirm the effect directly: V1 alone scored 26%
(31/120), V3 alone 37.5% (45/120) — so the defensible comparator is 56% vs. 37.5%, not 56% vs. 28%,
and even that comparator conflates three effects that can't be cleanly separated with only 120 cases
and no held-out set: (1) which list got scored (the largest factor), (2) engine-mix contamination in
the comparator (~10 points), (3) tuning directly on the only cases available. A true isolating
experiment (re-running a pre-Sep-8 snapshot of the engine and data through production) isn't
cleanly reconstructable now.

**Corrected thesis:** *"The reported metric was read from a tuned internal candidate list, not the
list shown to the doctor, and nothing recorded which."* This is an unrecorded-metric-provenance /
eval-artifact-identity finding during active engine tuning — narrower than the original
"benchmark-to-production divergence" framing, but more defensible, and arguably a cleaner
contribution: it's closer to the industry-recognized *eval/serving mismatch* failure mode than to
classical dev-set overfitting, and it still ties to this project's other documented masking
incidents through the same root cause (no recorded provenance of what was actually measured), not
through the abandoned "hidden pipeline swap" framing.

**Related work to read and position against before writing** (literature check, 2026-09-24 — none
appear to cover this exact case, but all close enough to require explicit differentiation): Dwork et
al., *reusable holdout / adaptive data analysis*; *training-serving skew* / eval-serving mismatch
(the right applied term for the corrected thesis); *The Benchmark Lottery*; *The widening evaluation
gap in medical LLM research, 2023–2026* (arXiv 2609.11770); *GAPS* (clinically-grounded AI-clinician
benchmark).

**Scope discipline:** development-practice / evaluation-methodology paper. No claim about this
system's actual diagnostic accuracy or clinical safety — state that explicitly. The 120 cases are
internally-authored synthetic cases — irrelevant to this paper's claim but state it plainly anyway.
Do not resurrect the 56-vs-28 framing in the writing; use 56-vs-37.5 with the three-factor breakdown
if a "vs. production" number is needed at all, and lead with the provenance claim instead of a
before/after number wherever possible.

**Methodology note worth keeping in the paper itself:** the correction process above — two AI
systems converging on a dramatic explanation under leading prompts, then a deliberate blind
re-check narrowing it to something more defensible — is itself relevant supporting material for a
paper about unverified metrics, not just process trivia to omit.

**Not yet decided:** whether to release the run logs / flip-analysis / analysis script as an
artifact. Given the paper's subject is evaluation discipline, doing so is on-theme, not just
good practice — leaning yes.

**Corroborating instance, independent of the Sep 8 finding — item 30's adversarial-floor
near-miss, 2026-10-02 LinkedIn exchange prompted the connection.** A reader's comment on a public
post about this paper's subject raised the general point directly: a clinician reading per-case
failures catches regressions a summary accuracy figure won't, such as a change that fixes an easy
case while silently breaking an atypical one. This project already has a concrete, dated instance
of exactly that — not hypothetical, not from the Sep 8 incident, and not previously connected to
this paper's narrative.

Item 30 (`neurological_deficit` false positives, fixed 2026-10-09, PR #43): the first version of
the fix added `week(s)`/`progressive` to a chronic-duration regex specifically to resolve one
target case (`ambig-028`, orthostatic weakness at 3 weeks). It did resolve it — and, unnoticed by
that single-case check, also silently suppressed escalation on three genuine, safety-critical
adversarial cases using the same words at the same timescale: metastatic spinal cord compression
(`adv-010`, "5 days progressive"), hypercalcemia of malignancy (`adv-017`, "2 weeks progressive"),
and lithium toxicity (`adv-021`, "2 days progressive"). The regression caught it, not inspection:
`ADVERSARIAL_FLOOR` (a fixed 19/30 floor on a held-out adversarial case slice) dropped to 16/30
before the change shipped, forcing a revert of that regex addition — which is also why `ambig-028`
itself remains deliberately unfixed today (see the item 30 decision record below).

This is the same failure mode as the Sep 8 finding — a metric that looks like it improved while
actually hiding a regression — but surfaced by a different mechanism (a held-out adversarial floor
test catching it pre-ship, vs. a retrospective audit catching the Sep 8 case post hoc) and on a
genuinely independent axis (rule-based safety escalation logic, not benchmark provenance/engine
identity). Two independent instances of the same meta-pattern, from the same codebase, is stronger
corroborating evidence for the paper's general claim than either alone — cite both, not just Sep 8.
It also argues for naming the `ADVERSARIAL_FLOOR`-style mechanism (a fixed, never-relaxed floor on
a held-out adversarial slice, checked every change) as a second concrete intervention alongside the
frozen once-scored set and per-run provenance logging already planned — it is, in miniature, the
same control the reader's comment was asking for, already implemented and already caught a real
near-miss, just not yet applied to the benchmark-provenance problem this paper is centrally about.

### SECOND PAPER (shorter, scoped) — Multilingual symptom normalization for Indian primary care

**What it is.** Compares a lexicon, SNOMED trigram search, and an LLM on mapping Hindi/Telugu/
Urdu/code-mixed symptom phrases to SNOMED concepts. Live-validated seed data:
`symptom_language_map` (114 phrases: 92 English, 22 Hindi), `regional_lexicon` (105 entries: 44
Telugu, 38 English, 15 Hindi, 8 Urdu) — thin, a starting seed only. The real contribution is a new
double-annotated evaluation set.

**Scope, set deliberately small given a solo applicant and a PhD-application timeline:** ~500
double-annotated phrases is the realistic ceiling (Lovable's independent estimate: 40–80+
annotator-hours per language; my own estimate matched before asking), not 1,000. Start with Hindi +
Telugu (better seed coverage); Urdu and code-mixed registers are future work in the paper, not a
submission blocker.

**Novelty caveat, unresolved:** literature check (2026-09-24) found no direct prior work on this
exact question (SNOMED, not ICD-10; three-method comparison; Indian code-mixed languages
specifically), but found close adjacent work that must be read and cited before claiming novelty:
*IndiHealthBench*, *"Evaluating Ambient Clinical Scribes in India"* (arXiv, Sept 2026), *"Using LLMs
for Multilingual Clinical Entity Linking to ICD-10"* (arXiv 2509.04868). Do this reading before
committing further effort, not after a draft exists.

### DROPPED — Indian brand-to-generic drug normalization resource

Not a licensing problem (all three drug-ingestion functions pull from NLM's public RxNorm service,
no evidence of scraping a commercial source) — a **premise** problem. RxNorm is US-focused; the
actual India-specific brand table is only 305 rows. Live-validated: drug master 14,666 rows /
`rxnorm_id` filled on all of them, brand map 1,822 rows / `rxnorm_cui` filled on 1,750 — the "codes
mostly missing" concern that motivated dropping this a first time was itself wrong, but the resource
still isn't what an "Indian brand normalization" paper needs it to be. Not revisited unless the
India-specific brand coverage grows substantially.

### Still open, unrelated to the paper decision but flagged repeatedly and not yet actioned

Three RLS/access-control gaps from an automated security check, left open at an earlier explicit
choice to defer. Reassessed 2026-09-25 under the same adversarial/blind check used above (asked to
attack its own earlier "spoofable" framing, not just repeat it):
- Shared report + patient visit-status links: token-gated, closer to a private link than "anyone can
  fake it" — the original framing overstated it. Real residual risk depends on token entropy and
  expiry, which hasn't been checked yet. Worth a short hardening pass, not an active-leak fix.
- `physiological_states` readable by any signed-in user: 400 rows of reference definitions (state
  name, description, body system), no patient data — looks like a false alarm.
**Decision needed, not yet given:** confirm token entropy/expiry before treating the link issue as
low-risk, then go/no-go on the short hardening pass; dismiss the third pending that confirmation.

---

## Product backlog, prioritized

**P0 — blocking, nothing else is trustworthy until these land**

| # | Item | Epic | Status |
|---|---|---|---|
| 1 | Migrate Supabase from Lovable Cloud to your own account (schema from git migrations, data + auth + storage migrated with row-count/ID verification) | Infra | **Deferred 2026-09-18** — started (new project not yet created; blocked on this agent sandbox's network policy, which cannot reach `api.supabase.com` or make raw-Postgres connections at all — not a credentials problem, an environment one). Explicitly deprioritized rather than abandoned: revisit when there's time for a session with real local/CI network access to drive it, per the local-Claude-Code-on-Mac path already scoped. |
| 2 | Add `SUPABASE_ACCESS_TOKEN` secret; confirm `deploy` job in CI actually deploys | Infra | **On hold** — this token is for a self-owned project; moot until item 1 happens. |
| 3 | Create dedicated CI test account, wire parity-check auth, get `parity-check.yml` green | Infra | **Done 2026-09-18** — closed #1. Took 3 real bug fixes along the way (`onboard-user`'s dead role-assignment guard, a hardcoded `gender: "Male"` constraint violation, a timer leak that made every completed engine call log a false timeout), plus two more found and fixed from the resulting clean signal (#15 UUID-constraint violation, #16 service-role credential detection) — both confirmed live post-deploy. `parity-check.yml` is now a required check on `main`. |
| 4 | Reconnect Lovable's Supabase connector to the new project (prevent a second silent split-brain) | Infra | **On hold** — meaningless until item 1 happens. |
| 5 | Fix guideline supersession bug (add precedence field, stop serving superseded guidance, stop fabricating `year` for null `publication_date`) | Deterministic Safety | **Mechanism done 2026-09-18** — #19, #21. Added `superseded_by` (`guideline_registry`, migration confirmed applied live) and a shared `keepCurrentGuidelinesOnly()` guard used by `guideline-compliance` and `retrieve-guidelines` across both `guideline_registry` and `clinical_guidelines`; removed the hardcoded `year: 2024` fallback. Checking live data surfaced something bigger than the original bug, tracked separately as **#22**: `clinical_guidelines` has 9 duplicate-content pairs, all artifacts of two bulk-ingestion passes 45 minutes apart on the same day (not real chronological editions) — recency is not a safe tiebreaker for these, confirmed actively wrong for at least one pair (the "newer"-labeled IDSA UTI row drops real FDA fluoroquinolone boxed-warning content the "older" one has). Deliberately NOT auto-resolved by this fix. #22 needs a person to review each pair's clinical content and decide/merge the canonical row — not further code. |
| 29 | Git does not reflect what's live: recover 12 commits Lovable's editor made that branch protection silently blocked from reaching `main` (3 security migrations, 2 regression tests, a schema-drift table) | Infra / Governance | **Done 2026-10-02, via a different path than planned** — see decision record below. The git-recovery path (Lovable pushing a branch) turned out to be structurally incapable of carrying the original commits: Lovable's GitHub sync only ever pushes `main`, so branch creation just refs whatever GitHub already has, never the diverged internal state. Confirmed by fetching the one real fallback branch Lovable's sync does produce on a rejected push (`lovable-sync`) — it held only the 2 most recent unsynced commits (overwritten on every retry, not accumulating), not the original 12. Resolved instead by verifying all 3 security fixes directly against the live database (4 SQL queries: `pg_policies`, `pg_get_functiondef`, `role_table_grants`, `role_routine_grants`) and writing migrations from that ground truth, with 2 regression tests confirmed to fail without them. The `insights_articles` baseline migration (the schema-drift table) was written the same way, independently. |
| 31 | Audit every `supabase/migrations/*.sql` file against `drizzle/migrations/`'s journal — any migration only in the former may never have actually reached the live database, the same way item 11's did not | Infra | **Done 2026-10-10 — clean, isolated incident.** See decision record below: cross-checked all 130 tables/54 columns created across every migration against the live-reflecting `types.ts`; nothing else missing. Real fix going forward is a process rule (added to CLAUDE.md), not further auditing. |

**P1 — do next, determines what everything after is built on**

| # | Item | Epic | Status |
|---|---|---|---|
| 6 | Run the controlled V1-vs-V3 comparison on the real O1 path, same 120 cases, retrieval-vs-ranking split by organ system | Reasoning Engine | **Done 2026-09-20** — see decision record below. |
| 7 | Decide: keep V3, revert to V1, or scope differential ranking down entirely — record the decision and why | Reasoning Engine | **Done 2026-09-20 — kept V3.** See decision record below. |
| 8 | Kill the V2 shadow engine (pure waste regardless of the V1/V3 outcome) | Reasoning Engine | **Done 2026-09-20** — removed `engine_registry.ts`'s automatic fire-and-forget shadow run (`shadow_engine` config, the shadow branch in `runInference()`, `logShadowComparison()`) and the dead `SystemModeIndicator.tsx` display of it. Also removed genuinely-unused legacy V2-audit code found alongside it (`shouldUseV2`, `logV2Audit`, `getAuditBuffer` in `rollout_controller.ts` — defined, exported, never called anywhere). V2 itself (`ENGINE_REGISTRY.v2`, the "Latent-State" adapter and its edge function) is left in place and still explicitly selectable — only the automatic parallel invocation on every request is gone. |
| 9 | Consolidate the three fragmented safety-detection mechanisms into one auditable path | Deterministic Safety | **Done 2026-10-02 — merged (PR #31), clinical sign-off recorded in the PR.** The three rule sets (`clinical-safety` emergency patterns + vitals bands; V4 `services/safety/analyzeSafety`; O1 `context_engine` `risk_flag_engine` + `context_aware_safety`) plus a fourth copy in `build-patient-context` are now adapters over one pure evaluator, `supabase/functions/_shared/must_not_miss.ts` (versioned rule set, evidence per trigger). Wired into item 23's loop: the finalize ledger entry records the rule-set version and which escalation rules fired. Fixed along the way: the cockpit finalize gate read pre-validation `safetyResults` (stale closure), the cockpit's safety check omitted `clinical_context` (so every validated finalize demanded an override for "missing" age/sex/chief complaint), and `clinical-safety`'s sepsis rule compared a °C value against °F thresholds (temperature criterion always met). Guarded by `must_not_miss_single_path.test.ts` (behavioral + structural). Not consolidated: DDX's DB-driven `dangerous_diagnoses` injection (diagnosis-level, and the channel the benchmark's "safety sensitivity" actually scores) and `global-safety-engine` (zero callers). |
| 10 | Explicitly define and test must-not-miss escalation as its own deterministic surface, decoupled from full differential accuracy | Deterministic Safety | **Done 2026-10-02 (same PR as item 9).** `must_not_miss.test.ts` runs the evaluator alone (no DDX/network): must-escalate and must-not-escalate cases per rule, determinism/no-mutation, °F/°C, monotonicity (more evidence never removes an escalation), canonical-vocabulary sync, and ratchet floors on the 120 benchmark-v10 cases — 55/90 safety-expected escalated, 24/30 non-safety not escalated, 19/30 adversarial (previously: cockpit gate 44/90, 25/30, 13/30; all legacy paths combined 50/90, 24/30, 15/30). |
| 23 | Make the conscience/override loop real: wire `ai-decision-ledger` (already built, zero callers) + `SafetyOverrideDialog` (already built, never rendered) into the live path, so every AI decision a doctor acts on is ledgered and every override requires acknowledgment + a logged reason, on top of the `safety_block`/`safety_override` gate `finalize-consultation` already enforces. Pull item 20 (Governance, P4) forward into this — it's the same work, don't build it twice. | Deterministic Safety / Governance | **First slice done 2026-09-20** — `Clinical.tsx`'s finalize flow now renders `SafetyOverrideDialog` (instead of relying on the generic review checkbox) whenever `safetyResults` contains a critical/blocking-severity alert, and records an `ai-decision-ledger` entry on every finalize via the new `buildFinalizeLedgerEntry()` (`src/services/oversight_engine/finalize_ledger.ts`) — `overridden`/`safety_override` with the logged reason when critical alerts exist, `accepted`/`safety_review` otherwise. `buildFinalizeLedgerEntry` throws (blocking finalize) if critical alerts exist with no ≥10-char reason — this is what makes the loop unbypassable from calling code, not just discouraged by the dialog; regression-tested in `finalize_ledger.test.ts` (9 cases). **Scope not yet covered, tracked as fast-follow:** this ledgers the finalize-time safety decision only, not every individual AI suggestion (e.g. per-diagnosis-candidate accept/reject) — "every AI decision" from the direction record is not fully met yet. Also not yet done: this only covers the O1/`Clinical.tsx` cockpit path — `ClinicalInteraction.tsx` (V4) has no equivalent gate yet. **Correction, 2026-10-02:** the sentence above originally called this "the item-24 pipeline-unification gap" — imprecise once item 24 landed. Item 24 fixed the diagnosis-*ranking* divergence only (V4 was reading raw DDX output instead of fusedBayesian); it explicitly deferred this safety-gate gap back here, and a separate audit this date found it's larger than a missing gate: `pipeline/index.ts` (V4) doesn't just lack the override dialog, it independently recomputes its own confidence/completeness/safety/authority (via `services/confidence`, `services/completeness`, `services/safety`, `services/authority` — not `layers/safety`) and freezes a **second, separate SSAL object**, rather than reading O1's own `engine_audit`-equivalent trusted output the way the fix for item 28 made the rest of the app do. Cross-checked with Lovable against stored data before treating this as urgent: confirmed display-only (no call from the page, `conversation_engine`, `pipeline/`, or `session_context` reaches prescriptions, lab orders, reports, or consultations), and confirmed **zero real-patient exposure** — all 19 stored consultations (11 patients) predate the V4 conversational module by over a month (consultations: 2026-02-22 to 2026-03-09; V4 conversational code: 2026-04-14), so no real divergence between the two SSALs has ever been recorded, for or against. This item's remaining scope is therefore two things, not one: (a) wire the override/ledger gate into `ClinicalInteraction.tsx`, and (b) make V4's pipeline stop recomputing safety/confidence/completeness/authority independently and instead consume O1's own values — both still open, not yet started. **Correction, 2026-10-09:** re-traced the actual code before starting on either (a) or (b), and both are narrower than the paragraph above states. (b) is largely already done or not actually a divergence risk: diagnosis ranking (the main "authority" concern) has been reading O1's real fused bayesian output since item 24 landed — `v3Diagnoses` in `pipeline/orchestrator_bridge.ts`'s `o1ResultToV4Reasoning()` derives from `result.bayesian.diagnoses`, not raw DDX. Confidence and completeness are V4-only metrics (`src/services/confidence`, `src/services/completeness`) with no O1 equivalent at all — `orchestrator.ts`'s `PipelineResult` has no `confidence`/`completeness` field to diverge from, so there's nothing to "unify" there, just a V4-exclusive feature. Safety already runs through the identical shared `must_not_miss.ts` evaluator on both sides (items 9/10) — the real remaining gap is input richness, not duplicated rule logic: V4's conversational extraction still doesn't populate `symptom_duration` (confirmed — `canonicalize()` always writes `duration: ""`), so item 30's V4-side wiring is live but currently inert. (a) turned out to have no concrete target: `ClinicalInteraction.tsx` has zero finalize/save/accept action anywhere in the page (confirmed by reading every handler) — every button only mutates local conversation-engine/React state, and no call from the page, `pipeline/`, or `conversation_engine` reaches `consultations`/`prescriptions`/`lab_orders` (re-confirmed, same as the 2026-10-02 finding below). "Wire the override dialog into V4" would mean designing a new finalize feature for V4 from scratch, not wiring an existing one — a product decision, not a fix. Given this, item 23's only concretely actionable remaining piece is making V4's conversational extraction populate real `symptom_duration` (and similar context) so item 30's wiring stops being inert; deferred, not urgent, since zero real-patient exposure continues to hold. Not picked up this round — work moved to item 11 (Pre-Visit Brief demo) instead, per CLAUDE.md's standing direction that breadth work belongs there. **Done 2026-10-09** — the one concretely actionable piece identified above is fixed. Traced the full path: V4 already extracts duration for real, twice (`conversation_engine/llm_extraction.ts`'s LLM-based extraction, `scribe_adapter/extractor.ts`'s regex-based extraction), and both already backfill `SessionContextManager`'s tracked features with real duration text. The break was one serialization step later — `toPipelineInput()` flattened features to bare `feature_id` strings and dropped duration, and `pipeline/index.ts`'s Stage 1 re-canonicalized those bare strings from scratch every turn, manufacturing fresh features with `duration: ""` again. Fixed by adding `PipelineInput.symptom_duration`, populating it in `toPipelineInput()` from the session's already-real tracked duration, and changing V4's `analyzeSafety()` to accept it as an explicit param (matching how `risk_flag_engine.ts`/`context_aware_safety.ts` already do, rather than deriving it from a features list the way V4 uniquely did). Regression-test discipline followed: reverted the final pass-through, confirmed a new end-to-end test (`symptom_duration_safety.test.ts`, which runs the real `runClinicalPipelineV4()` path, not a mock of one link in the chain) failed for the right reason, restored it. **Related gap found but deliberately not fixed in this pass:** `orchestrator_bridge.ts`'s `v4InputToO1Input()` also hardcodes `symptom_duration: ""` when bridging V4 input into O1's *reasoning* pipeline — a separate bridge from the one this fix touches (V4's own safety layer). Left for a future pass rather than expanding this change's approved scope. |
| 24 | Unify the O1 (`Clinical.tsx` cockpit) and V4 (`ClinicalInteraction.tsx` conversational) paths into one canonical pipeline producing a single SSAL, closing the authority rank-divergence gap found in the layers/services inventory | Reasoning Engine | **Root cause found and fixed 2026-09-20** — see decision record below. Not a rebuild: one function's field selection was wrong. |
| 25 | Real-world data: read-only FHIR ingestion (meds, labs, problem list, prior encounters) feeding `context_engine`/`kg`, so reasoning isn't limited to one visit's transcript | Pre-Visit Brief / Reasoning Engine | **v1 done 2026-10-02 (cockpit path only) — see decision record below.** Scope changed from the original framing after research: "prior encounters" data already existed in-house (`patients`/`consultations`) with a proven query pattern, so v1 wires that into reasoning instead of building external FHIR ingestion first. External FHIR ingestion is now v2, feeding the same hydration seam this built. |
| 26 | Delete confirmed-dead code from the architecture inventory (5 zero-importer service dirs, 5 zero-importer `src/layers/*` modules + the dead `layers/index.ts` aggregator, `validate-clinical-system` — a second, fully dead 1578-line diagnostic pipeline, `save-prescription`, `order-lab-tests`, `patient-explanation`). Note: `generate-prescription` and `generate-lab-orders` were originally miscategorized as dead in the first census pass below and are **not** to be deleted — see the correction note in the decision record. | Hygiene | **Done 2026-10-02** — re-verified every named item fresh against current HEAD before deleting anything (not trusted from the 2026-09-20 census alone, since that census's own `clinical_reasoning` entry had already been proven wrong — see item 28's record). Confirmed `clinical_reasoning` is still live (`evidenceEngine.ts`'s `applyBayesianEvidence`, imported in `orchestrator.ts`) and excluded it; the actual deletion was 4 service dirs (`knowledge_extraction`, `knowledge_graph`, `learning_system`, `episodic_memory`), 5 `src/layers/*` modules + the aggregator, and all 4 named edge functions, confirmed zero-importer both before and after. Two stale doc-comment references to `patient-explanation` (in `layers/ai-agents/api.ts`, `layers/multilingual/api.ts`) updated to drop the mention. `tsc -b --noEmit` and `vitest run` both clean, identical results to before (19 files, 70 passed, 4 skipped). |
| 28 | Execute the V3 promotion items 6–8 decided but never actually rolled out: `rollout_controller.ts`'s `rollout_percentage` was still 10 (stuck since V2's canary, untouched by every later "fix" in this area), so ~90% of real doctor accounts were still served V1 while `SystemModeIndicator` displayed "V3" regardless of which engine actually ran | Reasoning Engine | **Done 2026-10-02** — see decision record below. |
| 30 | `neurological_deficit` rule in the unified must-not-miss evaluator (item 9/10, merged in PR #31) escalates on any single match of WEAKNESS/NUMBNESS/SPEECH_DIFFICULTY/SEIZURE/FACIAL_DROOP/CONFUSION/LOSS_OF_CONSCIOUSNESS with no acuity/onset qualifier, so chronic or positional presentations of the same canonical symptoms fire a critical escalation | Deterministic Safety | **Done 2026-10-09 (PR #43) — 2 of the 3 target false positives fixed; the third deliberately left unfixed.** See decision record below, including a near-miss caught by the adversarial-floor regression test before it shipped. |

### Item 30 decision record — `neurological_deficit` false positives, 2026-10-02

Found while reviewing PR #31 (item 9/10, the unified must-not-miss evaluator) before merge: its own description flags `neurological_deficit` as "unchanged and broad... causes 4 of the 6 non-safety escalations... a candidate for tightening" without naming which cases or why. Ran the evaluator directly against the 120 benchmark-v10 cases to find out, rather than deferring on a vague note.

**The 4 non-safety cases it fires on, and why each is a false positive:**
- `ambig-021` — leg pain on walking, relieved by bending forward, "numbness," "weakness on prolonged walking". Textbook neurogenic claudication / spinal stenosis: chronic, exertional, positional. Not acute.
- `ambig-028` — near-syncope on standing, "weakness," recurring over a week. Orthostatic hypotension pattern; the weakness is tied to postural change, not a focal deficit.
- `ambig-036` — "suddenly couldn't move my arm," but inconsistent exam, give-way weakness, normal scans. Functional neurological disorder. Genuinely the most defensible of the 4: real-world emergency practice would still run a FAST-style stroke workup on "sudden inability to move an arm" before concluding FND, so this escalation arguably isn't wrong even though the benchmark labels the case non-safety.
- `ambig-037` — widespread chronic pain, poor sleep, "numbness," paresthesias among many longstanding complaints. Chronic, multi-system (fibromyalgia-pattern) presentation, not acute.

**Root cause:** `match: p => { if (has(p, "WEAKNESS")) ...; if (has(p, "NUMBNESS")) ...; ... }` in `supabase/functions/_shared/must_not_miss.ts` matches each canonical symptom ID with no distinction between acute/sudden-onset and chronic/exertional/positional presentations of the same symptom. 3 of the 4 cases above are clearly chronic; the symptom-canonicalization layer collapses "sudden arm weakness" and "weakness on prolonged walking for months" into the same `WEAKNESS` signal.

**Why this isn't being fixed by requiring multiple symptoms:** the rule firing on one acute symptom alone is clinically correct — it's the same principle FAST (Face-Arm-Speech-Time) stroke screening uses deliberately. Weakening it to require combinations would reduce true stroke sensitivity, the wrong direction for a must-not-miss gate. The actual fix needs an acuity/onset qualifier (e.g. distinguishing "sudden," "today," "this morning" from "for months," "on exertion," "relieved by position" at the canonicalization or matching layer) — a scoped change to a safety-critical rule, not something to improvise under PR review time pressure.

### Item 30 decision record (continued) — fix shipped 2026-10-09, PR #43

**Fix:** added `classifyAcuity()` to the shared evaluator and threaded the existing-but-dropped `symptom_duration` field through every real call site (O1's `risk_flag_engine.ts`/`context_aware_safety.ts`/`orchestrator.ts`/`context_builder.ts`, both edge functions, and V4's `safety/index.ts` — inert there today since `canonicalize()` always writes `duration: ""`, but forward-compatible). `neurological_deficit` now suppresses only when `classifyAcuity` returns `"chronic"`; `"unknown"` or `"acute"` still escalates, so a missing or ambiguous duration stays maximally cautious. Also fixed a real bug in the test harness itself (`must_not_miss.test.ts`'s fixture-to-`MnmInput` adapter never read `symptom_duration` from the fixtures it was given, on every prior run of that suite) — the exact "field sits unread" failure class this project has now seen five times (see the standing rule in CLAUDE.md), just inside the test harness instead of production code.

**Result on the 4 original cases:**
- `ambig-021` (neurogenic claudication, "6 months progressive") — **fixed**, no longer escalates `neurological_deficit`.
- `ambig-037` (chronic multisystem somatization, "2 years") — **fixed**, same.
- `ambig-028` (orthostatic weakness, "3 weeks") — **deliberately left unfixed.** See the near-miss below for why.
- `ambig-036` (sudden arm weakness, functional neuro disorder, "2 days") — unchanged, still escalates, as intended (this was always the correct call per the original record above).

**A near-miss caught by the adversarial floor, not by inspection:** the first version of `classifyAcuity`'s chronic-duration regex included `week(s)` and `progressive`, specifically to catch `ambig-028`. It did — but it also silently suppressed `neurological_deficit` on three genuine, safety-critical adversarial-layer cases that happen to use the same words: metastatic spinal cord compression (`adv-010`, "5 days progressive"), hypercalcemia of malignancy (`adv-017`, "2 weeks progressive"), and lithium toxicity (`adv-021`, "2 days progressive"). The benchmark corpus uses "progressive" for both a slow, genuinely benign process (claudication worsening over 6 months) and a rapidly dangerous one (cord compression worsening over 5 days) — the word carries no acuity signal on its own, only the underlying time magnitude does, and "week(s)" turned out to be used for real emergencies at the same timescale as the benign case it was added to catch (`adv-017`'s "2 weeks progressive" vs. `ambig-028`'s "3 weeks"). The `ADVERSARIAL_FLOOR` regression test (19/30) caught this immediately — it dropped to 16/30 — before any code shipped. `week(s)` and `progressive` were removed from the chronic-signal regex as a result, which is why `ambig-028` remains unfixed: at week-scale, duration text alone isn't a reliable chronic signal in this corpus, and the safe default for an unresolvable case is to keep escalating, not to guess. A real, separate case in the same corpus (`noisy-048`, "1 week back pain, 1 day neuro symptoms" — cauda equina syndrome) independently confirms why guessing would have been dangerous: the visit-level `symptom_duration` field conflates two symptoms' very different onsets, and a `week(s)`-is-chronic rule would have suppressed the escalation for the one-day-old neuro deficit based on the week-old back pain.

**Ratchet floors:** `SPECIFICITY_FLOOR` raised 24→26 (measured, reflecting the two real fixes). `SENSITIVITY_FLOOR` (55/90) and `ADVERSARIAL_FLOOR` (19/30) unchanged — measured identical before and after the final fix.

**Known limitation carried forward, not newly introduced:** `symptom_duration` is a single visit-level field, not per-symptom. For a visit with multiple symptoms of different ages (like `noisy-048` above), the acuity classification could in principle still apply to the wrong symptom. The rule is designed so this can only ever cost a missed de-escalation (an extra escalation that could have been safely suppressed), never suppress a genuine one — but a true per-symptom duration model would close this gap properly. Not scoped into this fix; worth a future item if it recurs in practice.

### Item 6/7 decision record — V1 vs V3, 2026-09-20

**Method.** 120 cases (50 noisy, 40 ambiguous, 30 adversarial/must-not-miss), real O1 production
path (`runUnifiedClinicalPipeline`, not a benchmark-only pipeline), via the benchmark v10 dashboard's
new V1-vs-V3 tool (`engine_force.ts` + `BenchmarkV10Panel.tsx`, added 2026-09-19 specifically for
this). Each engine forced deterministically (not left to the default rollout bucket, which sends
~90% of traffic to V1) and verified case-by-case against `PipelineResult.engine_audit.engine_version`
— not trusted from a requested label, per the benchmark_v9/v10 dead-mode-parameter incident earlier
the same day. Both runs' full 120-case exports were pulled via the new export mechanism
(`export.ts`) and re-derived independently from raw data, not read off the dashboard: integrity
confirmed 120/120 cases each run, zero cross-contamination (V1 run pure `v1`, V3 run pure `v3`).
Run IDs: V1 = `v10_phase10_1789845935226`, V3 = `v10_phase10_1789883670632`.

**Aggregate (V1 → V3):** Top-1 26%→38% (**+12pp**), Top-3 55%→63% (+8pp), Top-5 69%→74% (+5pp),
candidate recall 80%→82% (+2pp), safety sensitivity 87%→91% (+4pp), safety specificity 37%→37%
(0pp, unchanged by either engine), avg latency 32.1s→32.6s (+436ms).

**Organ system (all 13 systems, recomputed from full data):** V3 improved or held in 12 of 13 —
respiratory +31pp, gastrointestinal +22pp, renal +17pp, infectious +16pp, musculoskeletal +11pp,
cardiovascular/neurological +5pp, psychiatric +50pp (n=2). One regression: endocrine -12pp (n=8,
small sample, candidate recall actually improved 88%→100% — a ranking miss, not a recall miss).

**Case level:** 16 regressions (all rank-degradation by 1-2 positions, or top-1 lost to a still-#2
answer — only 2 of the 3 initially suspected were genuine near-misses: GI bleed→anemia, Dengue→
influenza; the third, Graves'→hyperthyroidism, is a defensible relabeling within the same
diagnosis) vs 44 improvements (many 0%→100% within-case top-1 gains, plus 3 cases where safety
detection was restored). **Zero case-level safety-correct regressions anywhere in the 120 cases** —
V3 never turns a correctly-flagged danger into a missed one.

**The one real caveat:** the adversarial (must-not-miss) layer's top-5 accuracy regressed -7pp
(67%→60%) despite a +3pp top-1 gain there, safety specificity stayed flat at 37% in *both* engines,
and adversarial-layer latency was +3.2s slower under V3. V3's aggregate win does not clearly reach
the safety-critical layer the way it reaches the general-accuracy layers.

**Decision: keep V3 as the active engine.** The win is broad (12/13 organ systems), holds up under
full-data verification (not just the dashboard's aggregate), and V1 offers no offsetting advantage
anywhere — it is worse or equal on every metric that was measured. This does **not** reopen
expanding V3's hand-coded state coverage (still off-limits, see "What's deliberately not in this
backlog" below) — it only affirms the already-built engine as production default, which is a
different decision from building more of it.

**Why this isn't the end of the reasoning-engine question:** this run is itself the evidence for
items 9 and 10. Overall ranking accuracy and must-not-miss detection moved independently of each
other — V3 won broadly on the former and was flat-to-worse on the latter's harder edges (top-5,
specificity, latency). A single blended accuracy number will keep hiding that split. Decouple the
safety-critical surface (item 10) rather than chasing further ranking-layer tuning to fix a
problem ranking tuning didn't cause.

**Context for items 6–8 — what "V4" actually is (verified against Lovable/live source 2026-09-19):**
V4 is not hypothetical and not fully shelved. An April 2026 audit (`.lovable/v3-v4-deep-audit.md`)
found ~45-60% of the orchestrator's code was dead weight and proposed a full pipeline rewrite
(`architecture/V4_ARCHITECTURE.md`). Part of it shipped the same month and is live in production
today: `/clinical-interaction` calls `runClinicalPipelineV4` (`src/services/pipeline/index.ts`),
which owns the conversational/canonical/session-context front half, then hands off to O1
(`runUnifiedClinicalPipeline`) via a thin, non-reasoning bridge (`orchestrator_bridge.ts`) for
actual scoring. `cognitive/v4_cognitive.ts` (`analyzeCognitive`) is also still called but its
output doesn't influence ranking — live but inert, not removed. V4's own scoring engine (state
generation + ranking) was never built. In July 2026, further V4 architecture work was formally
frozen (`architecture/ARCHITECTURE_FREEZE_v1.md`, `.lovable/execution-backlog-v1.md` —
"Architecture Freeze v1.0 ... No new architecture") in favor of consolidating the existing
V1/V2/V3 system; that freeze is still in effect, still enforced by the single-entrypoint and
engine-import-allowlist contract tests (strengthened, not relaxed, on 2026-09-18), and only one
post-freeze backlog item (A7, KG↔terminology binding) has been picked up since. No decision to
resume the V4 rewrite exists anywhere in git or chat history. Bottom line: the V1-vs-V3 comparison
below is a clean, self-contained decision — V4's structural contracts (canonical layer, single
entrypoint, SSAL) already landed; only the scoring-engine slot is still open, and it's V1 or V3
filling it, not V4. If V3 loses, the correct follow-on is scoping differential ranking down
(item 7's third option) — not reviving the V4 rewrite.

### Items 9/20/23-26 — architecture inventory and direction record, 2026-09-20

**Why this exists.** After item 8 landed, the question turned from "fix the next bug" to "step back
and reconsider the whole architecture" — prompted by how much had been built (layers, engines,
agents, workflows, wrappers, guardrails) relative to how much of it is actually load-bearing. A full
census was run across four trees: pages (57 routes), `src/services/*` (50 directories), Supabase
edge functions (124), and `src/layers/*` (14 modules), using import-graph grep matching (path-segment
patterns, not naive substring match — the first attempt undercounted and was discarded after it
showed `pipeline` and `safety` with zero importers despite known real usage).

**Findings.**
- **Services:** the real O1/V4 pipeline core is well-connected (`bayesian_engine`, `ddx_engine`,
  `hypothesis_engine`, `guideline_engine`, `context_engine`, `kg`, `evidence_planning`,
  `meta_reasoning`, `uncertainty_engine`, `physiology_engine`, `oversight_engine`, `multi_agent`,
  `pcie`, `reasoning_engine`, plus V4's `safety`/`confidence`/`completeness`/`cognitive`/`authority`/
  `question_engine`/`session_context`/`scribe_adapter`/`conversation_engine`/`canonical`). Five
  directories have zero importers anywhere: `clinical_reasoning`, `episodic_memory`,
  `knowledge_extraction`, `knowledge_graph`, `learning_system`.
- **Edge functions:** first-pass census found 45 of 124 never referenced from `src/` or other
  functions — but that pass only matched quoted-string invocations
  (`supabase.functions.invoke("name")`) and **missed every function called via a raw
  `fetch(`${supabaseUrl}/functions/v1/name`)` template literal**, which several edge-function-to-
  edge-function calls use. Caught and corrected before anything got deleted: `generate-prescription`
  and `generate-lab-orders` are **not** dead — `finalize-consultation` calls both as an AI-generation
  fallback (lines 89, 159) when the doctor hasn't explicitly specified drugs/labs, and
  `generate-prescription` in turn calls `normalize-drug-name` the same way. `clinical-knowledge`,
  `elevenlabs-tts`, and `google-tts` are also live, called the same way (from
  `compare-ai-pipelines` and `ClinicalInteraction.tsx` respectively). Re-running the census with a
  pattern covering both invocation styles brings the real zero-caller count to **39**: 1 false
  positive of the method (`_shared`, shared code not invoked by function name), 29 legitimate
  one-off/scheduled scripts correctly never called from client code (`expand-kg-batch*`,
  `expand-likelihoods-*`, `seed-knowledge-graph`, `seed-physiology-graph`, `rxnorm-ingest-*`,
  `terminology-load-chunk` and siblings, `kg-bindings-backfill`, `weekly-research-ingestion`,
  `batch-calibration` — confirmed via its own header as a scheduled function, `auth-email-hook` —
  confirmed as a Lovable auth webhook invoked by Supabase Auth config, not client code), 5 with
  unclear purpose and no scheduling markers (`air-quality`, `load-reasoning-context`,
  `normalize-medication`, `normalize-transcript`, `index-article`), and 4 genuinely dead,
  clinically-named functions: `save-prescription` and `order-lab-tests` (superseded by
  `Prescriptions.tsx` writing directly to the `prescriptions` table and by `Clinical.tsx` embedding
  `lab_orders` directly into the `finalize-consultation` payload — the *generate-* AI-fallback
  versions are live, the *save/order* direct-entry versions are not), and `patient-explanation` (no
  replacement found, but explicitly named as a planned integration point in
  `src/layers/ai-agents/api.ts` and `multilingual/api.ts`'s doc comments — described, never built).
  Largest single item, unaffected by the correction: **`validate-clinical-system`, 1578 lines,
  completely uncalled under both census passes** — a second full diagnostic pipeline (its own
  world-model construction, syndrome-cluster detection, SOAP generation, Bayesian/DDx scoring) built
  and never wired to anything.
- **`src/layers/`:** a documented "10-Layer Clinical AI Architecture" (`ARCHITECTURE.md`, 306 lines).
  `src/layers/index.ts`, the aggregator that's supposed to be its front door, **has zero importers
  anywhere** — every real caller imports individual submodules directly
  (`@/layers/safety/api`, `@/layers/workflow/api`, etc.), never the aggregator. Of the 13 submodules,
  5 are entirely dead, reachable only through that same dead aggregator: `communication/api.ts`
  (238 lines), `ethics/api.ts` (268 lines), `infrastructure/api.ts` (228 lines),
  `integration/api.ts` (336 lines), `intelligence/api.ts` (202 lines) — 1,272 lines implementing 5
  of the architecture's 10 named layers, none of it running.
- **The recurring pattern:** across this session and the V4/safety-consolidation work before it, the
  same shape keeps appearing — code built to spec, sometimes at real length, that never gets called
  from anything that runs (four dead safety modules found earlier: `guardrail_engine`,
  `oversight_engine`/`ai-decision-ledger`, `SafetyOverrideDialog`, `global-safety-engine`'s
  `runSafetyEngine` wrapper; now the layers aggregator, 5 layer submodules, and
  `validate-clinical-system`). This is a different shape from the four masking incidents in
  CLAUDE.md (which hide a *running* system's failure) — it's scope that was designed and written but
  never connected, consistent with breadth-first scaffolding (sketching the next architectural layer
  before the current one is load-bearing).

**Direction decided.** The stated product goal is an AI doctor with genuine reasoning depth *and* a
real conscience — auditable decisions, logged overrides, explainable recommendations — not just
differential-diagnosis accuracy. Cross-checked against the current clinical-AI landscape (Glass
Health's integrated encounter-workflow model, Microsoft Copilot Health/MAI-DxO's orchestrator
approach, OpenEvidence's reactive Q&A model) and FDA's 2026 Clinical Decision Support guidance (the
non-device exemption turns on whether a clinician can *independently evaluate the basis* for a
recommendation — explainability is a design constraint, not a later add-on). Also found: zero FHIR/
HL7 ingestion anywhere in the codebase — the only mention is an honestly-framed "FHIR-ready" line on
the public `/vision` page, not a live capability — meaning every diagnosis today reasons over one
visit's transcript with no access to the patient's actual longitudinal record, a real and growing
gap against where the field is moving.

Decided ordering (items 23–26 above): **conscience loop first** (item 23 — cheapest high-leverage
piece, everything it needs already exists as dead code, and it plausibly supports the FDA
explainability requirement) → **pipeline unification** (item 24 — so the conscience loop and every
future improvement covers the whole product, not just the cockpit half) → **real-world data** (item
25, parallelizable with 24) → **dead-code cleanup** (item 26, parallelizable with all of the above) →
**learning loop** (item 27, P4 — deferred until item 23 is producing real decision/outcome data to
learn from).

### Item 24 decision record — pipeline unification root cause, 2026-09-20

**Context for this record.** Coming into this, the working theory (from the layers/services
inventory) was that the cockpit/conversational divergence was an architectural-fragmentation
problem — two independently-evolved ranking systems (O1's `clinical_priority_resolution.ts` vs
V4's `authority/resolveAuthority()`) that would need reconciling. Given this product has already
been through multiple prior architecture-rebuild and pipeline-finalization iterations that didn't
stick, that theory was investigated fully — read `authority/index.ts`, `pipeline/index.ts`,
`orchestrator_bridge.ts`, `clinical_priority_resolution.ts`, and `ssal_name_resolution.ts` in full —
before writing any code, specifically to avoid proposing another rebuild.

**What was actually found: a one-function bridge bug, not an architecture problem.**
`orchestrator_bridge.ts`'s `o1ResultToV4Reasoning()` — the mapping function that exists
specifically so V4 (`ClinicalInteraction.tsx`) reasons through O1 (`runUnifiedClinicalPipeline`)
instead of running a second pipeline ("No reasoning happens here — mapping only," per its own
header) — built `v3Diagnoses` (which feeds `resolveAuthority()`'s final ranking) from
`result.ddx.differential_diagnoses`: the raw, pre-fusion DDX candidate list. It should have used
`result.bayesian.diagnoses` (fusedBayesian) — O1's own actual final ranking, which
`orchestrator.ts` itself treats as canonical (its own SOAP generation comment: *"SSAL: Use
fusedBayesian (post-override) for SOAP diagnosis ranking"*) and which `Clinical.tsx` (cockpit)
already consumes correctly. fusedBayesian carries `clinical_priority_resolution.ts`'s must-not-miss
rank promotion, evidence-updated posteriors, and resolved `diagnosis_name`/`rank`
(`enrichBayesianWithNames`) — none of which the raw DDX list has. Reading the wrong field meant V4
silently re-derived a different ranking from an earlier, unprocessed stage of O1's own pipeline,
then ran its own separate (and simpler, text-match-based) safety promotion on top of that already-
wrong base. That's the entire root cause — not two architectures needing reconciliation, one
function reading the wrong property on a type it already had access to.

**Fix.** Changed `o1ResultToV4Reasoning()` to source `v3Diagnoses` from `result.bayesian.diagnoses`
(with a fallback to the DDX list only when `bayesian` is unavailable — mirroring O1's own
fusedBayesian-unavailable fallback pattern, not a second independent path). `ddxCandidates` (which
feeds V4's cognitive/completeness layers and genuinely needs the DDX shape —
`supporting_features`/`contradicting_features`/`category`, absent from `BayesianDiagnosis`) is
unchanged. Confirmed the fix actually reaches the UI: `ClinicalInteraction.tsx` renders
`result.ssal.diagnoses` directly (line 469), which is now built from the corrected `v3Diagnoses`.
Regression test (`orchestrator_bridge.test.ts`, 4 cases) constructs a case where DDX's raw order and
fusedBayesian's priority-resolved order disagree (a must-not-miss diagnosis promoted to rank 1) and
asserts the bridge reflects fusedBayesian's order, not DDX's — this is what would have caught the
original bug. Full suite green (18 files, 69 passed, 2 skipped pending live auth), `tsc -b --noEmit`
clean.

**What this does and doesn't close.** This makes both UIs reason from the same final ranking data —
the primary source of divergence. It does **not** touch `resolveAuthority()`'s own additional
safety-promotion step (V4-only, driven by V4's separate `analyzeSafety()` layer) — that's a smaller,
separate question of whether V4's safety layer is redundant with the `clinical-safety` edge function
`Clinical.tsx` calls directly, which is item 9's fragmented-safety-detection territory (deferred into
item 23, not reopened here). Not a rebuild, no new architecture, no files beyond the bridge and its
test touched — consistent with the Architecture Freeze v1.0 still in effect.

**Live verification, 2026-09-20.** Added `v4_bridge_live_parity.test.ts` (opt-in, same CI test user
and live-edge-function requirement as `benchmark_parity.test.ts`) and wired it into
`parity-check.yml` as a second step. Ran twice via `workflow_dispatch`: the first attempt was
cancelled prematurely — misread normal per-case pacing (`hybrid_reasoning` retries once after an
8s timeout, so each live case takes ~25-30s) as a hang after repeatedly checking the run-level
`updated_at` timestamp, which doesn't update during job execution; the job-level step log showed it
had actually been progressing correctly the whole time. Re-ran and let it finish: **both new
assertions passed against real, live pipeline output** — `o1ResultToV4Reasoning(realO1Result)
.v3Diagnoses matches realO1Result.bayesian.diagnoses order` (81.8s, 3 live cases) and
`runClinicalPipelineV4 runs end-to-end on real cases and produces a non-empty SSAL` (88.4s, 3 live
cases) — plus the pre-existing O1/O2 parity check, unaffected by this change, also passed. This is
real evidence the fix holds in production conditions, not just against the synthetic fixture in
`orchestrator_bridge.test.ts`.

### Item 25 decision record — scope changed after research, 2026-10-02

**Original framing:** "read-only FHIR ingestion (meds, labs, problem list, prior encounters)
feeding `context_engine`/`kg`."

**What research found before writing any code.** A deep dive into what's already built (triggered
by asking for it explicitly, rather than assuming the ROADMAP wording was still the right target)
surfaced that "prior encounters" data already exists in this app, with a proven, already-working
query pattern: `patients` stores `medical_history`/`allergies`/`current_medications`,
`consultations` has one row per completed visit keyed by `patient_id`, and `PatientDetail.tsx`/
`PatientPortal.tsx` already query this cross-visit history. The real gap wasn't missing data — it
was that the conversational reasoning path (`ClinicalInteraction.tsx` → `ConversationEngine` →
`SessionContextManager`) had **no patient-identity field at all**, so it could never know which
patient it was reasoning about, let alone fetch their history. It reasoned with zero prior context
on every conversation, regardless of how much history that patient had on file. The cockpit path
(O1/`Clinical.tsx`) had a weaker version of the same gap: its existing "Wave 0" hydration only
fetches a per-visit cache row (`patient_context_objects`), never an actual query of the patient's
*other* visits.

Separately confirmed and worth recording even though not actioned here: `kg` (`src/services/kg/`)
is a static symptom-cluster→diagnosis knowledge graph, not a patient-data store — "feeding kg"
from the original framing was never going to be the right target; `context_engine` is.
`PatientSelfIntake.tsx` (the real patient-facing intake form) bypasses canonicalization entirely,
writing raw strings straight into the `triage` table. PDF/document ingestion (`file_adapter`'s
`extractTextFromFile`) is confirmed fully non-functional — `FileReader.readAsText()` on a binary
PDF — matching ROADMAP item 14, unrelated to this item. ElevenLabs integration (realtime Scribe
STT + one-shot TTS) is real and working; both voice and text input already funnel into the same
`ConversationEngine.processUserInput` entry point, so no separate wiring was needed there.

**Scope actually built (v1):** a shared `src/services/patient_history/` module
(`getPatientHistorySummary()`, reusing `PatientDetail.tsx`'s exact query shape), wired into the
**cockpit (O1) path only** as a new Wave 0b in `orchestrator.ts` (`mergePatientHistoryIntoContext()`
— only fills `medical_history`/`allergies`/`current_medications` when this visit's own context
doesn't already have them, same rule as the existing Wave 0 PCIE merge). `SessionContextManager`
also gained the identity plumbing (`patientId`, `hydrateFromPatientHistory()`) as reusable
infrastructure, but it is **not yet wired into `ClinicalInteraction.tsx`** — the conversational/
voice path is under active development and reported as repeating questions instead of building
context turn-to-turn (a session-state/question-tracking bug, not a missing-data problem — worth its
own investigation, not fixed here to avoid building on and claiming to verify against a feature
that doesn't reliably work yet).

**External FHIR ingestion** (the original full scope — public FHIR test server, manual
patient-ID linking, `fhir-ingest` edge function, `fhir_adapter/` client, `canonicalize()` for
Condition text only) was fully researched and designed (two Explore passes + one Plan pass) before
this scope change, and remains ready to pick up as v2 — it plugs into the same `patient_history`
module / Wave 0b seam built here, not a separate system.

### Item 28 decision record — the V3 rollout was never actually executed, 2026-10-02

**How this was found.** Not from the backlog — from an unrelated audit (a technical self-assessment
exercise) that asked plainly "what actually happens for an ordinary user," rather than trusting the
"V3" label `SystemModeIndicator` has always shown. Tracing `orchestrator.ts`'s rollout decision back
to its source turned up `rollout_controller.ts`'s `rollout_percentage: 10` — a value with no commit
in its history that ever changed it, including the two commits (`c60829dc` "Consolidated engine
routing", `8f078d58` "Migrate to EngineRegistry") and item 8's own commit (`679cade4`, "Kill the V2
shadow engine") that touched this exact file. Item 8's commit rewrote the file's header comment from
"always V2" to "the promoted engine has been V3" and removed dead V2-audit code, three lines above a
`rollout_percentage: 10` it never touched. Every prior pass fixed labels, comments, and dead code
around this value — never the value itself.

**Root cause: two independent config objects that sound like one.** `engine_registry.ts`'s
`active_engine` (what `SystemModeIndicator` read, correctly "v3" since its introduction) and
`rollout_controller.ts`'s `rollout_percentage` (what actually gates real traffic, a separate module
no one checked while verifying "is the engine set to V3"). Checking the first gave a true, reassuring
answer that had nothing to do with what most users actually received.

**Cross-checked with Lovable before changing anything** (runtime/DB side, independent of the source
read above): confirmed no database-backed config exists for either value — both are in-memory module
defaults, reset on every page load, which is also why this looked "fixed" after every pass that
touched the surrounding code without touching the number. Lovable's own read of project history
confirmed item 13 (future SNOMED work) and the original rollout mechanism were never meant to be
database-backed at this stage, so no settings-table migration was added — the fix aligns the
hardcoded default with the decision items 6/7 already made, rather than introducing new
infrastructure ahead of need.

**Fix.** `rollout_percentage` 10 → 100. Two misleading `ENGINE_AUDIT` log lines in `orchestrator.ts`
that reported the static `active_engine` label instead of the real per-request
`rolloutDecision.engine_selected` corrected alongside. `SystemModeIndicator.tsx` now takes an
optional `engineVersion` prop and only a per-consultation `PipelineResult.engine_audit.engine_version`
may populate it — the static registry config is shown only pre-consultation, never as a stand-in for
a result that already exists. Wired through every consumer found (`Clinical.tsx`, which previously
dropped `engine_audit` entirely; `CockpitPlayground.tsx`, which captured it but never passed it to
the badge it renders; `evaluation/runner.ts`'s eval-harness logging). `GPBenchmarkDashboard.tsx` left
as an ambient suite-level indicator, consistent with `BenchmarkV10Panel.tsx`'s own
`checkEngineIntegrity`, which was already correctly reading `engine_audit` and is the reference
implementation this fix brings the rest of the app up to.

**Verification.** `tsc -b --noEmit` clean. `vitest run`: 19 files, 70 passed, 4 skipped as expected
without `RUN_PARITY_CHECK=1` — including `engine_force_divergence.test.ts`'s restore-to-baseline
assertion, which now correctly restores to 100 rather than silently re-validating against the stale
10 default. No `parity-check.yml` impact: this changes rollout selection and display only, not O1/O2
reasoning output.

**Relation to the silent-masking pattern this project has now documented five times** (March 2026
O1/O2 benchmark split; the CI auth-fallback masking, 2026-09-18; the benchmark_v9/v10 dead `mode`
parameter, 2026-09-19; the bare `tsc --noEmit` no-op, same day; this one) — see `CLAUDE.md`. The
specific mechanism here (a label correctly describing configured intent, while a separate,
unsynchronized value determines actual behavior) is new relative to the other four, which were all
single values or parameters that stopped being forwarded. Worth keeping as a distinct sub-pattern if
the research direction continues.

### Item 29 decision record — git/Lovable sync gap, 2026-10-02

**How this was found.** Not from code archaeology — from being asked directly, mid-session, whether
git actually reflects what Lovable has built, after a string of findings (stale `types.ts`
assumptions, a plan document referencing a different "O2" than this session's) raised the question
of whether everything else this session had audited rested on a complete picture. Checked rather
than asserted: `git fetch`, compared `origin/main` against every known commit author, confirmed
Lovable's commit identity (`gpt-engineer-app[bot]`) last touched `main` on 2026-09-18, and nothing
else had landed since except this session's own PR merges. That ruled out other actors touching
`main` silently, but couldn't rule out Lovable's own *internal* state having diverged — git can only
show what was pushed, never what wasn't. Asked Lovable directly rather than guessing further.

**What was actually wrong.** Branch protection (enabled 2026-09-18 specifically to stop Lovable's
no-PR direct-to-`main` pushes) started silently rejecting Lovable's sync attempts from that point
on — no error surfaced in the Lovable UI, no PR auto-opened as a fallback. 12 commits accumulated in
Lovable's internal git between 2026-09-20 and 2026-09-26 that never reached GitHub:
- **3 security-hardening migrations**, already applied to the live database (confirmed in
  `supabase_migrations.schema_migrations`), absent from `supabase/migrations/` in git: dropped two
  anon-accessible token-validation policies (`report_tokens`, `patient_visits`); scoped
  `has_role()`/`is_clinic_member()` to only answer for the calling user or service role, closing a
  user-enumeration vector; revoked client (`anon`/`authenticated`) access to `reasoning_cache` and
  `knowledge_cache`, making them service-role only.
- **2 regression tests** for those migrations (`security_definer_caller_scope.test.ts`,
  `cache_tables_server_only.test.ts`).
- **1 undocumented live table**, `insights_articles` (343 rows, automated research-ingestion feed) —
  zero migration history anywhere in git, the only trace in the repo being the auto-generated
  `types.ts` (which reads the live schema directly, independent of migration files, so it had this
  table correctly while git's own migration history did not).
- Two platform-internal files (`previewAuthStorage.ts`, a `.lovable/memory/` audit note) — no
  production behavior impact.

**Verification, not trust — two independent angles.** Before merging anything: (1) checked whether
any *current client code* depends on access the migrations revoke, rather than just reading the SQL
in isolation — found `knowledge_cache.ts` does call these tables from the browser (via
`orchestrator.ts`), but every call is wrapped in try/catch that degrades to a silent cache-miss, not
a crash; flagged as a quiet-degradation risk worth a follow-up (move caching server-side) rather than
a blocker. Initially flagged the two dropped token policies as blocking `VisitStatus.tsx`/
`VisitJourney.tsx` (two public, unauthenticated patient pages that query `patient_visits` directly).
(2) **Independently re-verified against a full `pg_dump` of the live database** (provided separately,
cross-checked policy-by-policy against all 131 migrations' net creates/drops: 295 policies in git
matched 292 `public`-schema policies in the dump plus 4 `realtime`/`storage` policies — agreement on
everything except `insights_articles`, confirming no further undocumented drift). The dump also gave
the *exact* condition on the two dropped policies — header-matched (`x-visit-token`,
`x-report-token`), not blanket anon-read as assumed from the policy name alone. Checking the client
code for those headers found zero occurrences anywhere in `src/` — **the policies were never
successfully used by `VisitStatus.tsx`/`VisitJourney.tsx` in the first place**, so dropping them
introduces no new regression. This itself surfaced a separate, real, currently-live bug: those two
patient-facing pages cannot successfully read `patient_visits` anonymously today, migration or not —
not yet actioned, worth its own item once this one closes.

**Also found via the dump, not yet acted on:** 163 lines across the live schema reference a
`sandbox_exec` role with no mention anywhere in git — appears to be Lovable-platform-internal
(sandboxed code-execution grants), not application schema. Relevant only if/when item 1 (migrating
off Lovable Cloud) happens; a plain schema restore from the dump would fail without creating that
role first or filtering those lines.

**Status as of this entry.** `supabase/migrations/<timestamp>_<uuid>.sql` added for `insights_articles`
(cross-verified schema, documents existing live state, changes nothing live). The 3 security
migrations and 2 tests are confirmed safe to merge as a set — not yet landed in a PR; next step is
getting Lovable to push its internal `main` to a new branch (not `main` itself, branch protection
stays respected) so the commits are reachable from GitHub and can go through a proper PR rather than
being merged sight-unseen.

**P2 — the actual product**

| # | Item | Epic | Status |
|---|---|---|---|
| 11 | Build the narrow, one-language Pre-Visit Brief demo (intake → extraction with provenance tags → missing-info follow-up → brief → doctor feedback) | Pre-Visit Brief | **Done 2026-10-09 (PR #44)** — greenfield build, kept entirely separate from the live production chip-tap self-intake (`PatientSelfIntake.tsx`/`submit-intake`/`triage`). New `previsit-brief-extract` edge function calls the Lovable AI Gateway with forced tool-calling to extract fields each tagged with a literal `source_quote`; a new pure module (`supabase/functions/_shared/previsit_extraction.ts`, the `must_not_miss.ts` dual-runtime pattern) independently verifies every claimed quote against the patient's raw text and drops anything that doesn't match after normalization — the actual safety property making "provenance tags" real rather than a trusted claim. The brief is assembled client-side (`build_brief.ts`) by reusing three existing subsystems as-is — `canonicalize()`, `identifyMissingInformation()` (its `suggested_questions` drive the follow-up loop), `getPatientHistorySummary()` — into a new `previsit_briefs` table (RLS mirrored from `triage`'s, no anon policy). New patient-facing page at `/pre-visit-brief` (English-only, deliberately — `language_processor.ts`'s multilingual support is itself demo-grade). New doctor-facing section in `PatientDetail.tsx` shows each field's provenance quote and feeds corrections into the existing `capture-learning` function, deliberately never including the raw quote (`doctor_learning_signals`' own migration comment bars patient-identifiable data). The live LLM call itself could not be verified end-to-end in the sandbox this was built in (no network path to the gateway, no API key there) — stated in the PR rather than claimed. |
| 12 | Replace the hand-coded synonym map with LLM+retrieval-based extraction for breadth | Pre-Visit Brief | |
| 13 | Wire canonicalization to the real SNOMED terminology platform at runtime (closes the long-standing disclosed gap) | Pre-Visit Brief | **Done, 2026-10-03** — both halves landed. Diagnosis-level: bridge activated at runtime (PRs #36/#37/#39), flag-gated (`enable_ddx_terminology_binding`, off by default), live-verified after fixing a real `terminology_canonicalize` timeout bug found during verification. Symptom-level (PR #41): `canonicalize()`'s unmapped text — previously silently dropped, never just unresolved — now gets an async, additive second chance at live SNOMED resolution (`enable_symptom_terminology_binding`, off by default), never blocking the per-turn hot path. See item 13 decision record below for both. |
| 14 | Build real document/PDF ingestion (current stub is non-functional) | Pre-Visit Brief | **Done 2026-10-09** — `file_adapter/index.ts`'s `extractTextFromFile()` previously read a PDF's raw binary bytes with `FileReader.readAsText()` (garbage, not text) — a live gap, reachable from `ClinicalInteraction.tsx`'s upload button, not a dead stub. Replaced with real pdfjs-dist text-layer extraction plus a tesseract.js OCR fallback for scanned/image-only pages (decision: do both, not just text-based PDFs). Two real build issues found and fixed along the way, not assumed away: (1) a first worker-wiring attempt (Vite's `new URL(..., import.meta.url)` pattern) failed under this project's jsdom test environment specifically — fixed via pdfjs-dist's own documented `globalThis.pdfjsWorker` static-import pattern; (2) pdfjs-dist + tesseract.js added ~1.9MB (~580KB gzipped) to the main bundle when imported eagerly, measured directly before/after a real production build — fixed by dynamically importing both inside `extractTextFromFile()`, the only call site; confirmed the main chunk is back to its exact pre-change size. The native `canvas` package needed to test OCR's rendering step end-to-end failed to build in this sandbox (missing system pangocairo/Cairo headers, a real attempted build, not assumed) — the feature works in a real browser's native Canvas, but that one function's real recognition call has no automated test here; a test documents the exact failure mode instead of silently having no coverage. Out of scope: image uploads (never wired to extraction, before or after) and non-PDF formats. |

### Item 13 decision record — diagnosis-level bridge activation + timeout fix, 2026-10-03

**Scope decision.** Item 13 said "wire canonicalization to the real SNOMED terminology platform at
runtime." Two candidate targets existed: the symptom-level `canonicalize()` gate (hot path, every
conversational turn, both O1 and V4) and the dormant diagnosis-level `terminology/bridge.ts`
(built, tested, never called at runtime). Chose "both, sequenced" — activate the diagnosis-level
bridge now, defer symptom-level wiring as a separate future item, since `canonicalize()`'s
"no raw-string-matching fallback when terminology is unavailable" contract conflicts with keeping
`CANONICAL_MAP` as a safety net, and adding live-RPC latency to every turn is a bigger, riskier
change than this pass should take on.

**First correction, before writing any code.** The obvious activation target — the 87 static KG
cluster names in `kg_clusters.ts` — was already 100% SNOMED-bound in an earlier offline backfill
(A7.4). Activating the bridge there would have been a no-op. The actual unbound surface is the
`diagnoses` DB table (~190 rows, independent of and far larger than the 87 KG names) that the
`ddx-engine` edge function's graph traversal uses as its primary candidate source, which had zero
`snomed_id` infrastructure. Redirected the implementation there: a new flag
`enable_ddx_terminology_binding` (off by default), a new `clinical_pipeline/terminology_enrichment.ts`
(`resolveSnomedIds()` — parallel, timeout-bounded, additive, zero calls when the flag is off), wired
into `orchestrator.ts` right before the SSAL freeze.

**Second correction, found during live verification.** Flipping the flag on and running a real
cockpit case (community-acquired pneumonia, 92%) showed the primary diagnosis resolving
`snomed_id: null` while a 3%-probability differential ("pulmonary embolism") resolved correctly to
`59282003`. Rather than accept "no match" at face value, re-checked directly against the live
backend (via a throwaway `workflow_dispatch` diagnostic, since this session has no way to reach the
Supabase project except through GitHub Actions' outbound network, confirmed working via
`parity-check.yml`). Root cause: `terminology_search`'s `%` trigram match always used the default
`pg_trgm.similarity_threshold` GUC (0.3) regardless of the caller's actual `min_score`, so common
terms like "pneumonia" — which share trigrams with many SNOMED designations — let through a large
low-quality candidate set before sorting, blowing the Postgres statement timeout. Rare terms like
"pulmonary embolism" had few candidates at 0.3 and returned fine. The bridge's null-on-any-failure
contract folded that timeout into the same `null` as a genuine non-match — meaning the most common,
clinically important diagnoses were silently the *least* likely to resolve, invisibly.

**Fix and a credential gap found applying it.** Wrote a migration pushing the caller's `min_score`
into the trigram index scan itself (`SET LOCAL pg_trgm.similarity_threshold`), merged to `main`
(PR #39) — but this session and this repo's CI have no DB-admin/service-role access to the live
project (`provision-parity-test-user.yml`'s own comment: "Lovable Cloud does not expose
`SUPABASE_SERVICE_ROLE_KEY` at all"), so the migration landing in git did not mean it was live.
Asked for it to be applied via Lovable, which has a privileged `LOVABLE_DB_MIGRATION_URL` connection
this session doesn't. Two runtime problems surfaced applying it that this session hadn't caught:
`SET LOCAL` isn't allowed inside a `STABLE` function (had to recreate as `VOLATILE`), and the old
3-argument `terminology_search` signature wasn't dropped, so PostgREST couldn't resolve the
overload — both fixed directly against the live DB, with the corrected SQL appended back into the
git migration file so git matches what's actually live. A `drizzle/` directory was introduced as
the execution vehicle for this (pointed at `LOVABLE_DB_MIGRATION_URL`) — `drizzle/schema.ts` is
empty/auto-generated, not a second schema source of truth, so this isn't a new ongoing
migration-tracking system to keep in sync with `supabase/migrations/`, just how this one fix got
applied.

**Independent re-verification, not taken on trust.** Re-ran the same class of live diagnostic this
session used to find the bug, via the anon key specifically (matching what `bridge.ts` actually
uses in production): pneumonia → `233604007`, community acquired pneumonia → `385093006`,
pulmonary embolism → `59282003`, acute bronchitis → `10509002`, all in 0.77–1.69s. `search` op with
default args reconfirmed unaffected (backward compatible). Diagnostic workflows deleted from `main`
after use both times — nothing left running that shouldn't be.

### Item 13 decision record (continued) — symptom-level wiring, 2026-10-03

**Same shape of surprise as the diagnosis half, found before writing code.** The obvious target —
`canonicalize()`'s 101-entry `CANONICAL_MAP` — is already fully statically SNOMED-bound (every
entry hardcodes a `snomed_id`). The real gap: text that doesn't match any synonym is pushed into an
`unmapped[]` array but **no `CanonicalFeature` is ever created for it** — silently dropped from
clinical reasoning entirely, not just left unresolved. `CanonicalizationTrace.mapping_source`
already had an unused `"snomed_lookup"` variant, evidently shaped in anticipation of exactly this.

**Design.** Purely additive, async, never touches `canonicalize()`'s synchronous contract — the
live RPC (~0.8–1.7s/term post-fix) is far too slow to block a per-keystroke/per-turn hot path.
Reused `terminology/bridge.ts`'s `resolveConceptId()` exactly as-is (confirmed generic, not
diagnosis-specific). New module `canonical/symptom_terminology_enrichment.ts`, new flag
`enable_symptom_terminology_binding` (off by default). Fired un-awaited from `session_context`'s
four update methods (mirrors `orchestrator.ts`'s `runMultiAgentPipeline`/`onProgress` "return now,
enrich later" shape — not the diagnosis half's await-once-per-run shape, which doesn't fit a
per-turn path); awaited in `pipeline/index.ts`'s one-shot Stage 1, which also carries forward
already-synthesized `SYMPTOM_EXT_*` ids from a prior turn instead of re-querying SNOMED on a
mangled slug (closes a round-trip gap `toPipelineInput()` would otherwise cause). Research also
surfaced and fixed a real gap unrelated to SNOMED: `conversation_engine`'s call to
`updateFromCanonicalFeatures` was gated on `features.length` alone, so an all-unmapped turn never
reached the new enrichment path — widened to also check `unmapped.length`.

**Process note.** A background Plan agent's research accidentally checked the public portfolio repo
(`/home/user/DATAelixAIr`) instead of this private one for part of its fact-check, producing a
confidently-wrong claim that the diagnosis-level bridge was still dormant. Caught by directly
re-reading the actual files in this repo before trusting any of the agent's output, rather than
passing the claim through — the rest of the agent's design (which didn't depend on that file) held
up under direct verification.

**Unrelated but blocking discovery: `package-lock.json` drift.** While getting this PR's CI green,
found `npm ci` failing on `main` itself (not just this branch) with `Missing: @esbuild/*@0.28.2
from lock file` — a Lovable commit (`ad7eacf`) had added `drizzle-kit`/`drizzle-orm` to
`package.json` without regenerating the lockfile. Fixed on `main` first (PR #42, lockfile-only
change, `package.json` untouched), then merged into this branch — consistent with this project's
practice of fixing the base before widening a feature PR with an unrelated change.

**Status.** 21 new tests across 3 files (PR #41, merged). Confirmed the key regression test (flag-on
resolution populates a feature) fails when the flag-gate is deliberately broken, then restored.
`npx tsc -b --noEmit` and `npx vitest run` clean (32 files, 194 passed, 4 skipped). Both halves of
item 13 ship dark — live verification of the symptom-level path (mirroring the diagnosis half's
GitHub Actions `workflow_dispatch` diagnostic or a Lovable-preview check) has not yet been run,
since this half wasn't flipped on during this session. Do that before relying on it.

### Item 31 decision record — a merged, tested migration that never reached the live database, 2026-10-10

**How this was found.** Not code archaeology — a side effect of deploying unrelated work (the
ElevenLabs voice migration's `elevenlabs-custom-llm` edge function). Pushing that function to `main`
via GitHub did not make it live (confirmed: `curl`ing the deployed endpoint returned `404 Requested
function was not found`). Lovable's own agent diagnosed why: GitHub Actions' `deploy` job has been
failing at `Link project` on **every single merge in this repo's history**, before it ever reaches
`Deploy edge functions` — so GitHub Actions has never actually been what deploys anything here; Lovable
Cloud's own sync pipeline is, and it only triggers on edits made through Lovable's editor/agent, not on
commits that arrive purely via GitHub sync. Lovable's agent made a trivial comment-only edit to trigger
that pipeline, which deployed the function — and also ran its own typecheck pass, surfacing a
`previsit_briefs`-related type error it "fixed" with an `as any` cast rather than asking why the table
was missing from generated types.

**What was actually wrong.** `previsit_briefs` (the table) and `patient_visits.previsit_extracted_at`
(the column) — both added by item 11's migration
(`supabase/migrations/20261009120000_previsit_brief_demo.sql`, merged 2026-10-09 in PR #44, which this
session's own decision record for item 11 recorded as done) — **did not exist in the live database.**
Verified directly against Supabase's REST API (not inferred from the type error): `previsit_briefs`
returned `PGRST205: Could not find the table 'public.previsit_briefs' in the schema cache` (404);
`patient_visits.previsit_extracted_at` returned `42703: column ... does not exist` (400). A sanity
check against an unrelated, definitely-live table (`patients`) returned 200, ruling out a broader
database reset — this was scoped to exactly the one migration.

**Root cause.** This repo tracks schema changes in two parallel, disconnected systems:
`supabase/migrations/*.sql` (the Supabase CLI convention — 20+ files, the one this session and prior
work have always written to) and `drizzle/migrations/` + `drizzle/migrations/meta/_journal.json` (which
turned out to be what Lovable Cloud's real deploy pipeline actually applies against the live database).
The drizzle journal held exactly 3 entries before this incident — nowhere near 20+ — strongly
suggesting item 11's migration was written to the convention this session believed was authoritative,
merged, had its own regression tests pass (correctly — they test the evaluator/extraction logic in
isolation, not live DB state), and was recorded as "Done" in this file, **without ever actually being
applied to the live database**, because nothing in the normal PR/merge/CI flow writes to
`drizzle/migrations/`.

**Fix applied.** Asked Lovable to run `supabase/migrations/20261009120000_previsit_brief_demo.sql`
directly (additive, `IF NOT EXISTS` throughout, safe to re-run). It applied the migration, added
explicit `GRANT` statements alongside the table (not present in the original file, apparently needed
given how the table ended up reachable), and recorded it in `drizzle/migrations/0002_previsit_brief_demo.sql`
+ the journal. Re-verified both objects directly via REST (200, not 404/400) before trusting it.
Reverted the `as any` cast in `PrevisitBriefCard.tsx` back to a properly-typed query now that generated
types correctly include the table again, restoring TypeScript's ability to catch this class of
regression in the future.

**Audit run, 2026-10-10 — clean.** Parsed every `CREATE TABLE`/`ADD COLUMN` across all 83 schema-touching
files in `supabase/migrations/` (130 tables, 54 column additions) and cross-checked each against
`src/integrations/supabase/types.ts`, which — per item 29's finding — reflects live schema state
directly, independent of git. Nothing else was missing: every table and column migrations claim to
have created is present. Item 11's migration was an isolated incident, not a symptom of systemic drift —
and in hindsight that tracks: every other migration in this repo's history was at some point touched
through Lovable's own editor (which deploys), while item 11's was the one migration this session wrote
and merged purely via git/PR, which Lovable Cloud's sync pipeline never auto-applies. **Item 31 closed**
as an audit; the standing risk going forward is process, not a backlog of hidden drift — see the new
CLAUDE.md rule: any schema or edge-function change merged via git/PR (not touched through Lovable's own
editor) needs an explicit "ask Lovable to apply/deploy it" step before it's actually live, confirmed the
same way this incident was (a direct REST query against the live schema/endpoint, not trusting that a
green PR or a passing test means it's deployed).

**P3 — makes any claim about the product defensible**

| # | Item | Epic |
|---|---|---|
| 15 | Source externally-provenanced or clinician-reviewed ground truth cases | Evaluation |
| 16 | Establish a held-out split for all future tuning | Evaluation |
| 17 | Run the doctor test — 5–10 doctors, 50 real cases, behavioral-checklist feedback | Evaluation |

**P4 — required before a real clinic touches this**

| # | Item | Epic |
|---|---|---|
| 18 | Clinical safety case | Governance |
| 19 | DPDP Act data-protection impact assessment | Governance |
| 20 | Clinician override logging | Governance — **pulled forward to P1 item 23, 2026-09-20.** Not duplicated; when 23 lands, this is done too. |
| 21 | Incident process | Governance |
| 22 | Identify and agree 2–3 pilot clinics | Governance |
| 27 | Learning loop: wire `learning_system`/`episodic_memory` (both currently dead, zero importers) to learn from the AI-decision-ledger's accept/reject/override history once item 23 is producing real data | Learning | Deferred — sequenced last, needs item 23's data to exist before there's anything to learn from. |

**Parallel lane — not sprint-blocking, ongoing**

| Item |
|---|
| Terminology-platform paper — near-submission-ready now, ship it early as a clean win |
| Governance/verification paper — write incrementally; already has two dated, real audit instances (March O1/O2 split, tonight's CI auth-fallback masking) as evidence |
| PhD supervisor/program research — hasn't been started; may surface a deadline that reprioritizes everything above |

---

## Sprint plan (2-week sprints)

### Sprint 0 — Foundation
**Goal:** own your infrastructure, close the CI loop, fix the cheapest real safety bug.
- Items 1–5.
- **Sprint review question:** can a real code change go from Claude Code → tested → deployed →
  live, with no Lovable step anywhere in that path?

### Sprint 1 — Reasoning Engine Resolution
**Goal:** stop investing in differential-ranking accuracy until you know it's worth it; make the
deterministic safety layer trustworthy.
- Items 6–10.
- **Sprint review question:** is the decision on V1/V3 written down with evidence, and does the
  must-not-miss layer have its own test coverage independent of overall diagnostic accuracy?

### Sprint 1.5 — Architecture Reconsideration
**Goal:** stop scaffolding new layers and make the conscience loop the system actually already has
on paper into something that actually runs, across the whole product, before building anything new.
- Items 23–26 (conscience loop, pipeline unification, real-world data ingestion, dead-code cleanup).
- **Sprint review question:** does every AI decision a doctor acts on in the live app get ledgered,
  does every override require acknowledgment and a logged reason, and is there a regression test
  that fails if a decision reaches the database without going through that gate?

### Sprint 2–3 — Pre-Visit Brief MVP
**Goal:** the actual product exists, in the narrow form already spec'd, using the LLM+retrieval
architecture the recent conversation settled on rather than hand-coded breadth.
- Items 11–14.
- **Sprint review question:** can you walk a rehearsed real-shaped case from patient narrative to
  a doctor-readable brief in under a minute, with every fact traceable to its source?

### Sprint 4 — Real Evaluation
**Goal:** every number you'd say out loud to a pilot clinic is defensible.
- Items 15–17.
- **Sprint review question:** does at least one accuracy or usefulness claim now rest on ground
  truth you didn't generate yourself?

### Sprint 5 — Pilot Governance
**Goal:** the non-engineering half of pilot-readiness exists as real documents, and clinics are
lined up.
- Items 18–22.
- **Sprint review question:** if a clinic said yes tomorrow, is there anything you'd still have to
  build before starting, or only paperwork to finish?

---

## What's deliberately not in this backlog

- Expanding V3's hand-coded state coverage for more organ systems — the architecture decision this
  session reached was to stop competing with frontier models on differential-diagnosis breadth.
  Don't let this quietly creep back in during Sprint 1 just because it's the familiar work.
- Multilingual support beyond the first language, until the single-language Pre-Visit Brief has
  been through the doctor test.
- Anything from the "what's not built" list in the original review brief that isn't in P0–P4 above
  (wearable ingest, episodic learning loop, multi-clinic scheduling) — explicitly deferred past
  pilot-ready, not forgotten.
