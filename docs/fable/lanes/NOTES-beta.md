# Notes: agent beta

Written by agent beta only, on branch `fable`, in the files listed in `docs/fable/lanes/beta.md`. Seeded by the integrator on 2026-12-03; from B1 on this file is yours.

Brief: docs/fable/lanes/beta.md

## State
Updated: 2026-12-16 at 29d4424
Milestone: `main` is at 9769a82 (the `astra` port and the follow-ups), verified. `fable` is ahead by the integrator's in place and Excel computes on open (29d4424, on the person's word "Build both now, test after") and my notes. I read its diff and tested it: guard OK, lint 0, unit 2813 with 0 failures, 59 of 59 browser specs in the changed areas, output files inspected (MESSAGES-beta.md 2026-12-16). One defect found, sent to the integrator and Scope with a tested fix: a write inside an array formula's range is not refused. `beta` is at 6d2783e and I have not moved it.
Last green commit on my branch: 29d4424 (guard, lint and unit green; the defect above is open)
Next action: when `write-ranges.js` changes for the array case, rerun `node tests/lint/run.js`, the guard, `sheet-write.test.js` and `sheet-write-selfcheck.test.js`, and the `fable-transform` spec; the whole suite on 29d4424 is covered by CI instead of by me (`ci`: Chromium 849 passed, `a11y` included; `browsers`: Firefox and WebKit 0 failed; `openxml` success), so nothing more is needed from me before `main` moves except the array case; the Excel checks (the exports, and in place and compute outputs) wait for a person with desktop Excel.
Blocked on: nothing on my side; the integrator's decision on the array defect, and the person's word before `main` moves again.
Uncommitted work: none

## Handover for a fresh chat (written 2026-12-08)

Read this, then the State block above, then run `node scripts/handover-check.mjs beta` and `review`.

- Who: one chat is both agent beta (works on `fable`, beta files only) and the review agent (branch `fable-review`, review files only). Check any file with `node scripts/check-ownership.mjs who <files>` before a commit; `git pull --rebase` before every push to `fable`.
- Rules (the user's): plan only unless the plan is wrong or something matters a lot; anything outside the plan is the user's call, and anything started outside it is finished and reported. Chat and notes minimal and concise. No code comments. No native controls except the password field and the file picker. Beta-branch features missing from `fable` are only listed (README "What it does not do", `docs/fable/beta/DELTA.md` Part 3), not built: the user plans them after the Fable plan is finished. The heap test limit is 4% with 8 warm-ups.
- Token (AGENTS rule 4): only the user gives the push token, only to this agent, only in chat; it is used on the command line and never put in the repo, a commit, a file, memory or any message to another agent. A new chat needs it supplied again.
- Progress: Fable plan nearly finished; `fable` green on `ci`, Firefox and WebKit. Review done: R3, R5, R5b, R6, R7, R1. Beta done: B1, A1, B2, B4, B5, S14. B3 and B6 are stopped by the user. Left for the user: the by-hand drop-to-Get run in Chromium, the real Excel sitting, the README lines (docs lane).
- Findings that matter: the 3% heap growth after clean-up is V8 code and layout-shift records, not Quoin data; RV4 and RV5 fixed and merged; `fable-scope` e301a51 is red only because it lacks the fixed fifty-file line (it must merge `origin/fable`); 12 engine-skip sites (gate row fixed); RV10: the `previewing` 390 baseline is timing-dependent (watch); S14: 287 changes tried, 262 caught, 16 pinned by 17 tests in `tests/unit/batch-pins-*.test.js`, 9 not observable (reasons in "S14").
- Tools: clone `github.com/datakid/Quoin` again (the old sandbox is lost). Chromium 141 comes from the npm package `@sparticuz/chromium` kept outside the repo and started without `--single-process` (with it the browser dies after every second test); the Playwright download is blocked here. Firefox and WebKit run only in CI (`browsers.yml`).
- Next: R1 on the next push to `fable` or a lane; otherwise wait for the integrator's next task.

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
| `4f6530d` to `c01df80` (the join of `main`, X1 to X4, polish, CI fix) | lint; unit 2746 tests, 2739 pass, 0 fail, 7 skipped (oletools, olefile, openpyxl, LibreOffice missing here; the integrator reports 0 skipped with them); `integration-v3.spec.js` 22 passed and `fable-writer-*` 29 passed on Chromium (c01df80); `node scripts/guard-tests.mjs` on `0819b88`; `git ls-files LICENSE`; `"license": "MIT"` | lint 0 findings; every number the handoff states matches; guard 84 violations: 41 frozen files (40 baselines and `tests/fixtures/generators/build.js`), 15 missing Playwright titles (4 renames on 3 engines and 3 superseded tests on Chromium), 28 `find.*` string keys; with the 8 proposed lines pasted in a scratch copy it is 41; `LICENSE` present; no native control (lint T-LINT-23 0) | nothing wrong; ownership gap: `ownership.json` still gives `scripts/guard-tests.mjs`, `docs/merge/**` and `tests/e2e/integration-v3.spec.js` to the integrator while the takeover note gives them to the Guardian |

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
| `1a10c4b` (`main` fast-forwarded from `e4f2169`: the `astra` port P1 to P6, 45 commits; the code is that of `40bec95`, the later commits are notes) | lint; guard (unit 2757 of 2757 inside it); unit 2757 tests, 2750 pass, 0 fail, 7 skipped; Chromium: all 120 `e2e` specs and the 2 `a11y` specs; the 12 refreshed baselines by eye; `LICENSE`; the ownership of my own 6 files; `asset-manifest.json` rebuilt with `scripts/build-manifest.mjs` | Green. `a11y` 52 pass, 0 fail. `e2e` 822 pass, 2 skipped, 106 not passing: 102 fail the same on `858e7f6` (my Chromium against CI's baselines), 2 are P5's intended change (`01-empty` and `02-empty-drag`, dark, 1280x800), 2 are timing tests that pass alone (`fable-scale`, `select-style` T-I-05b). P5 changes exactly 8 of 108 captures (baselines rendered here from `c883351`). `ci` and `browsers` green on `b09b6dc`, `ci` on `1a10c4b`. | Nothing wrong with the port. Two notes: the integrator edited `asset-manifest.json` (mine, from A1) in `c883351` and `874f94d`; it is generated and byte-identical to a fresh build, so no action. My own earlier "all spec files" covered `tests/e2e` only; the `a11y` files are run now. |
| `29d4424` (in place and Excel computes on open, `fable` only, not on `main`) | lint; guard; full unit; the diff of `save.js`, `src/core/sheet/*`, `src/batch/execute/*`; 59 browser specs in the changed areas; real output files from the change writer, read back and inspected | Green: guard OK, lint 0, unit 2813 with 0 failures, 59 of 59 specs. In place wrote a block that reads back exactly with only `styles.xml` and the sheet part changed; Excel computes changed only `customXml/item1.xml` and `xl/connections.xml`, set `refreshOnLoad` on one connection, macros byte-identical. | One defect: a write inside an array formula's range but not on its first cell is not refused (`write-ranges.js`, Scope's file). Fix and test in `MESSAGES-beta.md` 2026-12-16; not applied by me. Not run in desktop Excel. |

## B5: a second look at `FINAL-GATE.md` (written 2026-12-06 against `fable` b52a19f)

Checked on a worktree of `fable` b52a19f: lint 0 findings; unit 2146 tests, 2139 pass, 0 fail, 7 skipped, 0 todo; spec counts from `playwright --list`; every cited CI run id read through the API (all match the gate: success or failure as stated, same head and branch). Chromium only here; the Firefox and WebKit numbers are the cited runs. Verdicts: 33 confirmed, 2 wrong, 5 cannot check. I am also the review agent, so this is a second pass by the same agent, not an independent one.

Wrong:
- "No existing test was weakened, skipped or deleted" says four engine skips, all on tests added by `fable`. There are 12 engine-skip sites: 4 literal `test.skip` (`fable-matrix.spec.js` 508 and 527, `grid.spec.js` 154, `fable-writer-replace-code.spec.js` 92), 3 helper calls in `fable-matrix.spec.js` (180, 310, 462), and 5 helper calls on existing tests: `print.spec.js` 87 and 105 (Firefox and WebKit), `refinement.spec.js` 61 (Firefox), `privacy.spec.js` 128 and 153 (WebKit). The five are logged in `NOTES-harness.md` rows 3 to 5; the row does not say so. The rest of the row holds: 0 test files deleted, 3 titles absent as named, the `wb-fuzzy` T-WB-05 change.
- "F5: the memory test passes" says the heap stays within 10% of baseline. It is within 4% with 8 warm-ups since 2026-12-06 (`fable-memory.spec.js`, 0971c80 and 9acacf4).

Cannot check: "every new test was shown to fail" (recorded per lane; I re-ran Writer W6, Scope S10 and my own A1 only); "the slice by hand" (user); "each output mode passed its human real-Excel check", "Every output opens in real Excel" and "the real-Excel list is closed" (the person's 2026-12-05 report, read in `PROGRESS.md`, and the row quotes it correctly; the count of files opened was not given); the user step 1 (Excel sitting closed as a finding) and step 2 (the slice).

Confirmed, one line each (spec counts are mine): `npm test` and lint; keyboard, axe and baselines (spec files exist, I opened 65 baseline images in R5 and R5b); dependencies, network (0 matches), storage keys (three, as the row says), the README License section, `docs/decisions.md` 35 entries; F0 parity 18, intake 6, responsiveness (5 tests: 2 and the ui lane's 3 layout checks), single file (472 titles at the base, 469 kept); F1 500 files (`perf` run 46464551687 success, `performance.md` has 1,277 ms), collect (3, 2 and the unit test), drift (7 and the unit test), no write API (1); F2 byte-exact 2, plan equals run 8, cancel 6, queue survives bad files 5, pack v1 handed (`excel-pack`, scripts, first report in `PROGRESS.md`); F3 worked example (1 and the unit test); F4 recipe plus folder 9, allowlist; F5 Firefox and WebKit (`b141e9c` 0 failed both; the two failing runs 47038985544 and 47087030306 are real and `451b324` exists), performance published (two-core and four-core numbers); section 10: transform50 (title matches), outputs verify, report accounts for every file, cancel, memory returns to baseline (see the wrong row), single file, no code comments; no native controls (`NATIVE_CONTROL_DEBT` 0, T-LINT-23, spec with 17 tests and no engine skip); MIT licence (`LICENSE`, `package.json`, README line 342, `licence.test.js`).

## S14: what the tests do not notice

Five files (`transform.js`, `units.js`, `resolve.js`, `save.js`, `sheet-xml.js`), one change at a time in a scratch copy, each run against every unit test file that can reach the changed file (47 at most, found from the import graph; the first run of the 30 that passed the quick tests used only the tests that execute the changed line, by V8 coverage). Changes: `<`, `<=`, `>`, `>=` swapped (11), each `await` dropped (28), each number plus one (30), each `if` that exits made always true (69), each `if` and `?:` condition inverted (149): 287.

| File | Tried | Caught before | Pinned now | Not observable |
|---|---|---|---|---|
| `transform.js` | 55 | 53 | 1 (`batch-pins-transform`) | 1 |
| `units.js` | 35 | 31 | 3 (`batch-pins-units`) | 1 |
| `resolve.js` | 65 | 62 | 1 (`batch-pins-resolve`) | 2 |
| `save.js` | 99 | 89 | 6 (`batch-pins-save`) | 4 |
| `sheet-xml.js` | 33 | 27 | 5 (`batch-pins-sheet-xml`) | 1 |
| | 287 | 262 | 16 | 9 |

Each new test was run against its change and fails on it. 17 tests in 5 files, none of Scope's files touched; unit suite after: 2164 tests, 2157 pass, 0 fail, 7 skipped (here), lint 0.

Pinned: the first row of data is row 2 and there is one row element per row; a text of exactly the cell limit is written and one more is refused, counted in characters not UTF-16 halves; exactly the maximum columns and rows are written, one more refused (`sheet-xml`); a syntax error is reported at its line and column in the query text; a failed unit took no time; an empty output name is none (`units`); a file warning keeps its `part` only when it has one (`transform`); files with the same path are in id order whatever order they came in (`resolve`); the self-check refuses a part declared removed but present, reports a non-check failure with its own message, refuses a wrong stored checksum (the entry is read before parts are compared), accepts a warning or macro anomaly the original had and refuses a new one, compares an edited module with the declared text and an untouched one with the original, and finds an insertion whose copies overlap (`save`).

Not observable, each with its reason:
- `sheet-xml.js:17` first `>` to `>=`: `[...text].length` is never more than `text.length`, so at the limit the second condition decides.
- `units.js:48` `previewRows: 1` to 2: it shapes `result` of `runOnce`, which `runUnit` drops (it keeps `value`).
- `transform.js:110` `durationMs: 0` of a not-started unit: the rows take their duration from the clock, not from that field (3 ms in a cancelled run).
- `resolve.js:17` two `1` to `2`: the comparator is read only for its sign.
- `save.js:117`, `170`, `171`, `181` (second ternary): they choose the text of a message the wrapper at line 214 throws away; the caller sees only the code and the part.

## S17: what the tests do not notice, second pass

Same method as S14, plus a string, a dropped array entry and an `&&`/`||` swap. `shell.js` lines 12-55 ran against the unit tests and five Chromium specs.

| File (scope) | Tried | Caught before | Pinned now | Not observable |
|---|---|---|---|---|
| `refusal.js` | 47 | 44 | 3 (`batch-pins-refusal`) | 0 |
| `set-session.js` (`badgeOf`, `counts`) | 30 | 29 | 1 (`batch-pins-session`) | 0 |
| `shell.js` (badge, run bar, note) | 32 | 24 | 7 (3 `batch-pins-shell`, 4 in specs) | 1 |
| `outputs.js` (verdict, path order) | 30 | 18 | 4 (`batch-pins-outputs`) | 8 |
| `resolve.js` (unreadable half) | 46 | 46 | 0 | 0 |
| | 185 | 161 | 15 | 9 |

Each new test fails on its change. 6 unit tests in 4 files, 2 expectations in my specs (`fable-cancel`: Cancel shows and Preview is disabled while previewing; `fable-failures`: a skipped or refused row carries its reason, the others no note). Unit suite after: 2393 tests, 2386 pass, 0 fail, 7 skipped, lint 0; the two specs 11 passed on Chromium.

Pinned: every refusal code has words and comes back as itself; a failed file with no error object is Failed; the run bar says Running 0 of 0 before progress and has a value only while reading or running with progress; released files come out in path order and equal paths by id.

Not observable:
- `shell.js:54` `>` to `>=`: at equal lengths the slice is empty either way.
- `outputs.js:105` eight: the `1` and `0` returns and the equal-id cases; the sort reads only whether the result is below zero and ids are unique.

## B8: `README.md` against the repo (written 2026-12-09 against `fable` c578a3d)

Checked: the several-workbooks screens, recipes, runs and report, the error table, the limits against hostile files, "What it does not do", Privacy. Not repeated: the integrator's three kinds. Not checked: the single-workbook "What it does" list (outside the assignment).

Wrong, each sent to the trunk agent in `MESSAGES-beta.md`:
- Lines 148-240: 43 error-table rows carry words `ERRORS` no longer has (U9, 6de871b). Right text per row: `docs/fable/beta/B8-error-table.md`.
- Line 218 and 144: `refused.cellInvalid` is missing, so the count is 125, not 124.
- Line 221: `unit.missingColumn` has no entry in `ERRORS`; the report row is `skip.missingColumn` with the query's own message.
- Line 57: the badges are Reading, Ready, Edited, Skipped, Refused and Failed, not "Ready, Skipped or Failed".
- Lines 122, 123: the screen says Not saved and `report.csv` says `not-released`, not "not released".
- Line 280: the engine-skip list leaves out the clear-pseudo-element and scrollbar tests off Chromium and the catastrophic-pattern stop on WebKit (`fable-matrix` 508, 527; `grid` 154; `fable-writer-replace-code` 92).
- Line 276: "the outputs looked right" holds for 2026-12-05 only; on 2026-11-24 the person did not review the contents (`docs/observations.md:22`).

Cannot check: the two Excel sittings themselves (a person; `observations.md` is the record). The `queries/` and `modules/` folders and the `.m`, `.bas`, `.cls` endings are confirmed by `batch-collect.test.js` (the zip entries test), `.frm` by `files.js:28`.

Confirmed, one line: the 20 button and screen words are in `strings.js`; recipe kinds, fields, values, defaults and tokens (`recipe.js`); the five JSON examples parse with no warnings; report and `index.xlsx` columns in order; the five zip names; the recipe drop cases (`main.js:362`); unchanged rows hidden with Show unchanged rows; the three storage keys and `quoin.recent` never written (`rememberSet` has no caller); visual, memory and perf specs on Chromium only; panes stack below 900 px (`set.css:544`); the Excel dates and the 13 files (`observations.md:22`, `:24`).

## B8b: `README.md` against the repo after the `astra` port (written 2026-12-15 against `fable` 40bec95)

Checked: what the port changed in `README.md`, and the single-workbook "What it does" items that can be tested in a few lines. Not repeated: B8.

Wrong, sent to the integrator in `MESSAGES-beta.md` (one line, minor):
- README line 28, the Layout presets item (and `src/ui/strings.js:224`, `presetNarrow`) says "wider than 1,100 pixels". `presetsAvailable()` in `src/app/workbench.js` turns presets off at 1099 pixels and below, so a window exactly 1,100 pixels wide has them: "at least 1,100 pixels wide".

Confirmed, with what I ran:
- "*Try a sample workbook* ... opens a copy" of `examples/mixed.xlsm`: `sampleBytes()` is byte for byte the same file (51,564 bytes, same SHA-256).
- "A new `.xlsx` has a frozen header row and fitted columns, and is a real Excel table when the column names allow one": seven written files read back in openpyxl and in Quoin's own reader: freeze pane A2, a table whose columns equal the header cells, widths that follow the content (9, 33 and 55 for a 2, a 29 and a 50 character column), no table for a header like `_x0041_`.
- "*Run queries into one workbook* runs the queries you tick and writes each to its own sheet of one file": `results-workbook.spec.js` passes; a 16-sheet book with clashing, long, empty, Arabic and forbidden-character names is well-formed and loads.
- *Choose files* (one opens, two or more build a set) and *Open a folder*: `open-files.spec.js` and `start-screen.spec.js` pass.
- The nine dock tabs in README order (`DOCK_TABS`), the presets Write, Debug and Review, the six paper sizes (`paperNames`), "the first 200 differing cells" (`diffCells` limit), "a line over 1,023 characters" (`maxVbaLineChars`), the five result export names (`strings.js` 234 to 238), the CSV formula guard on by default (`csvGuard: true`, `main.js:34`), the palette prefixes `>`, `@`, `#`, `:`, F10 and Shift+F10 for the stored step results.

Confirmed later (2026-12-16): the library count, `LIB.size` is 545 and `coverageDocument()`, which `T-M-COVER-1` holds equal to `docs/m-coverage.md`, says 511 full, 2 partial and 32 unsupported; offline start after the first load is exercised by `integration 7` and the `offline` spec in `privacy.spec.js`, both of which pass in Chromium (WebKit is skipped by the specs themselves).

Cannot check here: the two Excel checks of the exports (a person with desktop Excel).

Not checked: the rest of the Read, Edit, Workbench, Run, Compare and Print items.

## S16b: the unreadable-half code, mutation pass (written 2026-12-09 against `fable` 1c0a030)

Same method as S17, on the code after S16-2 and S16-4. Unit tests only: every miss was pinned or explained, so the Writer's e2e specs were not needed.

| File (scope) | Tried | Caught before | Pinned now | Not observable |
|---|---|---|---|---|
| `resolve.js` 23-86 (predicates, `injectNames`, replace members, `planCollectFile`) | 68 | 66 | 2 | 0 |
| `changes.js` (`absentQuery`, `mashupBlocked`, `moduleTarget`, the `if (!query)` lines, `planChanges`) | 71 | 70 | 0 | 1 |
| `collect.js` 62-69, 74 (`absent`, the empty-items branch) | 21 | 15 | 6 | 0 |
| | 160 | 151 | 8 | 1 |

Pins in `batch-pins-unreadable.test.js` (3 tests, each fails on its changes): the collect plan names an unreadable query half and macro half as actions of their own; a replace recipe with nothing to do is planned `rule` and skipped; a collect action for a query or module a readable workbook does not hold is `skipped skip.notApplicable`, not refused. Unit suite after: 2468 tests, 2461 pass, 0 fail, 7 skipped; lint 0.

Not observable: `changes.js:139` `'vba.unreadable'` after `!project`. `wb.vba.project` is null only together with `wb.vba.error` (`workbook.js:256-258`), which the line above refuses first.

## The 30 baselines of 25964b6

Read against `46ddda0`, one line each, in `NOTES-review.md` (R5c). More moved than the integrator listed; both causes are U10's.
