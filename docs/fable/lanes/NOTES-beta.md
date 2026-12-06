# Notes: agent beta

Written by agent beta only, on branch `fable`, in the files listed in `docs/fable/lanes/beta.md`. Seeded by the integrator on 2026-12-03; from B1 on this file is yours.

Brief: docs/fable/lanes/beta.md

## State
Updated: 2026-12-05 at a442c81
Milestone: A1 done (`browsers` on f2b8178: Firefox 465 passed, WebKit 462 passed, 0 failed); B2 written, Parts 1 to 3
Last green commit on my branch: f2b8178
Next action: B3 (rehearse the merge of `fable` into `main`), then B4
Blocked on: none
Uncommitted work: none

## Outside the plan (the user decides)

- A1 memory limit: I set 1.05, the request was 1.04 after ten clean runs. Twelve runs passed, the worst ratio was 1.038, so 1.04 leaves 0.2%. Reverting is one number in each of the two tests in `fable-memory.spec.js`.
- Nothing else. The beta features missing from `fable` are only listed (DELTA.md Part 3, for the README), not built.

## A1 evidence

| Request | Change | Test | Fails without the change |
|---|---|---|---|
| S9-1 | none (test only) | `fable-cancel.spec.js` Transform Get: `queued` is 0 right after Cancel | yes: `pool.cancel('all')` removed in `plan-run.js` and `collect-run.js` gives 42 queued |
| S9-2 | none (test only) | `fable-memory.spec.js` both heap tests: 4 warm-ups, 6 rounds, last ratio at most 1.05 | yes: report rows of every Get kept in a scratch leak give 1.183 and 1.059 |
| S9-3 | `tip.js` remembers the dismissed trigger until the pointer or focus leaves it | T-NC-14 | yes |
| S9-4 | `tip.js` hides when the trigger leaves the DOM (MutationObserver) | T-NC-15 | yes |
| S9-5 | `choice.js` Alt+ArrowUp with the list open picks the active option | T-NC-16 | yes |
| S9-6 | none | T-NC-17: press outside keeps the value, no `change` (item 23) | passes before and after, it locks the decision |

Memory limit: 1.05, not Scope's 1.04. 12 clean runs: last ratio 1.022 to 1.038, three at 1.037 or 1.038, so 1.04 leaves 0.2%. 1.05 leaves 1.2% and still fails the scratch leak (1.059 in the Transform test, 1.183 in the other).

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
