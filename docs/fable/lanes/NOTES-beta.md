# Notes: agent beta

Written by agent beta only, on branch `fable`, in the files listed in `docs/fable/lanes/beta.md`. Seeded by the integrator on 2026-12-03; from B1 on this file is yours.

Brief: docs/fable/lanes/beta.md

## State
Updated: 2026-12-06 at de3d704
Milestone: A1, B2, B5 and B4 written (select lists compared, nothing built: no gap that item 23 or the plan asks for)
Last green commit on my branch: f2b8178
Next action: S14 (what the tests do not notice, five files, `batch-pins-*.test.js`)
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

## B5: a second look at `FINAL-GATE.md` (written 2026-12-06 against `fable` b52a19f)

Checked on a worktree of `fable` b52a19f: lint 0 findings; unit 2146 tests, 2139 pass, 0 fail, 7 skipped, 0 todo; spec counts from `playwright --list`; every cited CI run id read through the API (all match the gate: success or failure as stated, same head and branch). Chromium only here; the Firefox and WebKit numbers are the cited runs. Verdicts: 33 confirmed, 2 wrong, 5 cannot check. I am also the review agent, so this is a second pass by the same agent, not an independent one.

Wrong:
- "No existing test was weakened, skipped or deleted" says four engine skips, all on tests added by `fable`. There are 12 engine-skip sites: 4 literal `test.skip` (`fable-matrix.spec.js` 508 and 527, `grid.spec.js` 154, `fable-writer-replace-code.spec.js` 92), 3 helper calls in `fable-matrix.spec.js` (180, 310, 462), and 5 helper calls on existing tests: `print.spec.js` 87 and 105 (Firefox and WebKit), `refinement.spec.js` 61 (Firefox), `privacy.spec.js` 128 and 153 (WebKit). The five are logged in `NOTES-harness.md` rows 3 to 5; the row does not say so. The rest of the row holds: 0 test files deleted, 3 titles absent as named, the `wb-fuzzy` T-WB-05 change.
- "F5: the memory test passes" says the heap stays within 10% of baseline. It is within 4% with 8 warm-ups since 2026-12-06 (`fable-memory.spec.js`, 0971c80 and 9acacf4).

Cannot check: "every new test was shown to fail" (recorded per lane; I re-ran Writer W6, Scope S10 and my own A1 only); "the slice by hand" (user); "each output mode passed its human real-Excel check", "Every output opens in real Excel" and "the real-Excel list is closed" (the person's 2026-12-05 report, read in `PROGRESS.md`, and the row quotes it correctly; the count of files opened was not given); the user step 1 (Excel sitting closed as a finding) and step 2 (the slice).

Confirmed, one line each (spec counts are mine): `npm test` and lint; keyboard, axe and baselines (spec files exist, I opened 65 baseline images in R5 and R5b); dependencies, network (0 matches), storage keys (three, as the row says), the README License section, `docs/decisions.md` 35 entries; F0 parity 18, intake 6, responsiveness (5 tests: 2 and the ui lane's 3 layout checks), single file (472 titles at the base, 469 kept); F1 500 files (`perf` run 46464551687 success, `performance.md` has 1,277 ms), collect (3, 2 and the unit test), drift (7 and the unit test), no write API (1); F2 byte-exact 2, plan equals run 8, cancel 6, queue survives bad files 5, pack v1 handed (`excel-pack`, scripts, first report in `PROGRESS.md`); F3 worked example (1 and the unit test); F4 recipe plus folder 9, allowlist; F5 Firefox and WebKit (`b141e9c` 0 failed both; the two failing runs 47038985544 and 47087030306 are real and `451b324` exists), performance published (two-core and four-core numbers); section 10: transform50 (title matches), outputs verify, report accounts for every file, cancel, memory returns to baseline (see the wrong row), single file, no code comments; no native controls (`NATIVE_CONTROL_DEBT` 0, T-LINT-23, spec with 17 tests and no engine skip); MIT licence (`LICENSE`, `package.json`, README line 342, `licence.test.js`).
