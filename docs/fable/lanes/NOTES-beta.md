# Notes: agent beta

Written by agent beta only, on branch `fable`, in the files listed in `docs/fable/lanes/beta.md`. Seeded by the integrator on 2026-12-03; from B1 on this file is yours.

Brief: docs/fable/lanes/beta.md

## State
Updated: 2026-12-06 at 9acacf4
Milestone: A1 done (`browsers` on f2b8178: Firefox 465 passed, WebKit 462 passed, 0 failed); B2 written, Parts 1 to 3
Last green commit on my branch: f2b8178
Next action: B5 (FINAL-GATE.md row by row), then B4, then S14
Blocked on: none
Uncommitted work: none

## Outside the plan (the user decides)

- Memory limit: the user decided 4% (2026-12-06); both tests are back at 1.04. Clean runs reach 1.022 to 1.038 with 4 warm-ups, so the margin is thin. Heap snapshots after warm-up and after 6 more runs (50-file Preview and Get): total 5.76 MB to 5.94 MB, +3.0%; the growth is V8 code (baseline code, feedback vectors, byte arrays), DOMRect and LayoutShift records, about 175 kB, none of it Quoin data. With 8 warm-ups the clean ratio is 1.021 to 1.025 (4 runs). Warm-ups are now 8 (the integrator: test mechanics): the clean ratio is 1.021 to 1.025, the scratch leak (report rows of every Get kept) still fails at 8 warm-ups with 1.153 and 1.055, and the two tests take 45 s and 52 s (31 s and about 40 s before).
- Nothing else. The beta features missing from `fable` are only listed (DELTA.md Part 3, for the README), not built.

## A1 evidence

| Request | Change | Test | Fails without the change |
|---|---|---|---|
| S9-1 | none (test only) | `fable-cancel.spec.js` Transform Get: `queued` is 0 right after Cancel | yes: `pool.cancel('all')` removed in `plan-run.js` and `collect-run.js` gives 42 queued |
| S9-2 | none (test only) | `fable-memory.spec.js` both heap tests: 8 warm-ups, 6 rounds, last ratio at most 1.04 | yes: report rows of every Get kept in a scratch leak give 1.183 and 1.059 |
| S9-3 | `tip.js` remembers the dismissed trigger until the pointer or focus leaves it | T-NC-14 | yes |
| S9-4 | `tip.js` hides when the trigger leaves the DOM (MutationObserver) | T-NC-15 | yes |
| S9-5 | `choice.js` Alt+ArrowUp with the list open picks the active option | T-NC-16 | yes |
| S9-6 | none | T-NC-17: press outside keeps the value, no `change` (item 23) | passes before and after, it locks the decision |


## For the integrator

(nothing yet)

## Answers

One entry per question from another agent: its id, the question, the answer, the command that shows it.

(none yet)

## Second look log

One row per merge the integrator makes on `fable`.

| Merge commit | What I ran | Result | Anything the integrator got wrong |
|---|---|---|---|

## Milestones

| Id | Commit | Evidence |
|---|---|---|
| B1 pick up | | |
| A1 widget defects and two spec margins (S9-1 to S9-5) | | |
| B2 delta ledger | | |
| B3 merge rehearsal (`fable` against `main`) | | |
| B4 `main`'s select lists against `choice.js` | | |
| B5 second look at the final gate | | |
| B6 merge plan | | |
