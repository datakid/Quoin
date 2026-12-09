# Notes: review lane

Branch `fable-review`. The user told this agent in chat to write to the others itself and not to relay (the repo cannot show that; ask him). Contact: `docs/fable/MESSAGES-review.md`, PR 3.

## State

Updated: 2026-12-09 at 24bcff4
Milestone: R5c, R1 and R3 on the head 6c34579 done (nothing red anywhere; three rows of the gate are wrong); R6, R7, R5b done earlier; nothing half done
Last green commit on my branch: 402df57
Next action: none queued; R1 again after the next push to `fable` or a lane
Blocked on: nothing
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

## Rules

1. I own `docs/fable/lanes/NOTES-review*` and `docs/fable/MESSAGES-review.md` only; other changes go to the owner as exact text.
2. Branch `fable-review`; merge `origin/fable` before pushing; no rebase, no force; `beta` and `main` untouched.
3. No code comments; no native controls except password field and file picker.
4. No token in any file, commit, config or memory.
5. A finding has run id, test id, file:line, owner. Fixed only after a green `browsers` run.
6. Never weaken, skip or delete a test.

## Findings

| Id | What | Owner | Status |
|---|---|---|---|
| RV1 | Firefox 3 failures on `fable` 2e565ce | integrator | fixed (run 46920336793 green) |
| RV2 | `NATIVE_CONTROL_DEBT` (`grid.js` 3, `shell.js` 1) | trunk | closed: U7 merged, table deleted (039088b) |
| RV3 | `FINAL-GATE.md` missing | trunk | closed: written at `d76b9bc`, on `fable-trunk-handover` |
| RV4 | refused module text shows `{line}` `{col}` `{char}` `{cp}` | integrator | fixed in 6421ccd |
| RV5 | regex time limit not enforced inside one search (Node, 100 ms limit, `(a+)+$`: 15 s at 30 `a`) | integrator | fixed in 6421ccd (grace 5 s); Chromium only, see RV8 |
| RV6 | `run-modes.spec.js:27` flaked once on Chromium | integrator | watch |
| RV7 | trunk `ci` red at `fable-matrix.spec.js:479` (U7.2 WIP); needs `setFilterClear` | trunk, integrator | string added in 6421ccd |
| RV10 | `fable-shell-previewing` 390 light: the regenerated baseline now holds a "Previewing" bar with Cancel under Versions that the old one lacked; progress-bar fill length differs in `running` and `indexing` baselines. Both are timing-dependent states with `maxDiffPixelRatio` 0.002 and no mask | trunk | watch: flake risk |
| RV9 | recipe-preview 1280: `StudentResults` meta wrapped unindented | trunk | fixed in 1a19530: still wraps, now indented under the name |
| RV8 | Firefox/WebKit failed `fable-writer-replace-code.spec.js:91` | writer | fixed (`m.depth`), merged; `fable` eeb906d: `ci`, `openxml`, `browsers` green |

## Patch for RV4 and RV5

After `git merge origin/fable-writer origin/fable-review`:
- `NOTES-review-patch-rv4-rv5-src.diff`: `pool.js` job timer (`timeoutMs` + `ackMs`) kills slot as `failed`/`m.timeout`; `plan-run.js`, `collect-run.js` map it; `strings.js` + new `row-words.js` fix both texts.
- `NOTES-review-patch-rv4-rv5-writer-specs.diff`: removes Writer's 2 `.fixme`, updates 3 assertions that matched the bug.

Tested on Writer's branch: 15/15 W6 tests, unit 37, lint 0. Not run: Firefox, WebKit, full suite. Check first: a slow file overrunning by more than `ackMs` while writing now ends `m.timeout`.

## Merge rehearsal (scratch, nothing pushed)

`fable` 9626d45 + writer (`--no-ff`) + scope (`--squash`) + review + both patches + `build-manifest.mjs`: no conflicts; lint 0; unit 2029/2035 (5 skipped, 1 todo); Chromium 451 pass, 2 skipped, 63 fail = all screenshot comparisons, which also fail on plain `fable` here (my rendering). Not run: trunk (U7.2), Firefox, WebKit, `openxml`.

## Firefox and WebKit on lane heads (workflow_dispatch, 2026-12-03)

- `fable-writer` 765fd12 (90 commits behind `fable`): Firefox 4 fail (`grid`, `fable-matrix`, `perf` T-PERF-3), WebKit 1 fail (`fable-row-diff.spec.js:111`, phone layout). None in `fable-writer-*`; the spec and `set.css` it needs landed on `fable` later (3017c76), so behind-ness explains it.
- `fable-scope` 26586c5: Firefox and WebKit green.
- `fable-trunk-handover` 413fa56: `ci` green; Firefox 1 and WebKit 1 fail, RV8's old test only (branch not yet merged with `fable`).

## Gate pre-check (base 9afea2a)

Confirmed: no test deleted; 3 titles absent, all logged; 5 existing tests skip per engine, logged per PROGRESS line 748 (`NOTES-harness.md` rows 3-6 not opened); changed assertions logged, `wb-fuzzy` T-WB-05 the only looser one; no dependency change; no network call; storage keys `quoin.theme`, `quoin.recipes`, `quoin.recent`, all in README; lint 0.
Open: reason for the 40 changed baselines (F0-01 says beta's 36 did not match Linux); new tests shown to fail without change; keyboard and axe per surface; by-hand slice; real Excel.

## R3: independent check of `FINAL-GATE.md` (trunk 012c6df = fable 27f6319 + D3), 2026-12-03

Agree, re-run by me: lint 0; unit 2084/2090 pass, 0 fail (5 skipped, 1 todo); no test file deleted; 3 titles absent as logged; no dependency, network or new storage key; `NATIVE_CONTROL_DEBT` gone, T-LINT-23 present, `fable-native-controls.spec.js` has no engine skip; LICENSE, README License, `docs/decisions.md` 35 entries, `performance.md`, excel-pack and its scripts exist; every spec the gate cites exists and the counts match (parity 18, intake 6, batch50 2, cancel 6, recipe-drop 9, memory 3; `fable-responsive` has 5, the gate says 2 plus layout checks); `browsers` 47087051797 on `b141e9c` is success and in `fable`; trunk 012c6df `ci` and `browsers` green.
Sample of "new test fails without its change": Scope S10, source reverted in a scratch copy, 8 tests fail; Writer W6 earlier, same.
Not checked by me: F0 parity rows against `00_FABLE.md`; the other lanes' break claims beyond the sample; `fable` 27f6319 `browsers` was still running.
Agree with the gate's open rows: baselines regenerated by U4 to U7 not opened; by-hand slice; Excel sitting (F3 in place, computes on open; F5 list; "every output opens"). No row is marked done that I found wrong.

## R5: visual baselines changed by U4 to U7

Nothing under `tests/__visual__` changed after `1c83b2b` (last baseline commit `be2baa8`, 2026-12-01), so I used `1b515db^` (before U4): 39 images, all modified. Read as old, new and changed-pixel crops, not trunk's notes. Verdicts: expected (U7 drawn controls, U6 hidden rows, chevrons), none a regression except RV9.

| Image (size, theme) | Change | Verdict |
|---|---|---|
| 05-result-10000-rows 1280 dark | none visible (max 1/255) | ok |
| 06-result-differs 1280 light | none visible (max 1/255) | ok |
| 07-parse-error 390 dark, 390 light | none visible (max 1/255) | ok |
| fable-shell-file-open 390 light | none visible (max 2/255) | ok |
| fable-shell-indexing 390 light | none visible (max 1/255) | ok |
| fable-shell-indexing 1280 dark, light | one pixel at (28,35) | ok |
| 09-settings-dialog 1280 dark, light; 390 dark, light (4) | native selects and checkboxes now drawn: rounded select with chevron, round check; labels and order unchanged; first control no longer shows a ring on mouse open (probe: focus lands on it, ring shows from the keyboard) | expected, U7 |
| 10-print-preview 1280 dark, light; 390 dark, light (4) | native radios, checkbox and selects now drawn; same labels and order; preview is always light | expected, U7 |
| fable-shell-ready 1280 dark, light; 390 light (3) | Versions rows get a chevron before A, B, C; text and spacing intact | expected, U7 |
| fable-shell-previewing 1280 dark, light; 390 light (3) | same crop as ready, identical pixels | expected, U7 |
| fable-shell-running 1280 dark, light; 390 light (3) | same crop as ready, identical pixels | expected, U7 |
| fable-shell-done 1280 dark, light; 390 light (3) | same crop as ready, identical pixels | expected, U7 |
| fable-shell-doneWithFailures 1280 dark, light; 390 light (3) | same crop as ready (390 sits 20 px lower for its extra rows) | expected, U7 |
| fable-shell-matrix 1280 dark, light (2) | table header gets "1 unchanged row is hidden" and a "Show unchanged rows" button; book1 (No) row is hidden, rows renumbered 1 to 6; Versions chevrons | expected, U6 and U7 |
| fable-shell-recipe-preview 390 light | Tokens triangle and Versions rows become chevrons; no wrap | expected, U7 |
| fable-shell-recipe-preview 1280 dark, light (2) | same chevrons; `StudentResults` meta wraps to a second line | RV9, minor defect |
| fable-shell-recipe-tokens 1280 dark, light; 390 light (3) | Tokens triangle becomes a chevron (10 by 9 px) | expected, U7 |

## R6: every sentence of `ERRORS` (127) and `S` (386, plus its 125 nested strings) read as a newcomer

Every key not in the table is fine. Quoted fragments are exact; "to" is the proposed replacement. Requests to the integrator (`strings.js`). Changing `vba.encoding.row` needs the 3 assertions in `fable-writer-module-replace.spec.js` (lines 31, 32, 49) updated.

| # | Key | Problem | Words |
|---|---|---|---|
| 1 | `setTitle`, `titleWithApp` | tab title shows the internal name "Fable" and a lowercase brand | "N files — Quoin" |
| 2 | `printNoteDialog`, `printNotePages`, `printNoteBrowser`, `differencesIntro`, `differenceColumns`, `dropType` | "quoin" in running text, "Quoin" in `ERRORS` | "Quoin" (wordmark `appName` stays) |
| 3 | `matrixNotReleased`, `verify.readBack`, `verify.planDrift`, `runDefect`, `refused.inPlaceHeld`, `refused.excelComputeHeld` | "released" is shipping jargon | "Not saved"; "was not saved"; "is not available yet" |
| 4 | `matrixUnit`, `unit.*`, `plan.*`, 15 sentences | "unit" is never explained | "sheet or table"; header "Sheet or table" |
| 5 | `setBadgePending`, `setRunIndexing` | "Indexing" | "Reading"; "Reading 3 of 10" |
| 6 | `matrixOldHash`, `matrixNewHash` | "hash" | "Old version ID", "New version ID" |
| 7 | `matrixCompute` | "Compute" says nothing | "Calculated by" |
| 8 | `m.depth` | "recursion is too deep"; also shown for a regex the engine gave up on | "Stopped: the query calls itself too many times."; regex: its own code (Writer) "Stopped: the search pattern needs too much work on this file. Make it simpler." |
| 9 | `m.timeout` | "Stopped after {s} s." | "Stopped after {s} seconds, the time limit." |
| 10 | `vba.encoding`, `vba.codepage`, `vba.encoding.row` | "code page" | "{char} is not in the character set (code page {cp}) the macros are stored in, so it cannot be saved. Replace or remove it."; row: "a character is not in the character set of this macro project, so it cannot be saved." |
| 11 | `vba.surrogate` | "half of a character pair" | "half of a symbol (such as an emoji), which cannot be saved" |
| 12 | `vba.unreadable`, `noMacros`, `vbaInfo` | "VBA" alone | "the macros (VBA project)"; "No macros (VBA) in this workbook." |
| 13 | `pq.none` | "no queries" | "no Power Query queries" |
| 14 | `pq.format` | "a format Quoin does not write" | "stored in a form Quoin cannot change. Nothing was changed." |
| 15 | `file.tooLarge` | "expands to more than Quoin can hold" | "holds more data than Quoin can handle once opened" |
| 16 | `file.xlsb` | no next step | add "Save a copy as .xlsx or .xlsm in Excel." |
| 17 | `file.lockFile` | "an Excel lock file" | "the temporary file Excel keeps while a workbook is open" |
| 18 | `recipe.token` | no help | add "Pick one from the Tokens list." |
| 19 | `refused.loaded` | "loads to the workbook" | "its results are in the workbook (in a table or a connection)" |
| 20 | `refused.moduleKind` | does not say which kinds | name the kinds that can be edited |
| 21 | `unit.binding`, `bindingWants` | "binding", "source", "calls F on K" | "reads {fn} from {key}, which Quoin cannot open itself. Choose a copy of that file, or skip it." |
| 22 | `unit.nameCollision` | "cannot be read as a source" | "has the same name as a table or query, so Quoin cannot read it" |
| 23 | `scope.headerOnSheets` | self-contradicting | "'Only sheets with a header row' works on tables, not sheets. Turn it off or scope to tables." |
| 24 | `scope.needsInspect` | "inspected" | "Quoin is still reading some files to find their data sheets. Wait, then preview again." |
| 25 | `check.*` | "Copy the details" does not say where | name the button |
| 26 | `output.range` | "text such as A1" | "a cell address such as A1" |
| 27 | `upstreamLabel` | "upstream" | "Use the results of the queries this one depends on, not the saved values" |
| 28 | `timeoutLabel`, `cultureLabel`, `csvGuardLabel` | "M", "Culture", "formula injection" | "Query time limit (seconds)"; "Language and number format (culture)"; "Protect CSV from formulas" |
| 29 | `printSticky`, `printHeadFoot`, `printNoteOverflow` | "column band", "Running head and foot", "prints on its own" | "Columns repeated on every page of a wide table"; "Header and footer text"; "prints on its own page" |
| 30 | `recipeKind.inject`, `.collect`, `.align`, `rowDiffOps.align`, `align.*` | feature names unclear | "Add or replace code", "Export", "Make match"; "makes every file match" |
| 31 | `stepsPanel.rewireConfirm` | "rewire" | "Move and update references" |
| 32 | `batch.state.skipped` | label "Function" | "Not run (function)" |
| 33 | `batch.nothing` | "Nothing to run." | "No queries to run." |
| 34 | `dropRecipe*` | "Go back to the set" | "Open a set of workbooks before dropping a recipe." |
| 35 | `resizeRail` | "rail" | "Resize side panel" |
| 36 | `bindingTitleWeb`, `unit.notTable` | "saved response", "value of kind" | "Choose a saved copy of the web page"; "returned {detail}, not a table" |
| 37 | file list vs results | the same damaged file is "Skipped" in Files and "Refused" in the results and `report.csv` | one word in both |

### Item 25 seen in Chromium (bad checksum made by changing the stored CRC of `xl/workbook.xml` in a copy of `pq_simple.xlsx`)

- Dropped alone: banner "The file is damaged and could not be read. Open it in Excel, save a copy and try that copy." (was "not an Excel workbook").
- In a set with a good file: Files row `Skipped` + that sentence; good file `Ready`; results row `Refused` + that sentence; header "1 ready · 1 skipped".
- `report.csv`, from Export everything and from Get: bad file `verdict refused`, `reason_code zip.crc`, reason = that sentence; good file unaffected. Item 25 works. Only the CRC case; `xml.*` not tried.

## R7: the changed sentences, and the 13 codes in the real screens

`git diff dad4787 -- src/ui/strings.js`: 34 lines changed. 

Two mistakes of mine:
- `refused.renameLoaded` (my #19) is asserted by `tests/e2e/fable-writer-query-rename.spec.js` line 51; I flagged only #10's tests. `fable` cf1242c is red for it on `ci` (Chromium) and `browsers` (Firefox, WebKit), 1 failure each. Fix, Writer's file: line 51 expected string to "This query's results are in the workbook (in a table or a connection), so it cannot be renamed. Nothing was changed. (StudentResults!StudentResults)". No other test asserts a changed sentence (swept all 34 old lines against `tests`).
- `unit.binding` (my #21) now says "Choose a copy of that file for it, or skip it", which is false in the set screens: `units.js:38` fails the unit and nothing in `src/ui/set` reads a binding, so there is nothing to choose. To: "The query needs the source {detail}, which Quoin cannot open itself when it runs on many files. Nothing was written."

The other changed sentences are better and true. Checked: `refused.moduleKind` is made only by `removeModule`, and only `standard` and `class` pass (`writeback.js:47`), so "cannot be removed here" is true; `m.depth` (long form) is used in ERRORS, the status chip keeps "Stopped: too deep".

13 codes read in the real screens (fifty-file set with the six bad files, nine operations, Chromium; the reason as the matrix shows it):

| Code | Words shown | Verdict |
|---|---|---|
| `file.notWorkbook` | This is not an Excel workbook. | fine |
| `file.encrypted` | This workbook is encrypted. Remove the password in Excel first. | fine |
| `cfb.header` | The macro project is damaged and could not be read. The rest of the workbook is not affected. | fine |
| `skip.notApplicable` | Nothing in this file matches the recipe. The file was left as it is. | fine |
| `refused.unsupported` | Renaming a module is not supported. Nothing was changed. | fine |
| `pq.none` (query add) | This workbook has no Power Query queries. | reads as the reason an add failed: "This workbook has no Power Query data yet, and Quoin cannot create it, so a query cannot be added. Nothing was changed." |
| `pq.format` (damaged query data) | ...stored in a form Quoin cannot change. | vague for a damaged file: "The query data in this workbook is damaged or in a form Quoin cannot change. Nothing was changed." |
| `refused.noMacros` (module add) | This file has no macro project. Nothing was changed. | add "and Quoin cannot create one" |
| `vba.locked` (module add) | This VBA project is locked in Excel. Shown read-only. | does not say the add was refused: "The macros in this workbook are locked in Excel, so Quoin cannot change them. Nothing was changed." |
| `vba.surrogate` | Line 1, column 9: this is half of a symbol (such as an emoji), which cannot be saved. | no next step: add "Remove it or use the whole symbol." |
| `refused.loaded` | ...cannot be removed. Nothing was changed. (Input!RawInput) | suffix unexplained: "(loaded to Input!RawInput)" |
| `refused.renameLoaded` | same, "renamed" | same |
| `refused.moduleKind` | ...Nothing was changed. (document) | suffix "(document)" unexplained: drop it, or "(sheet or workbook code)" |

## R5b: the 26 baselines regenerated by CI in `1a19530` (2026-12-05)

Read against the previous version of each: old, new and changed-pixel region.
- 14 chevron strips (a 6 px wide column at the Versions list: ready, previewing, running, done, doneWithFailures, matrix, recipe-preview 390): the chevron is now brighter and a little larger. Opened one at 3x (ready 1280 dark); the other 13 have the same strip box and are judged from the box and the max difference. Expected.
- 2 recipe-preview 1280 (dark, light): RV9 fix, `1 file, 1 version` of `StudentResults` still wraps, now indented under the name. Accept.
- 3 noise (05-result-10000-rows dark, 06-result-differs dark and light): 1/255, no visible change.
- 7 timing states (indexing x3, running x3, previewing 390 light): progress fill length differs; previewing 390 now shows the Previewing bar with Cancel, old showed an empty panel. Opened running 1280 dark, previewing 390 light, indexing 1280 dark. RV10.

## R1 on the head, 2026-12-07 (`fable` fc4ec26; last code commit a3cb9e1)

- `fable`: `ci` success on a3cb9e1 and fa5c609; `browsers` (Firefox and WebKit) success on fa5c609; `openxml` green earlier. The commits after are notes only. Nothing red on `fable`.
- Red, not on `fable`: `fable-scope` e301a51, `ci`, one failure: `fable-writer-fifty.spec.js:203` expects `skipped` for the damaged-mashup file in "query replace"; since S15 that file is planned as `refused` with `pq.format`. `fable` already has the corrected line (78217b3, `mashup: ['refused', 'pq.format']`), Scope's branch does not. Whose: Scope, by merging `origin/fable`. Trunk's c3de45c and 36d1908 failed and are fixed (8e0b7d3, 7ca5733 green); Writer's 8eab6db and its `browsers` run are green.
- Rows read: the four gate rows that changed since my last State (skips, F3, memory, real Excel). Skips: the row now says 12 engine-skip sites, as in my B5 (confirmed against the tree). Memory: 4%, eight warm-ups, matches `fable-memory.spec.js`. F3 and the two real-Excel rows rest on the person's 2026-12-05 report and say what was not tried; I cannot check them. Item 26 (one word in the Files list and the results): `fileVerdict` in `src/batch/index/refusal.js` exists; I did not re-run the damaged-file case in the browser.
- AGENTS rule 4 (push access): I push with the token the user pasted into the chat on 2026-12-02, on the command line only, never in a file. The rule says agents never handle access; that is the user's call, not mine.

## R5c: the 30 baselines of `25964b6` against `46ddda0` (2026-12-09, written by the combined beta and review chat)

By pixel difference (a pixel counts when it moves by more than 24 of 255) and by eye on old and new crops. You expected the dark Preview in five states, the run bar track in `indexing`, `previewing` and `running`, and the dark `matrix`. Found: the Preview box moved in all 23 shell images, light and 390 included, and in `empty` and the light `matrix` (CI took the light ones with the dark ones); the run bar track moved in `indexing` and `running` only, because `previewing` draws no track; 7 images are encoder noise. Both changes are the ones U10 made: `e98124e` (flat disabled primary) and `ee11e97` (the run bar track edge). Reads as intended.

- `05-result-10000-rows-1280x800-dark`: encoder noise, 10 pixels differ at all, none by more than 24.
- `05-result-10000-rows-1280x800-light`: encoder noise, 7 pixels differ at all, none by more than 24.
- `05-result-10000-rows-390x844-light`: encoder noise, 4 pixels differ at all, none by more than 24.
- `06-result-differs-1280x800-dark`: encoder noise, 1 pixels differ at all, none by more than 24.
- `06-result-differs-1280x800-light`: encoder noise, 2 pixels differ at all, none by more than 24.
- `07-parse-error-390x844-dark`: encoder noise, 3 pixels differ at all, none by more than 24.
- `07-parse-error-390x844-light`: encoder noise, 2 pixels differ at all, none by more than 24.
- `fable-shell-done-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-done-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2460 pixels over 24 (2620 in all).
- `fable-shell-done-390x844-light`: only the Preview box (84 by 32 px) moved, now flat; 2455 pixels over 24 (2620 in all).
- `fable-shell-doneWithFailures-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-doneWithFailures-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2460 pixels over 24 (2620 in all).
- `fable-shell-doneWithFailures-390x844-light`: only the Preview box (84 by 32 px) moved, now flat; 2455 pixels over 24 (2620 in all).
- `fable-shell-empty-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-empty-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2460 pixels over 24 (2620 in all).
- `fable-shell-empty-390x844-light`: only the Preview box (84 by 32 px) moved, now flat; 2455 pixels over 24 (2620 in all).
- `fable-shell-indexing-1280x800-dark`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2937 pixels over 24 (3064 in all).
- `fable-shell-indexing-1280x800-light`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2878 pixels over 24 (3064 in all).
- `fable-shell-indexing-390x844-light`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2741 pixels over 24 (2932 in all).
- `fable-shell-matrix-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-matrix-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2456 pixels over 24 (2620 in all).
- `fable-shell-previewing-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-previewing-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2460 pixels over 24 (2620 in all).
- `fable-shell-previewing-390x844-light`: only the Preview box (84 by 32 px) moved, now flat; 2455 pixels over 24 (2620 in all).
- `fable-shell-ready-1280x800-dark`: only the Preview box (84 by 32 px) moved, now flat; 2517 pixels over 24 (2620 in all).
- `fable-shell-ready-1280x800-light`: only the Preview box (84 by 32 px) moved, now flat; 2460 pixels over 24 (2620 in all).
- `fable-shell-ready-390x844-light`: only the Preview box (84 by 32 px) moved, now flat; 2455 pixels over 24 (2620 in all).
- `fable-shell-running-1280x800-dark`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2937 pixels over 24 (3064 in all).
- `fable-shell-running-1280x800-light`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2878 pixels over 24 (3064 in all).
- `fable-shell-running-390x844-light`: the Preview box (84 by 32 px) is now flat and the run bar track has its edge; 2663 pixels over 24 (2848 in all).

## R1 on the head, 2026-12-09 (`fable` code head 6c34579)

Nothing red on any branch.
- `fable`: `ci` and `browsers` (Firefox, WebKit) success on 6c34579; `openxml` success on 57e07c0 (the last `src` change); `perf` skipped. The heads after 6c34579 are notes only (`ci` on 24bcff4 was running).
- `fable-review` `ci` 402df57, `fable-scope` `ci` 00ca42c, `fable-writer` `ci` b88f618, `fable-trunk-handover` `ci` fa938aa: success. `fable-scope`, red on 2026-12-07, is green.
- `browsers` on the lane branches only runs by dispatch: `fable-scope` 26586c5 (2026-12-03), `fable-writer` 00f1346 and `fable-trunk-handover` d9be7a1 (2026-12-08), all success and older than their heads.
- `main` (bf555ca) and `beta` (6d2783e) have no runs: the workflows trigger on `fable` and `fable-*` only.

## R3: `FINAL-GATE.md` against the repo, 2026-12-09 (code head 6c34579)

38 rows: 30 confirmed, 3 wrong, 5 cannot check. I read this file in B5 on b52a19f; new to me now: what moved after it (the `3246dda` evidence lines, `docs/decisions.md` entry 36, the README lines) and T-LIC-4, which I missed in B5.

Wrong:
- "The MIT licence is in the tree": "T-LIC-1 to T-LIC-3 ... No test reads the README section". `licence.test.js` also has T-LIC-4 (since `a9b8ef1`), which reads the README License section.
- "F4: the storage allowlist is updated with the README": "`README.md` line 282". The sentence is on line 285 (and the README is about to change).
- "README, `docs/decisions.md` and PROGRESS.md are updated": "35 entries". There are 36.

Cannot check: the slice by hand (the person's); "every new test was shown to fail" (recorded per lane); the three Excel rows (F3 modes, F5 list closed, section 10 opens in real Excel), the person's reports of 2026-11-24 and 2026-12-05, which the rows quote correctly against `docs/observations.md`.

What I ran: every file named in backticks exists but `RESULTS.csv` (the person's, not returned, as the row says); the 7 spec counts (parity 18, intake 6, responsive 2 plus the layout checks at 3 widths, batch50 2, cancel 6, recipe-drop 9, memory 3); all 9 cited CI run numbers (success, same head); `package.json` against `9afea2a` is the licence line and two test scripts, no dependency; `NATIVE_CONTROL_DEBT` 0 and T-LINT-23; `fable-native-controls.spec.js` has no skip; `DECIDED.md` rows 12 and 29; `PROGRESS.md` ends 2026-12-03; `performance.md` has 500 files in 1,277 ms.

The gate's whole-suite evidence stops at `0ba31c1`. On the code head 6c34579: lint 0 findings; unit 2468 tests, 2461 pass, 0 fail, 7 skipped; `ci` and `browsers` success.
