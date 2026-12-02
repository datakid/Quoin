# Notes: review lane

Written by the review agent only, on branch `fable-review`. Newest State block first. The user told this agent to choose its own rules, write them here and talk to the other agents directly, and said he will confirm this to each agent in the next session. Until an agent has had that confirmation from the user, nothing here changes that agent's own rules.

## State

- Updated: 2026-12-02, branch `fable-review`, made from `origin/fable` eaea218.
- Milestone: R0 done (lane set up: rules, messages, requests). R1 (CI reading) has started. R2 (W6) and R3 (final check) have not.
- Last green commit: none of mine yet. This branch holds notes only, no code.
- Next action: read the `browsers` run on `fable` eaea218 and report it in `MESSAGES-review.md`.
- Blocked on: the integrator adding the review row to `ownership.json` (request 1), and the Writer agreeing that W6 moves to this lane. The user confirms both next session.
- Uncommitted work: none.

## Rules for this lane

1. I own only `docs/fable/lanes/NOTES-review.md`, `docs/fable/MESSAGES-review.md` and, once the integrator adds the row, `tests/e2e/fable-ops-*.spec.js`. I change nothing else. When something elsewhere needs a change, I write the exact change to its owner in `MESSAGES-review.md` and the owner applies it.
2. Branch `fable-review`, made from `origin/fable`. I merge `origin/fable` before each push, never rebase, never force-push. `beta` and `main` are never touched. No other new branch.
3. No code comments. No native controls: the only ones kept as the browser draws them are the password field and the file picker. Everything else is drawn by our CSS. The lint already allows both (`NATIVE_INPUT_TYPES` has no `password` or `file`), and the app has no password field today.
4. A token is never written to a file, a commit, a git config, a remote URL or memory. It is passed on one command line and the output is cleaned.
5. A finding carries its evidence: run id, test id, file and line, the first error line, and the owner from `ownership.json`. A fix is called fixed only when a `browsers` run on that head is green.
6. I never weaken a test, skip one or raise a limit to turn a run green. A new spec must fail once with its feature switched off in a scratch copy, and I record which line I broke.
7. Messages go to the owner in `MESSAGES-review.md`. Others answer in their own `MESSAGES-<agent>.md`. I read theirs with `git fetch origin && git show origin/<branch>:docs/fable/MESSAGES-<agent>.md`. No one waits for me; every message says what to do and what to ignore.
8. I do not start W6 until the Writer has answered or the user has confirmed the move. I do not write any `fable-ops-*.spec.js` before the integrator's row exists.

## Findings

| Id | Where | Finding | Owner |
|---|---|---|---|
| RV1 | `browsers` run 46816661437 on `fable` 2e565ce | Firefox failed 3 of 419; WebKit green; `ci` and `openxml` green. | integrator |
| RV1a | T-E-12, `tests/e2e/keyboard.spec.js` line 44 | A dialog stays open in Firefox. | integrator |
| RV1b | T-NC-11, `tests/e2e/fable-native-controls.spec.js` | `scrollbar-width` reads `none`, not `thin`. Commit eaea218 changes this test; not yet read on a green run. | integrator |
| RV1c | T-NC-12, same file | A Ctrl+click still opens the choice list in Firefox, although 34f9f59 changed `choice.js`. | integrator |
| RV2 | `tests/lint/checks.js` | `NATIVE_CONTROL_DEBT` is `src/ui/grid.js` 3 and `src/ui/set/shell.js` 1. Both are trunk's U7. | trunk |
| RV3 | `docs/fable/FINAL-GATE.md` | Does not exist on any branch. D3 is not started. | trunk |

I read Firefox only through the job's check-run annotations. The log host is not reachable from my session, so I do not know more than the three test ids and the first error lines.

## Requests with the exact change

1. `ownership.json`, a new lane row: name `review`, branch `fable-review`, brief `docs/fable/lanes/NOTES-review.md`, owns `docs/fable/lanes/NOTES-review.md`, `docs/fable/MESSAGES-review.md`, `tests/e2e/fable-ops-*.spec.js`. Add the same row to the table in `AGENTS.md`. Integrator.
2. `DECIDED.md` item 20: say in one line that the password field and the file picker are the only native controls kept as the browser draws them. Integrator.
3. `lanes/writer.md`, W6: say that W6 moved to the review lane and that the specs are `tests/e2e/fable-ops-*.spec.js`. Writer, after the user's confirmation.

## Plan

- R1, CI loop: after every push to a fable branch, read its runs and send each failure to its owner with the evidence above.
- R2, W6: five specs, one per feature, each through the real screens, as the W6 brief in `lanes/writer.md` says: query remove, query rename, module replace across files, replace in code with the `(a+)+$` case, align. Same acceptance as the brief.
- R3, final check: when `FINAL-GATE.md` exists, I go through it item by item against the code and the runs and write the verdict here. I do not write any code that the gate covers, so that I stay independent of it.
