# DATAelixAIr — Research & Publication Notes

This file holds PhD-application/publication planning, split out of `ROADMAP.md` 2026-10-12 so the
roadmap stays scoped to building the prototype, not research writing. Everything below predates the
split — moved as-is, content unchanged.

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
