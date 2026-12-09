# Notes: scope

## State
Updated: 2026-12-07 at WIP, see the next commit
Milestone: S1 to S13 and S15 done and handed back; S16 in progress, not handed back (its status is in the section "S16 status at the stop"); S14 is agent beta's
Last green commit on my branch: 00ca42c (CI green). Since then: merge 8848102 of origin/fable, then the WIP commit (S16 folded tests, the `warned` kind; one coverage assertion red)
Next action: (1) a fresh chat asks the user for a GitHub token (AGENTS.md rule 4) and keeps it in a file outside the repo, never in a commit or note; (2) `git fetch origin`, `git merge origin/fable`, read the integrator's State and the new lines of `MESSAGES-scope.md`; (3) in `tests/unit/batch-transform-generated.test.js` the coverage test asserts `macros damaged >= 12`, the run gives 11: lower it to 10, or raise `GEN16` to 80, and check `warned >= 3` once it runs; (4) run lint, `tests/unit/batch-resolve-unreadable.test.js`, `tests/unit/batch-resolve-unreadable-matrix.test.js`, the generated test and the full unit suite; commit; push; `node scripts/handover-check.mjs scope`; then hand S16 back with requests S16-1 to S16-4 (already in `MESSAGES-scope.md`)
Blocked on: nothing in the repo; the token used in this session returned 200 at the start of 2026-12-07, but a fresh chat's sandbox may not have it
Uncommitted work: none after the WIP commit
## Milestones (docs/fable/lanes/scope.md)

| Id | Commit | How it was checked |
|---|---|---|
| Queue 1 to 5 | `b01773e`, `63eb47a` | `node tests/lint/run.js` 0 findings; `npm run test:unit`; `check-ownership` clean but for the two lines of `index.js`; merged by the integrator |
| S1 sheet-write trust gate | `940a3b8` | `node --test tests/unit/sheet-selfcheck.test.js` 32 pass. Writer's `repro-sheet-gap.mjs` accepts 9 of 9 tampered outputs on `origin/fable` and rejects 9 of 9 here. The old rule (counts stripped first, `numFmts` always counted) fails the numFmts cases with `write.selfcheck: check.part xl/styles.xml`. Mutation run of `save.js`, `add-sheets.js`, `names.js`: 105 mutants, all in the new code killed, 8 survivors in older code; 13 string-level breaks all killed. The two naming tests that asserted the code point cut now assert the unit cut, as S1 names |
| S2 corpus | `1ab7281` | `node --test tests/unit/batch-transform-corpus.test.js` 29 pass in about 6 s. 15 workbooks, 52 runs. Breaks that fail it: a row cut off the sheet writer, a column cut off, null written as 0, `xml:space` dropped, the 31 unit cut widened, `verified` forced false. No defect found in Scope's files |
| S3 resolve properties | `bf86af4` (squashed into `fable` as `faff499`) | `node --test tests/unit/batch-resolve-properties.test.js`, 500 seeded cases from base seed 20261128 (the seed is in any failure message). 23 breaks in `resolve.js`, `scope.js`, `tokens.js` each fail it: path order, unit and file counts, skipped, refused files, orphan pins, pins, template tokens, default names, unit indexes, hidden, non-empty, header, last position, exclude case, glob case, pin case, sheet order, table order, `{file.folder}`, folder, base name. Its two `todo` defects were fixed by the integrator |
| S4 scale | `0c3546a` | `node --test tests/unit/batch-scale.test.js` 4 pass in about 17 s: 300 workbooks, 1,200 units (1,140 changed, 60 skipped), stop after 120 files, repeated run identical, memory within 10% plus 4 MiB, three runs of the memory test stable. Breaks that fail it: skipped units reported as changed, files ordered by id, `verified` forced false |
| S4 follow-up: `.xlsx` on a new-file name (DECIDED 14) | `25993ea` | `node --test tests/unit/batch-scope.test.js tests/unit/batch-resolve-properties.test.js`. Six breaks fail the property test (no extension, case-sensitive, all modes, `.xlsm` kept, extension anywhere, any extension kept) and the first five fail the deterministic test. The property test no longer ends its templates in `.xlsx` and generates `.XLSX`, `.Xlsx`, `.xlsm`, `.xlsx.bak`, `.xls`, a bare dot and `xlsx` |
| S5 hand back | `6f84630` | this file; `check-ownership` flags only `batch-scale.test.js` (request 6) |
| S6 deadline between units and the name-taken reason | `d9f1e73` | `node --test tests/unit/batch-transform-deadline.test.js` 15 pass (new file, new sheet, combined; deadline after unit 0, 1 and 3 of 4; a deadline that never fires; name taken in new sheet and combined). Breaks that fail it: the pass-through in `executeTransform`, the check in `runFileUnits`, the not-started rows, the code, the message, the slice, the order, the flag, the status, and removing `shouldStop` from the line in `index.js`. Lint 0, unit 1986 tests with 0 failures, `check-ownership` all owned |
| S7 claims table | docs only, after `d9f1e73` | the section "Claims in the decisions text (S7)" below: 52 sentences, each with a test or a source line; every cited test title exists in its file and every source line was located by search |
| S8 definition of done on the Transform path | `4997fd8` | the section "S8" below: the nine-row table. `node --test tests/unit/batch-transform-done.test.js tests/unit/export-beta-parity.test.js` 21 pass in about 15 s. Breaks that fail them: pins ignored, files in reverse order, hidden sheets kept, default name changed, `verified` forced false, the clock ignored, the unit rows without a pattern, the skipped verdict, the deadline pass-through and its message, the worker's two error handlers, and four breaks of the single-file save (refresh default, module edits, query edits, signature flag) |
| S9 independent check of R1 to R4, read of tip.js and choice.js | docs only, after `874da4f` | the section "S9" below: 15 breaks in a scratch copy, one line per assertion, six requests S9-1 to S9-6 |

Unit on `4997fd8`: 2007 tests, 2001 pass, 0 fail, 5 skipped, 1 todo (Writer's second pack kit). CI was green on `940a3b8`, `1ab7281`, `bf86af4`, `0c3546a`, `6f84630`, `25993ea`, `d9f1e73` and `ae42f3c`.

## S8: the definition of done (plan section 10) on the Transform path

The set: `buildFiftyFiles(encryptedBytes)` in `tests/fixtures/generators/worked-example.js`, 50 files in `batch/`: 46 readable workbooks with mixed sheets (20 with `Data` and `Notes`; 8 with `Data` only; 8 with `Data`, `Extra` that lacks the `Qty` column, and `Tail`; 6 with `Data` and a hidden sheet `DataHidden`; 4 with `Summary` and `Q1`), and 4 that cannot be read (encrypted, `.xls`, not a zip, a truncated zip). One scope rule (sheets named `Data*`) and three pins, `FIFTY_PINS`: `a05` to `Notes`, `c30` to `Extra` and `Tail`, `e44` to `Summary`. Expected by construction, not by the code under test: 43 files with units, 44 units (42 files with one, 1 with two), 3 files with no match, 4 refused; 43 changed, 1 skipped for the missing column; 51 report rows. Preview note: `43 would change · 4 skipped · 4 refused`.

| # | Row of section 10 | Proof on a real engine in CI today | Proof added in S8 (node, `batch-transform-done.test.js` unless named) | Left for another owner |
|---|---|---|---|---|
| 1 | 50 files, mixed sheets, one rule and three pins, previewed correctly before it runs | `fable-worked-example.spec.js` (10 workbooks and 2 `.xls`). `fable-batch50.spec.js` uses inject, replace and align only, so for Transform at 50: none | `done 1`: the plan equals the oracle above: summary, groups, every file once in path order, every unit and output name, skipped files and codes, the pin replacing the rule, the hidden sheet left out | R1 delivered in `e5673b5`: `fable-transform50.spec.js` |
| 2 | Preview equals Run | `fable-transform.spec.js`: in new file, new sheet and combined the Get download is exactly what the Preview hashed (small sets) | `done 2` in all three modes: each planned unit is a report row with the planned name; the worker's Preview run (`runFilePlan` with `dryRun`) gives the rows, names, hashes and sheet parts that the Get run then releases | R1 delivered in `e5673b5`: `fable-transform50.spec.js` |
| 3 | The run is byte-exact | the same spec's hash equality | `done 3` in all three modes: the same set, recipe and clock release the same bytes twice (every output, the combined workbook, the released paths); another clock changes them | R1 delivered in `e5673b5`: `fable-transform50.spec.js` |
| 4 | Every output verifies against its input | `fable-transform*.spec.js` read-back on small sets | `done 4` for new file, new sheet and combined: cells equal the values the set was built with, the sheets that were in a copy are unchanged, no input byte changes; S1 `verify` checks and the S2 corpus | none |
| 5 | The report accounts for all 50 files and every unit | `fable-worked-example.spec.js` (12 files) | `done 5`: 51 rows for 50 files, in oracle order, unique unit keys, hashes equal the outputs', reasons in words for every row that is not changed; `batch-scale.test.js` at 300 files | none |
| 6 | The queue survives bad files | `fable-failures.spec.js` on the real pool, with inject recipes only: for Transform, none | `done 6`: the 4 unreadable files are refused with their own codes and the other 46 plan and run as if absent; a file damaged after it was indexed (truncated, or garbage sheet XML) gives failed rows with `file.notWorkbook` and `xml.parse` from `runFilePlan` and the other 41 files give results identical to a clean run | R2 delivered in `e5673b5`: `fable-failures.spec.js` |
| 7 | Cancel leaves no partial file | `fable-cancel.spec.js` on the real pool, inject recipes only: for Transform, none | `done 7`: a deadline in the middle of a two-unit file lands the finished unit, fails the next with `m.timeout` and releases nothing half written; S6 `batch-transform-deadline.test.js`; `batch-scale.test.js` stops after 120 files with one in flight | R3 delivered in `c639259`: `fable-cancel.spec.js` |
| 8 | Memory returns to baseline | `fable-memory.spec.js` in the browser, inject recipes only: for Transform, none | `done 8`: main-thread memory within 10% over repeated 50-file runs; `batch-scale.test.js` at 300 files | R4 delivered in `c639259`: `fable-memory.spec.js` |
| 9 | A single file does what it did in beta as far as the Transform path reaches it | `fable-parity.spec.js` (UI) | `export-beta-parity.test.js`: 44 saves of 14 workbooks (no edit, refresh off, a query replaced, a module edited; plain, macro and signed) at a fixed clock are byte-identical to the hashes beta's own code (`49dc4ce`) gave; plus `batch-save.test.js` and T-B-06 | none |

How the beta hashes were made: a detached worktree of `origin/beta`, a script that replaces `Date` with a class fixed at 2026-11-14T10:00:00Z, opens each fixture, calls `buildWorkbook(wb, { acknowledgeSignature: true, ...options })` and prints the sha256 of the bytes; the same script run on `fable-scope` printed the same 44 values (`diff` empty), and run on the newer `origin/beta` `ed26e50` (tag `v0.6.0-beta`, checked 2026-11-30) it printed the same 44 values again, so the golden holds for both beta releases. The test recomputes them with the current code and compares.

Requests for the ui lane (real engine, CI), each reusing the set above:

- R1: a spec `tests/e2e/fable-transform50.spec.js`. Load `buildFiftyFiles(encryptedBytes)` (the `encrypted.xlsx` fixture) into the app, set the recipe Transform, scope sheets named `Data*`, the query `CLEAN_SALES_M`, the three pins of `FIFTY_PINS`. Expect the Preview to say 43 files and 44 units (42 with one unit and 1 with two) and `43 would change · 4 skipped · 4 refused`; Get gives 43 workbooks named `<file>__<unit>.xlsx` in the zip's `batch/` folder and a report of 51 rows; every released file hashes as the Preview said; a second Get gives the same hashes.
- R2: a case in `fable-failures.spec.js` with the same Transform recipe and a file damaged after it was indexed (drop the file's bytes to the first 150, or replace `sheet1.xml` with `<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>`): expect that file's row `failed` with `file.notWorkbook` or `xml.parse`, the other files released, the report complete.
- R3: a case in `fable-cancel.spec.js` with the same Transform recipe over the 50 files: Cancel in the middle gives the stopped state, the cancel flag within 1,000 ms, no worker left, no output for any file that did not finish, and a `cancelled` row per unit of each such file.
- R4: a case in `fable-memory.spec.js` with the same Transform recipe: five Previews and Gets, heap within 10% of the baseline after the warm-up.

## S9: an independent check of R1 to R4, and a read of tip.js and choice.js

How it was run: a scratch copy of the merged tree (never committed), `npx playwright test --project=chromium` against `fable-transform50`, the fifty case of `fable-failures`, the two Transform cases of `fable-cancel` and the Transform case of `fable-memory`, one break at a time, file restored after each. A browser exists in the workspace under `/opt/pw-browsers` as revision 1243; Playwright 1.56 wants 1194, so a scratch folder with `chromium_headless_shell-1194/chrome-linux/headless_shell` linked to the 1243 binary (and `INSTALLATION_COMPLETE`) plus `PLAYWRIGHT_BROWSERS_PATH` pointing at it makes the repo's own config run. Baseline on `874da4f`: all five specs pass.

### The breaks (what I broke, which assertion failed first)

| Break | File | Failed first | Others that failed |
|---|---|---|---|
| B1 units run in reverse order | `execute/units.js` | R1 line 45 | none |
| B2 a released file differs from the previewed hash | `app/outputs.js` | R1 line 60 | R3 Get line 235 |
| B3 a report row dropped in `reportRows` | `app/outputs.js` | R1 line 37 | R2 185, R3 Preview 175, R3 Get 228 |
| B3b a row dropped only from `report.csv` | `app/outputs.js` | R1 line 71 | R2 198 |
| B4 `new_hash` of a changed row wrong | `execute/transform.js` | R1 line 79 | none |
| B5 a refused file planned as a normal file | `resolve/resolve.js` | R1 line 37 | R2 187, R3 Preview 175, R3 Get 227 |
| B6 a `cancelled` row turned into `failed` | `app/outputs.js` | R3 Get line 224 | none |
| B7 the worker stop removed from Cancel (`pool.cancel('all')`) | `app/plan-run.js` | R3 Preview line 165 | R3 Get passes (request S9-1) |
| B8a every Get's whole result kept | `app/plan-run.js` | R4 (1.105 at round 2) | none |
| B8b every Get's report rows kept | `app/plan-run.js` | not caught at 4 rounds (1.083) | request S9-2 |
| B9 the three pins dropped | `resolve/resolve.js` | R1 line 36 | R2 185, R3 Preview 175, R3 Get 191 |
| B10 `verified` false on a changed row | `execute/transform.js` | R1 line 74 | R2 203 |
| B11 the real clock in the output files instead of the frozen one | `execute/transform.js` | R1 line 58 | R2 191, R3 Get 234 |
| B12 hidden sheets in scope | `resolve/scope.js` | R1 line 36 | R2 185, R3 Preview 175, R3 Get 191 |
| B13 the frozen clock ignored (a fixed date) | `execute/transform.js` | R1 line 96 only | none |

Every break but B7 (on R3 Get) and B8b is failed by at least one spec. B1, B4, B6 and B13 are each failed by one assertion only, so those four assertions carry their fault alone.

### One line per assertion

R1 `fable-transform50.spec.js`:
- 26 to 30 (50 files, 46 ready): catches nothing in Scope's engine; it guards the fixture and the indexer.
- 36 (notes: 44 units across 43 files): B9, B12.
- 37 (43 would change, 4 skipped, 4 refused): B3, B5.
- 40 to 43 (51 rows, 44 unit rows, 43 changed): B3.
- 44 (c30 `Extra` skipped with `skip.missingColumn`): no break of mine reached it; it would catch the missing-column mapping in `describe`.
- 45 (unit order and names of a05, c30, e44): B1.
- 46 (no `DataHidden` unit): B12 reaches it only after 36 fails; alone it catches hidden sheets in scope.
- 47 (three `skip.noMatchingUnit` file rows): not reached by a break.
- 48 (four refused codes): B5 fails 37 first; alone it catches a wrong refusal code.
- 50 to 51 (held output names): not reached.
- 54 to 59 (released set, nothing refused or skipped released): B11.
- 60 (each released hash equals the previewed hash): B2.
- 62 to 66 (each released workbook opens and its first sheet equals the expected grid): not reached; it is the only check of cell values through the real worker, the unit corpus holds the same values.
- 68 to 77 (report: 51 rows, 43/4/4, `verified` yes, unique file and unit, output paths): B3b at 71, B10 at 74.
- 79 (report `new_hash` equals the zip bytes): B4.
- 81 to 93 (same clock twice gives the same bytes): B11 fails earlier at 58; the assertion on its own was not isolated.
- 96 (a later clock gives different bytes for every file): B13, and nothing else.
- 98 (no console problems): not reached.

R2 `fable-failures.spec.js`, Transform at fifty:
- clean run has no `failed` row: baseline guard.
- 183 and 184 (`file.notWorkbook` for the truncated file, `xml.parse` for the damaged sheet): not reached; they catch a wrong code on the per-file failure path.
- 185 (51 rows): B3, B9, B12.
- 187 (41/4/4/2): B5.
- 191 (released set equals the clean run minus the two failed files, with equal hashes): B11.
- 198 (report has 51 rows): B3b.
- 203 (changed rows `verified` yes): B10.
- the `doneWithFailures` state and the reason length: not reached.

R3 `fable-cancel.spec.js`, Transform:
- Preview, 165 (queue empty at once after Cancel): B7, and only this test catches B7.
- Preview, 175 and the 43 outputs after a new Preview: B3, B5, B9, B12.
- Preview, ready within 1,000 ms, preview null, no matrix, pool drained after 1.5 s: not reached.
- Get, 191 (43 previewed outputs): B9, B12.
- Get, 224 (44 `cancelled` rows with `pool.cancelled`): B6.
- Get, 227 and 228 (skipped codes, 4 refused): B5, B3.
- Get, 234 and 235 (43 released, hashes equal the previewed ones): B11, B2.
- Get, `{ cancelled: true, written: 0 }`, no download, no file opened and left open, the "Stopped. Nothing was written." note: not reached; a Get that ignores Cancel and writes would be the break for it.

R4 `fable-memory.spec.js`, Transform:
- heap within 1.1 times the baseline after each of four rounds: B8a; B8b passes (request S9-2).
- no held preview, pool idle, nothing in flight, nothing leased: not reached.

### Findings as exact requests

S9-1 (R3 Get, `tests/e2e/fable-cancel.spec.js`, the integrator's): B7 passes the Get case because the Get promise settles only when the pool has drained by itself, about 1.2 s for fifty files, inside the 1,500 ms limit. Add `expect((await poolStats(page)).queued).toBe(0)` straight after `await page.waitForFunction(() => window.__quoin.set.state === 'ready')` and before `await window.__get`. Checked: clean gives queued 0; with B7 it gives running 1 and queued 40 (41 queued and 1 running at the moment of Cancel).

S9-2 (R4, `tests/e2e/fable-memory.spec.js`): the ratio of heap to baseline in a clean run is 1.029, 1.046, 1.051, 1.064 over four rounds and 1.093 at round 10, so 6.4% of the 10% allowance is gone without a leak. Keeping only the report rows of every Get gives 1.083 at round 4 and 1.131 at round 10. Request: four warm-up runs before the baseline, six measured rounds, and `expect(heaps.at(-1)).toBeLessThanOrEqual(baseline * 1.04)`. From my numbers a clean run ends at +2.7% over that baseline and the row leak at +4.9%, so the margin is thin; run it ten times before keeping 1.04.

S9-3 (`src/ui/tip.js`, ui lane): a tip dismissed with Escape comes back without the pointer leaving the trigger. Sequence: a button with `data-tip` holding two child elements; point at the first; wait 450 ms; Escape; move the pointer onto the second child; the tip shows again after 450 ms. Cause: `hide` clears `anchor`, so `el === anchor` in `onOver` is false for the sibling. Needed: remember the dismissed trigger and ignore it until `pointerout` leaves it or focus leaves it. WCAG 1.4.13, dismissible.

S9-4 (`src/ui/tip.js`): a tip stays on screen when its trigger is removed from the DOM (checked: still there 1.5 s later), because no `pointerout` is sent for a removed node. Needed: hide when `anchor.isConnected` is false; test: show the tip, remove the trigger, expect no `#quoin-tip` within 300 ms. WCAG 1.4.13, persistent only while the information is valid.

S9-5 (`src/ui/choice.js`): Alt+ArrowUp with the list open should select the active option and close (select-only combobox). Sequence: focus the control, ArrowDown, ArrowDown, Alt+ArrowUp; the value stays at the first option and `aria-expanded` stays true.

S9-6 (`src/ui/choice.js`, for the owner to decide): pressing outside with an option highlighted closes the list and keeps the old value, with no `change`. The Authoring Practices example commits the highlighted option on blur. Sequence: focus, ArrowDown three times, click the page background; value unchanged. If it is on purpose, write it into the ui lane's notes.

Read and found as the pattern asks: Down, Up and Alt+Down open without changing the value; Home, End, PageUp and PageDown move (and open when closed); Enter and Space select and close; Escape closes, keeps the value and stops the dialog's own cancel; Tab commits the active option; type-ahead with repeated-letter cycling; `aria-expanded`, `aria-activedescendant`, `aria-selected`. The combobox button's own name is its current value (`combobox: Alpha`); both callers (`dialogs.js`, `print-preview.js`) add a `<label for>`, so it is named there. For `tip.js`: the tip is hoverable (`.tooltip.tip` has `pointer-events: auto`); I did not test crossing the 6 px gap against the 150 ms hide timer with a slow pointer, and `aria-describedby` is set when the tip shows (no screen reader was used).

## W4 requests from the Writer (2026-12-03)

Request 1 and request 2 of the Writer's W4 review (`MESSAGES-writer.md`) are done in node, test first (five tests failed before, all pass after; each guard was broken once and the test named below failed, then restored).

| Change | File | Test | Broken to show it fails |
|---|---|---|---|
| a table with an unpaired UTF-16 half in a cell or header is `refused.cellInvalid` | `execute/transform.js`, `hasLoneSurrogate` in `core/sheet/grid.js` | `batch-transform.test.js` (three tables, newFile) | the regex widened to every surrogate: the pair test fails |
| a half in a sheet name becomes `_`, a pair is kept | `core/sheet/names.js` | `batch-naming.test.js`, `batch-transform.test.js` (newSheet gives `a_b`, `a_b-2`) | the replace removed: both fail |
| the sheet writer refuses an over-limit table itself (columns and rows `refused.tooLarge`, 32768 characters `refused.cellTooLong`, a half `write.selfcheck`) and no longer cuts | `core/sheet/sheet-xml.js` | `sheet-add.test.js` (five cases, through `addSheetsToPackage` and `applyChangeSet`, and the largest sizes written) | the limit made `>=`: the largest-sizes test fails |

Two tests that made the read-back fail with a lone surrogate (`verify.readBack` in new file and combined) now hand `executeTransform` a wrong file through the new optional hooks `writeFile` and `writeSheet`; broken `readsBack` fails both. The string `refused.cellInvalid` is for the integrator (MESSAGES-scope.md, PROGRESS-scope.md); lint rule T-LINT-15 is why the core still throws `write.selfcheck` for the half. Not mine and left alone: the Writer's script still flags L7 (a half in a sheet name) because it expects a refusal; the batch path changes a bad name instead (L7 is written as `a_b`), so the script's expectation is the one to change.

## S10: line endings in the core's own checks, and the words of the vba refusals (2026-12-03)

### (1) The module line-ending fault

`completeChangeSet` in `core/save.js` now builds the one change set that both the writer and the self-check see: a module text is `splitLines(text).join('\n')` (the reader's own view of it) and a query text is `normalizeQueryText(toViewText(text))` (LF, trimmed). `changedVbaEdits` compares with the same view, so a module text that differs from the module only by its line endings is no edit. The Writer's `todo` test "a module text with Windows line endings given straight to the core is written" in `batch-writer-corpus.test.js` now passes (it reports `ok ... # TODO`): **Writer can remove its `todo` marker.**

### (2) Every comparison, probed before the fix and after

All probes go through `applyChangeSet` on `xw_macro01.xlsm` (modules) and `pq_simple.xlsx` (queries). Tests are in `save-safety.test.js`, `batch-naming.test.js` and `sheet-add.test.js`; the six that cover a fix failed before it and pass after.

| Comparison | Variants probed | Before | After |
|---|---|---|---|
| `selfCheck`, module added (`got.model.visible !== want.text`) | CRLF, lone CR, a mix of all three | refused `write.selfcheck` (`check.vba`) after writing | written, reads back as the same lines |
| same, LF with and without a trailing newline | | written | written (a trailing newline is kept, not trimmed) |
| same, a byte order mark | | refused `vba.codepage` by name before anything is written | unchanged |
| `selfCheck`, module replaced | CRLF, lone CR | refused `write.selfcheck`; the writer split the text on `\n` only, so the CR characters stayed inside the lines (CRLF gave `CR CR LF` in the file, a blank line on reading) | written, reads back as the same lines |
| `changedVbaEdits` (`view !== m.model.visible`) | the module's own text with CRLF or CR | counted as an edit | no edit |
| `selfCheck`, query added or replaced (`got.original !== want.text`) | CRLF, lone CR, a trailing newline, blank lines at both edges, a byte order mark | each refused `write.selfcheck` (`check.query`) | written, reads back as the trimmed LF text (a byte order mark is trimmed because `\s` matches U+FEFF in `normalizeQueryText`) |
| `verifyVbaProject` (`vba/writeback.js`, not Scope's) | CRLF, CR | already normalises `\r\n?` | no change; covered by the module tests |
| `verifyAddedSheets` and `validateNames`, sheet names | a name in NFC, in NFD, both in one call | NFC and NFD each written and read back equal (no failing comparison); both together were two sheets that look the same | names that differ only by Unicode normalisation or case are one name: `nameKey` (NFC, then lower case) in `NameBook` and `validateNames`; the second one gets `-2`, the core refuses a duplicate with a `TypeError` |
| `partTexts`, `insertions` and the untouched-part comparisons in `selfCheck` | | the texts are built by the core from the package, not from a caller's text | no test; reasoned, not probed |

Whether Excel treats an NFC and an NFD name as the same sheet name I could not check here; the change is defensive and costs at most a suffix. It belongs to the Excel pack. Observed and left alone: `sanitizeFileName` turns a combining mark in an output file name into `_` (`Cafe` plus U+0301 gives `Cafe_.xlsx`), so a decomposed accent never reaches a file name.

The sheet writer now throws `refused.cellInvalid` for an unpaired UTF-16 half (the string is in `strings.js`), where it threw `write.selfcheck` before.

### (3) The `reason` of a `vba.*` refusal row

A row for a module text a macro cannot hold carries `verdict` `refused`, `reason_code` the code and `reason` the text `line:col` of the first problem, nothing else. It is built in `src/batch/execute/changes.js`, function `invalidText` (the `reason` template literal), from `validateModuleText` in `src/core/vba/validate.js`. Line and column are 1-based, columns count UTF-16 units. The first problem is the first line that has any, and within one line the order is: `vba.nul`, `vba.surrogate`, `vba.encoding` (the first character only), `vba.lineLength`, `vba.attribute`; `vba.tooLarge` is the row only when no line has a problem. Examples are the rows the engine gave for a module add on `mixed.xlsm` (code page 1252).

| Code | Exact `reason` | Built in | Example | What `strings.js` needs that the row does not carry |
|---|---|---|---|---|
| `vba.encoding` | `line:col` of the first character the code page cannot hold | `validate.js` line 41 | `x = "Ā"` on line 2 gives `2:6` | `{char}` (the character at that line and column of the text) and `{cp}` (the project's code page, 1252 here); `row-words.js` already has `vba.encoding.row` without them |
| `vba.nul` | `line:col` of the first NUL | `validate.js` line 35 | `2:6` | nothing beyond `{line}` and `{col}` |
| `vba.surrogate` | `line:col` of the first unpaired half | `validate.js` line 37 | `2:6` | nothing beyond `{line}` and `{col}` |
| `vba.lineLength` | `line:1024`: the column is always the first one past the 1023 allowed | `validate.js` line 46 | a 1036-character line 2 gives `2:1024` | `{n}` (the line's length) and `{max}` (1023, `maxVbaLineChars` in `core/limits.js`) |
| `vba.tooLarge` | always `1:1` | `validate.js` line 49 | a 4.3 MB module gives `1:1` | `{max}` (4194304, `maxModuleBytes`); no line or column means anything here |
| `vba.attribute` | `line:1`: the column is always 1 | `validate.js` line 47 | `Attribute` on line 1 gives `1:1`, on line 2 `2:1` | nothing beyond `{line}` |
| `vba.codepage` | no engine row carries it | `vba/codepages.js` lines 81, 93, 106 (`code page N is not supported`, `character X cannot be saved in code page N`, detail the code page) | none produced | the editor path (`app/main.js` line 886) passes `{cp}` from the error's `part`; `validate.js` finds the same character first as `vba.encoding`, so a row never reaches it |

The limits are fixed (`DEFAULT_LIMITS`), so `row-words` can state 1023 and 4194304 without the row carrying them; for `{char}` and `{cp}` it needs either the module text and project at hand or the row to carry them, which is the integrator's decision.

## S11: every reason code the app can show, from throw to words (2026-12-04)

How it was done: every code a file under `src/` can put in a `QuoinError` or a row's `reason_code` was listed by a scan of the source (115 literal codes plus the ones built from `REFUSAL_CODES`, `e.code`, `run.error.code` and `fp.skipped.code`), compared with `ERRORS` in `strings.js`, and each code of the families I was given (`file`, `zip`, `xml`, `m`, `pool`, `refused`, `skip`, `unit`, `write`) was pushed through the public path to a report row: `indexWorkbook`, `resolvePlan`, `executeFile` or `executeTransform`, `reportRows` (which runs `reasonWords`). What a person reads is the row's `reason` column. Damage that appears after indexing was made by rebuilding the workbook's zip with `rawZip` and patching one entry. The new tests are in `tests/unit/batch-transform-words.test.js` (12 tests).

Command: `node --test tests/unit/batch-transform-words.test.js`; result on this commit: 12 pass, 0 fail; `node tests/lint/run.js`: 0 findings; unit: all pass; `check-ownership lane scope`: all owned.

Breaks: for each of the 39 codes whose words the tests check through `ERRORS`, I deleted that code's entry from `ERRORS` and ran the file: every one failed (`file.unsupportedExtension`, `file.lockFile`, `file.xls`, `file.xlsb`, `file.ods`, `file.strict`, `file.encrypted`, `file.notWorkbook`, `file.tooLarge`, `zip.crc`, `zip.size`, `zip.range`, `zip.local`, `zip.inflate`, `zip.method`, `zip.duplicate`, `zip.name`, `zip.central`, `zip.zip64`, `zip.encrypted`, `xml.parse`, `xml.doctype`, `unit.notTable`, `unit.binding`, `unit.nameCollision`, `unit.missing`, `m.depth`, `refused.inPlaceHeld`, `refused.excelComputeHeld`, `refused.cellTooLong`, `refused.tooLarge`, `refused.cellInvalid`, `skip.noMatchingUnit`, `skip.notApplicable`, `pool.cancelled`, `pool.failed`, `verify.readBack`, `write.selfcheck`, and `write.verify`). The words a row takes from the query engine itself (`unit.parse`, `unit.error`, `skip.missingColumn`) are pinned as exact text, and the `m.rows` sentence is pinned too. `strings.js` was restored after each break.

### One defect found and fixed in my own file

A unit stopped by the row limit (`more.limits.maxRows`) was a row whose `reason` read `[object Object]`: `failureReason` in `execute/transform.js` turned the stop's detail object into text. It now reads "The result has more than 5 rows, the most one unit may hold. Filter the table or raise the row limit in the recipe." (the row limit of the recipe, with thousands separators). The test failed on the old text and passes on the new one.

### The table

Where: "row" is a report row or the result matrix (through `reasonWords`), "editor" is the single-file path (through `errorMessage`). `batch-transform-words` is the file named above; the number is the test's place in it.

| Code | Thrown at | Words a person reads | Where | Test and result |
|---|---|---|---|---|
| `file.encrypted` | `core/workbook.js:33` | This workbook is encrypted. Remove the password in Excel first. | row, editor | batch-transform-words #1: tested |
| `file.lockFile` | `batch/index/refusal.js:3`, `batch/index/file-index.js:61` | Skipped. This is an Excel lock file. | row | batch-transform-words #1: tested |
| `file.notWorkbook` | `core/workbook.js:31`, `core/workbook.js:35`, `core/workbook.js:41` | This is not an Excel workbook. | row, editor | batch-transform-words #1 (and every damaged file at indexing, request S11-2): tested; words misleading for a damaged file |
| `file.ods` | `core/workbook.js:53` | OpenDocument spreadsheets are not supported. | row, editor | batch-transform-words #1: tested |
| `file.strict` | `core/workbook.js:64` | Strict Open XML workbooks are not supported. | row, editor | batch-transform-words #1: tested |
| `file.tooLarge` | `core/workbook.js:39` | This file is larger than 200 MB. | row, editor | batch-transform-words #2: tested; words wrong for a file that expands past the limits (S11-1) |
| `file.unsupportedExtension` | `batch/index/refusal.js:3`, `batch/index/file-index.js:62` | Skipped. Quoin opens .xlsx, .xlsm, .xltx and .xltm files. | row | batch-transform-words #1: tested |
| `file.xls` | `core/workbook.js:34` | Legacy .xls files are not supported. Save as .xlsx or .xlsm in Excel. | row, editor | batch-transform-words #1: tested |
| `file.xlsb` | `core/workbook.js:50` | Binary workbooks (.xlsb) are not supported. | row, editor | batch-transform-words #1: tested |
| `m.depth` | `batch/execute/replace.js:87`, `core/m/engine.js:163`, `core/m/engine.js:226` | Stopped: recursion is too deep. | row, editor | batch-transform-words #6: tested |
| `m.needBinding` | `core/m/runtime.js:14` | (none) | none | none: internal stop signal, retried by the runtime and turned into `unit.binding`; never a row code |
| `m.parse` | `core/pq/members.js:298` | {message} | editor | none: editor only (`workspace.js` 718, 809, 886); a batch row says `unit.parse` |
| `m.rows` | `app/workspace.js:822`, `core/m/eval.js:447` | Stopped at {n} rows. | row (engine sentence), editor | batch-transform-words #6: tested; the row said `[object Object]` before S11 (fixed in `transform.js`) |
| `m.timeout` | `app/runner.js:55`, `app/runner.js:88`, `app/collect-run.js:27` | Stopped after {s} s. | row, editor | pool-timeout.test.js (checks `reasonWords`): tested before S11 |
| `pool.cancelled` | `app/outputs.js:70` | Cancelled. No output was written for this file. | row | batch-transform-words #9: tested |
| `pool.failed` | `app/collect-run.js:27` | The worker stopped while it handled this file. Nothing was written for it. | row | batch-transform-words #9 (the row built with `failedResult`; the plan-run.js throw site is the worker pool, reached by the cancel specs only): tested; words say "worker" (S11-5) |
| `refused.cellInvalid` | `core/sheet/sheet-xml.js:18` | A cell or a column name holds text that a sheet cannot store. Nothing was written. | row, editor | batch-transform-words #8: tested |
| `refused.cellTooLong` | `core/sheet/sheet-xml.js:17` | A cell holds more text than a sheet cell can. Nothing was written. | row, editor | batch-transform-words #8: tested |
| `refused.duplicate` | `batch/execute/changes.js:245` | The recipe targets the same query or module twice in this file. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.excelComputeHeld` | `batch/execute/transform.js:95` | Letting Excel compute on open is not released yet. Nothing was written. | row | batch-transform-words #8: tested |
| `refused.exists` | `batch/execute/changes.js:57`, `batch/execute/changes.js:85`, `batch/execute/changes.js:161` | This name is already used in the file. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.inPlaceHeld` | `batch/execute/transform.js:95` | Writing in place is not released yet. Nothing was written. | row | batch-transform-words #8: tested |
| `refused.loaded` | `core/pq/members.js:176` | This query loads to the workbook, so it cannot be removed. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.moduleKind` | `batch/execute/changes.js:179` | This kind of module is not edited here. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.name` | `batch/execute/changes.js:55`, `batch/execute/changes.js:81`, `batch/execute/changes.js:161` | This name cannot be used. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.noMacros` | `batch/execute/changes.js:132` | This file has no macro project. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.referenced` | `core/pq/members.js:177` | Other queries refer to this name, so it cannot be renamed. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.renameLoaded` | `core/pq/members.js:177` | This query loads to the workbook, so it cannot be renamed. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.tooLarge` | `core/sheet/sheet-xml.js:23` | This table has more rows or columns than a sheet holds. Nothing was written. | row, editor | batch-transform-words #8: tested |
| `refused.unsupported` | `batch/execute/changes.js:253` | Renaming a module is not supported. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `refused.usedBy` | `core/pq/members.js:176` | Other queries use this one, so it cannot be removed. Nothing was changed. | row | Writer's W8 (query and module path): not mine: the writer path |
| `skip.missingColumn` | `batch/execute/transform.js:114` | A column or field this query reads is not in this unit, so it was skipped. The other units are not affected. | row (the engine message) | batch-transform-words #5: tested; the row shows the query engine's own sentence, the strings.js text is not shown |
| `skip.noMatchingUnit` | `batch/resolve/resolve.js:106` | No sheet in this file matches the scope. The file was left as it is. | row | batch-transform-words #9: tested; words say "sheet" for a tables scope too (S11-4) |
| `skip.notApplicable` | `batch/resolve/resolve.js:43`, `batch/execute/collect.js:69`, `batch/execute/changes.js:52` | Nothing in this file matches the recipe. The file was left as it is. | row | batch-transform-words #12: tested |
| `unit.binding` | `batch/execute/units.js:38` | The query needs the source {detail}, which cannot be read in a batch. Nothing was written. | row | batch-transform-words #5: tested |
| `unit.error` | `batch/execute/units.js:33` | The query failed for this unit. Nothing was written. | row (the query's own message) | batch-transform-words #5: tested |
| `unit.missing` | `core/snapshot.js:34`, `core/snapshot.js:35` | The sheet or table {detail} is no longer in the file. Nothing was written for this unit. | row | batch-transform-words #7: tested |
| `unit.missingColumn` | `batch/execute/units.js:32` | A column or field this query reads is not in this unit, so it was skipped. The other units are not affected. | none | none: dead as words: `runUnit` returns it as a status, `transform.js` 114 turns it into `skip.missingColumn`; no row carries it (S11-6) |
| `unit.nameCollision` | `core/snapshot.js:36` | The sheet {detail} has the same name as a table or query in the workbook, so it cannot be read as a source. Nothing was written. | row | batch-transform-words #7: tested |
| `unit.notTable` | `batch/execute/units.js:26` | The query returned a value of kind {detail}, not a table, so there is nothing to write for this unit. | row | batch-transform-words #5: tested |
| `unit.parse` | `batch/execute/units.js:29` | The query could not be parsed for this unit. Nothing was written. | row (the engine message and position) | batch-transform-words #5: tested |
| `write.selfcheck` | `core/save.js:102`, `core/save.js:214`, `core/save.js:215` | The file could not be written safely. Nothing was downloaded. | row, editor | batch-transform-words #10: tested |
| `write.verify` | `app/file-save.js:23` | The saved file did not read back the same as what was written, so it may be damaged. Save it again or download it instead. | editor | batch-transform-words #11 (the picker throws; the glue in `main.js` 886 is not reachable from node): tested |
| `xml.doctype` | `core/xml.js:31` | This file contains XML features Quoin does not open. | row at run time, editor | batch-transform-words #4: tested; no step to take in the words (S11-3) |
| `xml.edit` | `core/xml.js:269` | A part of the workbook could not be edited safely. Nothing was changed. | none | none: dead by construction: the edits are built by the code itself and cannot overlap for any input I could make |
| `xml.parse` | `core/xml.js:13`, `core/xml.js:16`, `core/xml.js:46` | A part of the workbook is not valid XML and could not be read. | row at run time, editor | batch-transform-words #4: tested; no step to take in the words (S11-3) |
| `zip.central` | `core/zip-read.js:144`, `core/zip-read.js:149` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.crc` | `core/zip-read.js:93` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.duplicate` | `core/zip-read.js:175` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.encrypted` | `core/zip-read.js:166` | This file is password protected. Remove the password in Excel first. | row, editor | batch-transform-words #1 and #3: tested |
| `zip.eocd` | `core/zip-read.js:124`, `core/workbook.js:46` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | none | none: dead as shown words: `openWorkbook` re-codes it to `file.notWorkbook` (`workbook.js` 46) and the query data to `pq.package` (`datamashup.js` 33) |
| `zip.inflate` | `core/inflate.js:21` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.local` | `core/zip-read.js:73` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.method` | `core/zip-read.js:167` | This file uses a compression method quoin does not read. Open it in Excel and save a copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.name` | `core/zip-read.js:28`, `core/zip-read.js:30`, `core/zip-read.js:31` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.range` | `core/zip-read.js:75`, `core/zip-read.js:138` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.size` | `core/zip-read.js:92` | The file is damaged and could not be read. Open it in Excel, save a copy and try that copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |
| `zip.write` | `core/zip-write.js:30`, `core/zip-write.js:84` | The workbook could not be assembled. Nothing was downloaded; try again. | none | none: dead by construction: `entry has no data` is an internal invariant, `archive too large` is guarded earlier by `output.zipTooLarge` (`outputs.js` 144, 171) and `limit.entries` |
| `zip.zip64` | `core/zip-read.js:130`, `core/zip-read.js:132` | This file uses ZIP64 storage, which quoin does not read. Open it in Excel and save a copy. | row at run time, editor | batch-transform-words #3: tested; at indexing the same file reads "This is not an Excel workbook." (S11-2) |

The `refused.*` rows of the query and module path (`exists`, `name`, `duplicate`, `moduleKind`, `noMacros`, `unsupported`, `loaded`, `usedBy`, `renameLoaded`, `referenced`) belong to the Writer's W8; their words are in the table for reading only. `vba.*` and `pq.*` are the Writer's too. W8's own table was not on `fable` when this was written, so the second read of its words (any writer code whose words cannot be understood without the code name) is still to do.

### Dead words

- `zip.eocd`, `zip.write` and `xml.edit` have words no input can show. Their throw sites stay (lint rule T-LINT-15 asks for a message for any literal code in a `QuoinError`), so the strings stay too.
- `m.needBinding` is an internal stop that the runtime retries and `units.js` turns into `unit.binding`; it never reaches words.
- `unit.missingColumn` has words but no row carries it: `runUnit` returns it as a status and `transform.js` line 114 writes `skip.missingColumn`. Its string can go (request S11-6).

### Codes of the other families

49 codes outside the families above (`align`, `cells`, `cfb`, `check`, `limit`, `opc`, `output`, `ovba`, `plan`, `recent`, `recipe`, `refresh`, `scope`, `verify`) were found by the same scan but not read through. By grep, 7 of them have no test that names the code (`align.unreadable`, `cells.ref`, `cells.sheet`, `check.query`, `opc.contentTypes`, `output.failed`, `output.range`) and 43 have no test that checks their words. `recent.name`, `recent.store`, `recipe.ignored`, `recipe.unknownField` and `refresh.notApplied` are warnings or store results shown through their own functions in `strings.js` (`recipeIgnoredBlock` and the like), not through `ERRORS`. These are for whoever owns them; I did not change anything there.

### Requests (exact) to the integrator

S11-1 (`strings.js`, `file.tooLarge`). Situation: a small file that expands past the limits (`limit.total`, `limit.entry`, `limit.ratio`, `limit.entries`, `limit.cfb`) is refused as `file.tooLarge`, and the row says "This file is larger than 200 MB." Proposed: "This file is too large to open safely. It is over 200 MB, or it expands to more than Quoin can hold."

S11-2 (`batch/index/refusal.js`, `refusalFor`). Situation: a damaged workbook (bad checksum, bad central directory, unsupported compression, ZIP64, a part that is not XML, a DOCTYPE) is indexed as `file.notWorkbook`, so the row says "This is not an Excel workbook."; the same file, if it breaks after indexing, says the damaged-file sentence, and the editor says it too. Proposed: `refusalFor` returns `error.code` for a `zip.*` or `xml.*` code (except `zip.eocd`, which `openWorkbook` already turns into `file.notWorkbook`, and `zip.encrypted`, which stays `file.encrypted`), so the words in `ERRORS` apply; `REFUSAL_CODES` and the tests that name it change with it.

S11-3 (`strings.js`, words with no step to take). `xml.parse`: "A part of the workbook is not valid XML and could not be read. Open the file in Excel, save a copy and try that copy." `xml.doctype`: "This workbook contains XML features that Quoin does not open. Open it in Excel, save a copy and try that copy." `xml.edit` (dead, see above) can be left.

S11-4 (`strings.js`, `skip.noMatchingUnit`). Situation: the scope is tables or workbook and the file has none, yet the row says "No sheet in this file matches the scope." Proposed: "No sheet or table in this file matches the scope. The file was left as it is."

S11-5 (`strings.js`, `pool.failed`). Situation: the worker died; the row says "The worker stopped while it handled this file." Proposed: "Quoin stopped working on this file before it finished, so nothing was written for it. Run it again."

S11-6 (`strings.js`). Delete the entry `unit.missingColumn`; no row carries it.

S11-7 (`strings.js`, spelling of the name). `zip.method` and `zip.zip64` write "quoin" in lower case inside a sentence where the others write "Quoin". Proposed: "This file uses a compression method Quoin does not read. Open it in Excel and save a copy." and "This file uses ZIP64 storage, which Quoin does not read. Open it in Excel and save a copy."

## S12: every fixture through every kind of recipe (2026-12-04)

The test file is `tests/unit/batch-transform-sweep.test.js`, not `batch-fixture-sweep.test.js` as the brief names it: `docs/fable/ownership.json` has no row for that name or for `batch-generated.test.js` in Scope's list, and `check-ownership lane scope` refuses a file nobody owns. `batch-transform-sweep` matches the pattern `batch-transform*.test.js` that Scope already owns. If the integrator adds the two briefed names to the scope row I will rename; until then S13 is `batch-transform-generated.test.js`.

What it does: the 17 workbook files of `tests/fixtures/workbooks` and `tests/fixtures/external` (found by extension, so a new fixture is swept too), each through six Transform recipes (identity, `Table.FirstN` filter, column rename, added column, scope of tables only, scope of the file's first sheet by name), in three output modes: one new file per unit, new sheets in an edited copy, and all files combined into one workbook per recipe. `indexWorkbook`, `resolvePlan`, `executeFile` (and `combineOutputs` for the combined mode) are run as the app runs them, and `reportRows` turns the results into the rows a person reads. Asserted for every run: the plan names the units the index shows (sheets that are visible worksheets, or tables on them, or the one named sheet), there is exactly one verdict row per planned unit, every `changed` row is `verified` with a `new_hash` that equals the SHA-256 of the output bytes, and the output reopens with the declared sheets (`Result`, or the source's sheets followed by the new ones, or the names `combineOutputs` returns, unique ignoring case). In the two modes that write one workbook per file (new files and the edited copy) the grid of every changed unit is compared with the source read by the independent reader (`readUsedGrid`): header, row count and each cell, for each of the six recipes. For the edited copy every part of the source that is not one of `[Content_Types].xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` or `xl/styles.xml` is byte for byte the same (the VBA project and its signature among them), the new parts are worksheets only, and in those four parts everything that was there is still there in the same place (the lists of formats, fonts, fills, borders, sheets, relationships and content types only grow at the end, and `workbook.xml` is the same outside `<sheets>`). For every `refused`, `skipped` or `failed` row the words contain no brace, no `[object`, no `undefined` or `NaN`, are not the generic read-failed sentence and do not contain the code name, and each of the five kinds seen has a check that the words blame the right thing against the index or the bytes.

Command: `node --test tests/unit/batch-transform-sweep.test.js`. Result: 4 pass, 0 fail. Run time on this container: 4.0 to 4.3 s (three runs). 102 runs per output mode (17 fixtures by 6 recipes) and 92 changed units compared with the independent reader per mode. Lint 0 findings, unit 2123 tests with 0 failures, `check-ownership lane scope` all owned.

### Fixture by recipe (new file per unit; the other two modes give the same verdicts)

| Fixture | identity | filter | rename | added column | tables only | one named sheet |
|---|---|---|---|---|---|---|
| `big-grid.xlsx` | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 2 changed | 1 changed |
| `binary.xlsb` | 1 refused unsupportedExtension | 1 refused unsupportedExtension | 1 refused unsupportedExtension | 1 refused unsupportedExtension | 1 refused unsupportedExtension | 1 refused unsupportedExtension |
| `csv-query.xlsx` | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 2 changed | 1 changed |
| `encrypted.xlsx` | 1 refused encrypted | 1 refused encrypted | 1 refused encrypted | 1 refused encrypted | 1 refused encrypted | 1 refused encrypted |
| `long-run.xlsx` | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 2 changed | 1 changed |
| `mixed.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 2 changed | 1 changed |
| `ms_template_query.xlsx` | 1 changed | 1 changed | 1 changed | 1 changed | 1 changed | 1 changed |
| `plain_table.xlsx` | 1 changed | 1 changed | 1 changed | 1 changed | 1 changed | 1 changed |
| `pq_simple.xlsx` | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 2 changed | 1 changed |
| `pq_vba_complex.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 2 changed | 1 changed |
| `signed.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 2 changed | 1 changed |
| `unsupported.xlsx` | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 1 changed, 1 failed nameCollision | 2 changed | 1 changed |
| `xw_button07.xlsm` | 1 changed | 1 changed | 1 failed unit.error | 1 changed | 1 skipped noMatchingUnit | 1 changed |
| `xw_macro01.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 1 skipped noMatchingUnit | 1 changed |
| `xw_macro02.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 1 skipped noMatchingUnit | 1 changed |
| `xw_macro03.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 1 skipped noMatchingUnit | 1 changed |
| `xw_macro04.xlsm` | 1 changed | 1 changed | 1 changed | 1 changed | 1 skipped noMatchingUnit | 1 changed |

### Every result that is not `changed`, and whether it is right

| Result | Where | Right? | Evidence |
|---|---|---|---|
| `refused file.encrypted` | `encrypted.xlsx`, all six recipes | right | the bytes start with the compound-file signature, and the words say "This workbook is encrypted. Remove the password in Excel first." |
| `refused file.unsupportedExtension` | `binary.xlsb`, all six | right | it is a `.xlsb`; the words name the four extensions Quoin opens |
| `failed unit.nameCollision` | the sheet `StudentResults` of `big-grid`, `csv-query`, `long-run`, `pq_simple` and `unsupported`, in identity, filter, rename and added column | right | a table or query of that name exists (checked against the index), so reading the sheet by name would silently read the table; the words name the sheet and the cause; the tables and named-sheet recipes avoid it and are `changed` |
| `skipped skip.noMatchingUnit` | tables only, on `xw_button07` and `xw_macro01` to `04` | right | those five have no tables (checked against the index); the words say no sheet or table matches the scope and that the file was left as it is |
| `failed unit.error` | rename, on the empty `Sheet1` of `xw_button07` | right, the words could say more | the sheet has no columns, so `Table.ColumnNames(t){0}` has nothing to take, as in Power Query; the row shows the query engine's own sentence "There weren't enough elements in the enumeration to complete the operation." and does not say the sheet is empty |

No result was wrong. One gap was found by a break and is fixed (below).

### What the `changed` results are, so nobody reads them as defects

- A sheet unit reads as a table without a promoted header: columns `Column1` to `ColumnN`, and the sheet's first row is data. The identity output is a `Column1..` header row followed by the sheet's rows (design from S1).
- An empty sheet gives an empty result under identity, filter and the named sheet, and a one-cell header under added column. Blank rows at the end of a result are not written, since the used range ends at the last cell.
- A macro workbook under "new file" gives a plain `.xlsx` of the results; under "new sheets" the edited copy is `name (edited).xlsm`, `xl/vbaProject.bin` is byte for byte the source's, and `signature_removed` is false for `signed.xlsm`. Whether Excel still takes that signature as valid after a sheet was added is for the Excel pack.

### The breaks

Each in a scratch edit of the file named, restored after; the first test that failed is given.

| Break | File | Result |
|---|---|---|
| a report row dropped | `app/outputs.js` | all four tests fail; first "a verdict row for every unit" |
| the result sheet named `Sheet1`, in the writer and in the check together | `execute/transform.js`, `export/xlsx.js` | fails on the declared sheets |
| sheet columns named from `Column2` | `core/snapshot.js` | fails on the header of the identity result |
| new sheets put before the old ones | `sheet/add-sheets.js` | the engine refuses every edited copy (`check.part`), the sweep sees no changed result and fails on its floor of 90 |
| new cell formats put before the old ones in `styles.xml` | `sheet/add-sheets.js` | before the fix below only the sweep failed ("cellXfs is not appended to"); the engine's own check let the output through with every existing cell's format shifted |
| the words of `skip.noMatchingUnit` removed | `ui/strings.js` | fails on generic words |
| combined sheet names not made unique | `execute/combine.js` | fails on the combined workbook |
| the plan loses its last unit | `resolve/resolve.js` | fails on "the plan names the units the index shows" |

### The gap the fifth break showed, fixed in my file

`verifyAddedSheets` (the check `selfCheck` runs after sheets were added) compared the sheet list and the new sheets' cells but not the styles: a writer that put its new formats before the existing ones would have shifted the format of every existing cell and still passed. It now requires that each of `numFmts`, `fonts`, `fills`, `borders`, `cellStyleXfs` and `cellXfs` in the output begins with what the source had (`check.part`, "in the styles is not what it was before the write"). The test in `sheet-add.test.js` ("the check after a write refuses styles in which a format that was already there moved, was changed or was dropped", three cases) failed before the guard and passes after; with the break in place the engine now refuses.

## S13: generated workbooks (2026-12-04)

The test file is `tests/unit/batch-transform-generated.test.js` (not `batch-generated.test.js`; the reason is in the S12 section: only `batch-transform*` names are in the scope row of `ownership.json`).

The generator: `buildWorkbook(seed)` writes a real OOXML package with the test helpers (`rawZip`, `enc`): one to six sheets named from a pool that holds spaces, accents, an ampersand, double quotes, an apostrophe, CJK, an emoji and names of exactly 31 characters (hidden sheets in about one of eight); zero to three real Excel tables per sheet (header-only ones too, numbers, text, dates, booleans and error cells in columns that are sometimes mixed, blanks), merged ranges beside them, tables whose names equal sheet names, and, in about one seed in eight, a damaged package (truncated, a flipped byte, no `workbook.xml`, a sheet that is not XML). Each seed also draws one of the six recipes of S12, one of seven output settings (new file with the default name, with the fixed name `same` and with `{file.name}` only; new sheets with a per-unit name and with the fixed name `same`; combined with a per-unit name and with `same`) and either one workbook or two (the second under another folder name, dropped in reverse path order). The set goes through `startPlanRun` as the app runs it, with an in-process pool: Preview, then Get against that Preview, then a second Get from a new session against the same Preview.

Properties, each failing with the seed in its message (`SEED=116 node --test tests/unit/batch-transform-generated.test.js` replays one seed; `GEN=2000` runs more): nothing throws out of the executor and no row carries `internal`; Preview, the run and the second run agree (rows equal but for `duration_ms`, and in combined mode but for `new_hash`, which a Preview cannot have); the released files and the zip, with the durations of the report zeroed, are byte for byte equal in the two runs; the input bytes are untouched; the plan lists the files in path order and the rows follow it; exactly one verdict row per unit the index shows; a good file's rows are `changed` (verified, with a `new_hash`), `skip.noMatchingUnit`, `unit.nameCollision` or `unit.error`, and a damaged file's rows are one of those or a `file`, `zip`, `xml`, `limit`, `check` refusal, never `not-released` and never `internal`; every refused, skipped or failed row has words that name no code, hold no brace and are not the generic one; the declared sheets of each output (`Result`, the source's sheets then the new ones, the combined workbook's unique sheet names); an edited copy differs from its source only by `[Content_Types].xml`, `xl/workbook.xml`, its rels, `xl/styles.xml` and new worksheet parts; every changed unit's grid equals the independent reader's reading of the source; and every `changed` row of the report names a file in the zip whose bytes hash to the row's `new_hash`, with no file named by two rows. A last test asserts that the generator reached what the brief lists (at least 250 files, 50 two-file sets, 8 damaged files, 300 changed units, 200 tables, 40 header-only tables, 20 hidden sheets, 40 merges, 20 names of 31 characters, 20 emoji names, 15 seeds of each recipe, 40 of each output kind).

Command: `node --test tests/unit/batch-transform-generated.test.js`. Result: 201 pass, 0 fail (200 seeds and the coverage test). Run time on this container: 14.5 to 16 s (limit 20 s). `GEN=2000` once: 2,001 pass, 0 fail, 116 s. Lint 0 findings, whole unit suite 2347 tests with 0 failures in 164 s (the suite took about 90 s before S12 and S13), `check-ownership lane scope` all owned.

### What it found

1. Fixed. A sheet whose name holds a double quote (`R&D "q"`) made every query that reads it by `{unit.name}` fail to parse: the token was put into the M text as it was, so the quote ended the literal. With the fix taken out, 32 of the 200 seeds fail on it. `substituteTokens` in `resolve/tokens.js` now knows M text: inside a text literal (and a quoted identifier, but not in a comment or in code) a token's value has `"` doubled and `#(` written `#(#)(`; `execute/units.js` and the query text of an inject recipe ask for it. Tests in `batch-tokens.test.js` (the literal, the comment, the doubled quote before the token, and a Transform over sheets named with quotes and `#(`).
2. Fixed. When the output name of a recipe does not differ per unit (a template without `{unit.name}` or `{unit.index}`), two units of one file were given the same file name, and in the report both rows named the same released file, so one row named a file that held another unit's result (41 of 200 seeds once the name variants were added). `writeNewFiles` in `execute/transform.js` now makes the names of one file unique inside each folder (`same.xlsx`, `same-2.xlsx`), as the sheet names already were. The test in `batch-transform.test.js` failed before and passes after; the generator's report-to-zip property failed on 41 seeds.
3. A decision for the integrator (S13-1). The sheet writer writes every error value as `#VALUE!`. The Excel error code of a source cell (`#N/A`, `#REF!`, `#DIV/0!`, `#NAME?`, `#NULL!`, `#NUM!`) is in the M error's message (`source.js` makes `new MError('Expression.Error', c.v, c.v)`), but `sheet-xml.js` line 36 and `grid.js` line 14 drop it, so an identity transform of a sheet with a `#N/A` gives `#VALUE!` in the output and its own check agrees with itself. Whether Excel loads a Power Query error into a sheet as `#VALUE!` I cannot check here. If the codes should survive, the two lines write the message when it is one of the seven codes and `#VALUE!` otherwise (my files; I will do it on your word). The generator compares error cells by type until then (94 of 200 seeds differed by code).

### Observations that are not defects

- In combined mode a Preview row's `new_hash` is empty and the run's rows carry the hash of the combined file.
- `report.csv` carries `duration_ms`, so two zips of the same run differ in the report; the released files and everything else are byte for byte equal.
- The names of the released files follow the order in which the files were dropped, while the rows follow path order. Two files that give the same output name get `-2` in drop order (checked: `p.xlsx` then `p.xlsm` names `p.xlsm`'s result `same-3.xlsx`, the other order names it `same.xlsx`; each row still names its own file). Request S13-2 to the integrator, `app/outputs.js`: `releasedFiles` claims names over `indexes` as the session lists them; claiming over the plan's path order would make the names a function of the set.

### The breaks

| Break | File | Seeds failing | First property to fail |
|---|---|---|---|
| the plan no longer sorts the files by path | `resolve/resolve.js` | 48 | the plan lists the files in path order |
| a report row dropped | `app/outputs.js` | 201 | one verdict row per unit |
| the zip clock random in the result workbook | `export/xlsx.js` | 85 | the run found a plan that did not equal its preview |
| a unit throws a plain `TypeError` on a sheet named `Data` | `execute/units.js` | 45 | the executor threw / a throw became a row |
| the words of `skip.noMatchingUnit` removed | `ui/strings.js` | 19 | generic words |
| combined sheet names not made unique | `execute/combine.js` | 24 | the Preview rows are not the run rows |
| new sheets put before the old ones | `sheet/add-sheets.js` | 54 | a good file's row is `not-released` (the engine's own check refuses the copy) |
| error cells written as numbers | `sheet/sheet-xml.js` | 161 | a good file's row is `not-released` |
| two units of a file keep one output name | `execute/transform.js` | 41 | the file named is not the one the row hashed |
| the token not escaped inside an M literal | `execute/units.js` | 32 | a good file's row is `failed unit.parse` |

## S15: a file whose queries or macros cannot be read says so in the plan (2026-12-06)

Scope and the integrator both did S15 at the same time. The integrator's version (`78217b3`, with the oracle rows of W10) is the one on `fable`; in the merge I took their `resolve/resolve.js` and `batch-resolve-unreadable.test.js` and kept my own table as a second, independent test (`batch-resolve-unreadable.test.js`, see S16). What follows describes my version; it differs from theirs only in what the refused row is called (see S16, point 1).

What changed, in `resolve/resolve.js` only: `queriesUnreadable` is `ix.pq.reason === 'pq.format'` (the query data is there and cannot be read; `pq.none`, a workbook without queries, is not that) and `macrosUnreadable` is `ix.vba.error` (the macro project is there and cannot be read; `vba.locked` stays what the executor says per module). A recipe that names its target by pattern (`query` or `module` inject with `match: pattern`, any op but add) plans one action named by the pattern when nothing could be matched because that half is unreadable; `align` plans its one action by the name; `replace` over code plans one action named `(queries)` or `(macros)` for each unreadable half it is asked to read. The executor already turns each of these into the refused row of its own code (`pq.format`, or the macro project's code such as `cfb.header`), so nothing outside Scope's files changed and nothing was planned as skipped for a half that could not be read.

The test is `tests/unit/batch-resolve-unreadable.test.js` (9 tests). Seven files: a healthy macro workbook, one whose query data is damaged, one whose macro project is damaged, both, a locked one, a workbook with macros and no queries, a workbook with queries and no macros. Each goes through 14 recipe kinds (query replace by name and by pattern, rename, remove, add; align a query and a module; replace in code over `m`, over `vba`, over both; module replace by name and by pattern, add, remove) as index, plan, execute and `reportRows`, and the verdict, code and name of every row are asserted. Every refused or skipped row of the codes concerned has exactly the sentence of `ERRORS`, no brace, not the generic one; and every code a project or the query data can be unreadable with (`pq.format`, `cfb.*`, `ovba.*`, `vba.unreadable`, `vba.locked`) has a sentence of its own, so there is nothing to ask the integrator for.

Rows now (the ones that were wrong are marked): damaged query data: query replace by pattern `refused pq.format` named `Raw*` (was skipped), align a query `refused pq.format` (was skipped), replace in code over `m` `refused pq.format` named `(queries)` (was skipped), over both: that refused row first and the three module rows after it (the query half was missing). Damaged macro project: align a module `refused cfb.header` (was skipped), replace in code over `vba` `refused cfb.header` named `(macros)` (was skipped), over both: the query rows and then that refused row (the module half was missing), module replace by pattern `refused cfb.header` named `Module*` (was skipped). Both damaged: every recipe above gives its refused row. Locked project, no queries, no macros: unchanged, and pinned.

Breaks, each in `resolve.js` and restored: pattern over unreadable data plans no row, replace in code skips the unreadable queries, replace in code skips the unreadable macros, align names no row for an unreadable target, the query data never unreadable, the macro project never unreadable, the queries row named `(query)`, `pq.none` treated as unreadable. All eight fail the test (the last one in the no-queries file). Lint 0 findings, `check-ownership lane scope` all owned.

The Writer's oracle, as the roadmap says: `batch-writer-done.test.js` tests "done 1", "done 5" and "done 6" fail, and its held test "done 10" now passes. The lines (W10): in `EXPECTED`, `'query replace'` and `'align query'` for `mashup` change from `S` to `['refused', 'pq.format']`; `expectedRows` for `'replace code'` gives, for the `mashup` group, a first row `['refused', 'pq.format']` before the module rows, and for the `vba` group, a last row `['refused', 'cfb.header']` after the query rows (both rows have the name `(queries)` and `(macros)`); line 217 (`fp.skipped.code`) then applies only to the `source`-less groups that are still skipped, since the damaged files are now planned with one action. The same rows are in `fable-writer-fifty.spec.js`.

## S16: the integrator's S15 read as a stranger, and S13 with damaged halves (2026-12-07)

What I read: `resolve/resolve.js` at `78217b3` (`unreadableHalf` on lines 43, 57, 68 and 77), their test `batch-resolve-unreadable.test.js`, and the oracle rows of the Writer's W10. My own table of the same job (7 files by 14 recipe kinds, from before I saw theirs) agrees with theirs on every verdict, every code and every row of the readable half; the only difference was the name of the refused row, and my table now has theirs. It was folded into `tests/unit/batch-resolve-unreadable.test.js`: the two recorded tests are appended to the integrator's file, which now has 11 tests and all pass; the separate file is deleted, so the suite keeps one file for this rule.

### Where I disagree, as a stranger (all measured, none is a wrong verdict for an unreadable file)

1. A refused row for a pattern recipe or for replace in code has a blank unit (`refused pq.format` with nothing in the unit column), because the action is named by `''`. It is right but says nothing about what the recipe meant; my version named it `Raw*`, `(queries)`, `(macros)` and `Module*`. A taste, not a defect (S16-1).
2. The same code gets two verdicts. Query data that reads but carries model warnings (a version other than 0, trailing bytes, a wrong length) is `pq.format` in the index and has its queries, so a replace, an add, an align and a replace in code end `failed pq.format` (the executor throws when it tries to write), while damaged data ends `refused pq.format`. Request S16-2 (`execute/changes.js`, the Writer's): refuse before writing when the index says `pq.format`, so both are `refused`. Recorded in `batch-resolve-unreadable.test.js` with the exact rows.
3. `unreadableHalf` asks for `ix.pq.reason === 'pq.format'` and no queries. That reason also means "reads with warnings", so query data with warnings and no queries plans a refused action while the run, which looks at `wb.mashup.error`, answers `skipped skip.notApplicable` (every recipe but add). The row is the right one (there is nothing to replace) and no wrong row appears, but plan and row disagree in kind. The index cannot tell "could not be read" from "reads with warnings"; if that matters, `ix.pq` needs a field for it (S16-3, `batch/index`, not mine). Recorded in the same file.
4. Not covered by S15 and the same silent fault: `collect` over a file whose queries or macros cannot be read. The plan has actions for the half that reads and nothing for the half that does not: unreadable queries give three `unchanged` module rows, unreadable macros three query rows, both give one `unchanged` row for the workbook, and nothing says that something could not be read. Request S16-4: plan an action for an unreadable half in `planCollectFile` (`resolve/resolve.js`, mine; I will do it on your word) and let `execute/collect.js` give it the refused row of its code. Recorded in the same file.
5. Recipe kinds the integrator's test does not run and mine does: align a module on a damaged project, module replace by pattern on a damaged project, and the two control files (macros without queries: `skip.notApplicable` for the queries, a normal run for the modules; queries without macros: `refused.noMacros` for an add, `skip.notApplicable` for the rest). All agree.

### S13 with damaged halves

`tests/unit/batch-transform-generated.test.js` has a second group, 60 seeds (`GEN16`): `buildWorkbook(seed, { graft: true, clean: true })` writes a generated workbook with the macro project and the query data of `mixed.xlsm` grafted in; a seeded share is then damaged after generation (a sixth undamaged, a third in the query data, a third in the macros and a sixth in both), with two kinds of damage for the query data (not base64, too short) and six for the macro project (the first byte flipped, 16 bytes zeroed in the header, in the FAT, in the directory and in a directory entry, and a cut to 512 bytes), which give `cfb.header`, `cfb.chain`, `cfb.loop`, `cfb.type` and `cfb.range`. Each seed draws four of the 14 recipe kinds of my S15 table and runs each on the undamaged and on the damaged file, Preview then Get through `startPlanRun` for the twelve kinds that can be previewed and the plan-and-execute path for the two aligns. Asserted: a damaged half the recipe reads is one `refused` row of its code (`pq.format`, or the project's own `cfb.*`), named by the recipe's name or blank for a pattern or replace in code, never `skipped`; the half it can read has exactly the rows of the undamaged file; an undamaged file's rows do not change; the words of each refused row are the sentence of `ERRORS` for the code, not the generic one, with no placeholder; Preview and run agree and the run finds no drift. A last test checks that all four damage kinds and at least four `cfb` codes were reached and 100 refused rows checked.

Results: the file has 262 tests, all pass, 17.2 to 18.2 s here (S13 14 s, this group 3.5 s). Lint 0 findings, whole unit suite 2433 tests, 0 failures, 166 s. Ten breaks in the integrator's `resolve.js`, each restored, all caught by this group: the extra action of an inject recipe removed, of replace in code removed, align planning nothing for an unreadable target, the pattern row carrying a name, replace in code naming its row, `unreadableHalf` returning false, the macro half never unreadable, the query half never unreadable, the two halves swapped, and an unreadable half planning the skip instead. The seeds that find them: 20 to 43 of the 60 fail with each, the first being seed 1 to 6 in each case.

## S16 status at the stop (2026-12-07)

Stopped by the user to start a fresh chat. Done and pushed before the stop: `00ca42c` (S16 notes, the generated test's first damaged-halves group), then the merge `8848102` of `origin/fable` (conflicts in the notes and messages resolved to Scope's text). Done after that, in the WIP commit: my table of the S15 rows was folded into `tests/unit/batch-resolve-unreadable.test.js` (the file's tests pass: 11), and the generated test has a seventh damage kind `warned` (query data that reads with model warnings: a trailing pair of bytes is appended to the decoded DataMashup), with its own per-seed check (the index says `pq.format` and queries are present; the rows keep the undamaged file's units; an edit is `failed pq.format`, everything else as the undamaged file). All 60 damaged-halves seeds pass with that kind. Red at the stop: the group's coverage test asserts `macros damaged >= 12` and the run gives 11 (the new kind takes seeds from the others). `warned >= 3` is not reached yet and not checked.

What a fresh chat does, in order: see the State block's "Next action".

## Requests for other owners (exact)

Done and no longer open: the two name-length fixes (`96eae75`), the `.xlsx` rule (`25993ea`), one `cancelled` row per unit, the stop inside a transform file (`DECIDED.md` item 15, built in S6), `batch-scale.test.js` in the Scope row, the strings for every code below, the two lines of `execute/index.js` and the four e2e lines.

Still open:

0. R1 to R4 are delivered on `fable` (`e5673b5`, `c639259`); two gaps in them and four defects in the new widgets are the requests S9-1 to S9-6 in the S9 section.
1. Preview stall at 2,000 files is not `resolvePlan` (20 to 25 ms; 41 ms at 5,000): look in `plan-run.js` or the ui with a browser profile. It is in the trunk agent's U2 with Scope's measurement.
2. Excel pack, for the person with desktop Excel: a sheet name of 16 emoji added to a copy (Excel counts UTF-16 units; names are now cut to 15 emoji), and Writer's findings 3 and 4 (`docProps/app.xml` titles, `codeName` for a new sheet in a macro workbook). `scripts/make-excel-pack-scope.mjs` cannot run on this tree (it needs the held in-place and compute paths); delete it or leave it for when they return.

## Refusal codes for held paths

- `refused.inPlaceHeld`: a recipe with `output.mode: 'inPlace'`. One `refused` row per unit, no output, nothing run.
- `refused.excelComputeHeld`: a recipe with `compute: 'excel'`. Same shape. Checked first, so a compute recipe is never a crash, with or without an `output`.
- `resolvePlan` plans both as ordinary transform actions. The old planning errors `output.rangeRequired`, `output.range`, `output.inPlaceScope`, `output.overlap`, `output.nameRequired` and `output.excelMode` no longer exist.

## Strings for the codes this tree emits

Codes this tree emits that `src/ui/strings.js` has no text for. Row reasons use the engine's message when there is one; the text below is the fallback. Placeholders are `{detail}`. For `unit.notTable`, `unit.binding`, `unit.nameCollision` and `unit.missing` the row's `reason` is the detail itself (the kind, key or name), and `reasonWords` shows it instead of the string. Call `errorMessage(code, { detail })` for these four if you want the sentence. The word "inspect" in the second line should match the term the app uses.

| Code | Where | Text |
|---|---|---|
| `scope.headerOnSheets` | planning error | Filtering by header row works on tables only, not on sheets. Clear that option or choose tables. |
| `scope.needsInspect` | planning error | Whether a sheet is empty is not known until the file is inspected. Inspect the set, then preview again. |
| `scope.pattern` | planning error | The pattern {detail} is not a valid regular expression. |
| `skip.missingColumn` | skipped row | The query uses a column this table does not have. This unit was skipped and nothing was written for it. |
| `unit.parse` | failed row | The query could not be read. Nothing was written for this unit. |
| `unit.error` | failed row | The query stopped with an error. Nothing was written for this unit. |
| `unit.notTable` | failed row | The query did not give a table. Nothing was written for this unit. |
| `unit.binding` | failed row | The query asks for a file or connection, which a batch cannot give it. Nothing was written for this unit. |
| `unit.nameCollision` | failed row | This sheet has the same name as a table or a name in the workbook. Nothing was written for this unit. |
| `unit.missing` | failed row | This sheet or table is no longer in the file. Preview again. |
| `refused.inPlaceHeld` | refused row | Writing the result in place is not available yet. Nothing was written. |
| `refused.excelComputeHeld` | refused row | Having Excel compute the result is not available yet. Nothing was written. |
| `output.nameTaken` | flag on a run | This output is named like a table in the file, so later units do not see it. |

Already in `strings.js`, no change: `skip.noMatchingUnit`, `skip.notApplicable`, `refused.tooLarge`, `refused.cellTooLong`, `verify.readBack`, `recipe.token`, `recipe.patternAdd`, `align.noSource`, `m.rows`, `m.timeout`, `m.depth`. `unit.missingColumn` lives inside a run result only; the report row says `skip.missingColumn`. Dropped with the removed paths: `output.rangeRequired`, `output.range`, `output.inPlaceScope`, `output.overlap`, `output.nameRequired`, `output.excelMode`, `refused.noSheet`, `refused.empty`, `refused.outOfSheet`, `refused.overlapsTable`, `refused.overlapsMerge`, `refused.overlapsFormula`, `refused.unsupportedSheet`, `refused.rangeTooSmall`, `refused.overlap`, `refused.sheetUnit`, `refused.noName`, `refused.noQuery`, `refused.noLoadTarget`.

## Worked example numbers

`batch-worked-example.test.js` asserts every number of Fable section 9: 7 pinned files and 3 on all sheets give 13 units across 10 files (`summary` is `{ files: 10, units: 13, groups: [1 unit x 7, 2 units x 3] }`); the run gives 10 workbooks and 13 rows, 11 `changed` all `verified`, 2 `skipped` with `skip.missingColumn` and the engine's message; the two `.xls` files are skipped with `file.unsupportedExtension`; the originals have the same hashes after the run; `branch3.xlsx` gets `Clean` and `Clean-2`.

For `fable-worked-example.spec.js` to match:

- Preview note, second sentence, exactly: `11 would change · 2 skipped · 2 refused`. The first sentence is unchanged: `7 files → 1 unit each, 3 files → 2 units each — 13 units across 10 files`.
- Report: 15 body lines. Verdict counts: 11 `changed`, 2 `skipped`, 2 `refused`, 0 `failed`. The 11 changed rows are `verified` yes. The 2 `skipped` rows carry reason `The column 'Amount' of the table wasn't found.` (the unit the engine names is `South` in the spec's data).
- The 15 lines, not 13, are the 13 unit rows plus one row for each `.xls`. Whether 15 is right is the third difference in your `HANDOVER.md`. No decision D1 to D6 covers it. It still needs the user.

## Audit of the codes in resolve and units

Each emission site was changed on purpose (the code renamed at that one site), the test files that mention the code were run, and the edit was restored. "Fails" names the first failing test. Run on `63eb47a` plus the parse-error test, which was added for the one site that had none.

| Code | Site | Test that fails when it is broken |
|---|---|---|
| `scope.headerOnSheets` | resolve.js:128 | the header row filter does not apply to sheets: it is a planning error and nothing is filtered |
| `scope.needsInspect` | resolve.js:98 | only non-empty on a sheet that was never inspected is a planning error and the sheet is kept |
| `scope.pattern` | scope.js:32 | a regular expression that does not compile is the planning error scope.pattern and no unit matches (new) |
| `recipe.patternAdd` | resolve.js:124 | add never expands: its name is literal, and a pattern on an add is a planning error |
| `recipe.token` | resolve.js:122 | an unknown token in the output name is a planning error naming the token |
| `recipe.token` | resolve.js:123 | a token that is not one of the four in the injected text is a planning error |
| `recipe.token` | resolve.js:127 | an unknown token in the output name or in the query text is a planning error and the plan is still made |
| `recipe.token` | units.js:15 | tokens that are not one of the four are a row error and the query is not run |
| `align.noSource` | resolve.js:125 | align with no file holding the chosen version is a planning error |
| `skip.notApplicable` | resolve.js:42 | a file where a pattern matches nothing is skipped with the pattern as detail and is not counted |
| `skip.noMatchingUnit` | resolve.js:105 | a position beyond the candidates matches nothing and the file is skipped |
| `skip.missingColumn` | transform.js:111 | a unit whose query names a column it does not have is a skipped row |
| `unit.parse` | units.js:29 | a unit that fails is a failed row with its reason and the substituted query |
| `unit.parse` row text | transform.js:26 | a parse error is reported in the row reason with its line and column (new, none before) |
| `unit.error` | units.js:33 | a unit that fails registers no output, the later units still run |
| `unit.missingColumn` | units.js:32 | a query that names a column or field the unit does not have is skipped, with the name |
| `unit.notTable` | units.js:26 | a result that is not a table is a row error |
| `unit.binding` | units.js:38 | a query that asks for a file is a row error because a batch has no files to give it |
| `unit.missing` | snapshot.js:34, 35 | a unit the workbook does not have is an error naming it |
| `unit.nameCollision` | snapshot.js:36 | a sheet that shares its name with a table or a name is an error naming it |
| `m.rows`, `m.timeout`, `m.depth` | units.js:36 (`code: r.code`) | the run limits of the recipe stop a unit and say which limit |
| `output.nameTaken` | units.js:74 | an output named like a table of the workbook is not offered to later units and is flagged |
| `refused.tooLarge` | transform.js:33 | a table with more columns than a sheet holds is refused, not cut |
| `refused.cellTooLong` | transform.js:35 | a cell with more than 32767 characters is refused, not cut |
| `verify.readBack` | transform.js:45 | a new file whose content does not read back as written is not released (new) |
| `verify.readBack` | transform.js:62 | a combined sheet part whose content does not read back as written is not released (new) |
| `verify.readBack` | combine.js:52 | a sheet part that does not read back the way it was made stops the whole workbook |
| `refused.inPlaceHeld` | transform.js:94 | in place is held back until the real-Excel check |
| `refused.excelComputeHeld` | transform.js:94 | a recipe that asks Excel to compute is refused for every unit (new) |

Found on the way: a lone surrogate in a text cell and a negative zero both make the read-back refuse a new file (`not-released / verify.readBack`). That is the check doing its job. The surrogate case is the one the tests use.

## Mutation check of Scope's files (2026-11-27)

- 218 mutants (comparison, equality, logical and boolean flips) over `resolve/*.js`, `snapshot.js`, `units.js`, `transform.js`, `combine.js`, run against the nine Scope test files. 187 killed, 31 survived. Eleven survivors were real gaps and are killed by new tests in `b35739c`; the new-test mutants were re-run and all die. Unit: 1795 tests, 1790 pass, 0 fail, 5 skipped.
- Left, none worth a test: tie-break comparators (`compare`, `byIndex`, the sort at `scope.js:63`; keys are unique, so `<` and `<=` give the same order), `test: () => true` in `scope.js:27` (never called for a non-pattern scope), the `readsBack` and `readsBackAs` catches that return `false` (our own writer cannot produce bytes that fail to open), `runs.length + 1 < units.length` in `units.js:75` (registering the last unit's output changes nothing, nobody reads it), `flags || []` in `units.js:32,33` (no flags in any fixture), the second `||` of `failureReason`, `localOffsetMin` in `units.js:49` (needs a local-time query; none in the tests), and `.length > 0` for an empty output name in `units.js:59`.
- One thing found on the way is in `MESSAGES-scope.md`: sheet names cut by code points in `names.js` (safety row).

## Decisions text for docs/decisions.md

Every sentence here is in the claims table below with the test or the source line that makes it true.

**Tokens in injected text (D1).** The four tokens `{file.name}`, `{file.folder}`, `{unit.name}` and `{unit.index}` work in the text of an injected query or module, as they do in a transform recipe's query and output name. They do not work in the `with` text of a replace. For an inject the unit is the workbook: `{unit.name}` is the file's name without its extension and `{unit.index}` is 1. A token that is not one of the four is a planning error, `recipe.token`, in injected text, in a query's text and in an output name. A plan with a planning error does not run. Braces that M and VBA use for lists, records and lookups are left alone.

**A missing column skips the unit (D3).** A unit whose query names a column or field its table does not have is a skipped unit, not a failed one. The row verdict is `skipped`, the reason code is `skip.missingColumn`, and the reason is the engine's message, which names the column. The other units of the file still land. A query that reads a missing field of a record is treated the same way.

**Units.** A scope picks the units of each file: worksheets, tables, or the whole workbook. A pin on a file beats the scope rule for that file. An exclude beats an include by pattern or by position and does not promote the next sheet. A pin on the same name still wins over an exclude. The header-row filter applies to tables only; using it with a sheet scope is the planning error `scope.headerOnSheets`. A sheet unit is its used range with columns `Column1` to `ColumnN`, and no header row is guessed. A table unit is the table. A sheet that shares its name with a table of the workbook cannot be a unit: it fails with `unit.nameCollision` and the other units still run.

**Chain.** A file's units run in index order. A unit may read an earlier unit's output through `Excel.CurrentWorkbook()` by the output name the plan gives that unit. Nothing is shared between files. An output named like a table of the workbook is not offered to later units and is flagged `output.nameTaken`. The report row of such a unit keeps the verdict `changed`, carries the reason code `output.nameTaken`, and the output is still written (DECIDED 16).

**Output naming.** New file: the name is the template `{file.name}__{unit.name}.xlsx` unless the recipe gives one. A new-file name that does not end in `.xlsx`, in any case, gets `.xlsx` appended, `.xlsm` and every other ending included; new-sheet and combined names are not changed (DECIDED 14). A taken new-file name gets `-2`, `-3` before the extension, without regard to case, across the whole run. New sheet: each unit adds one sheet to a single copy of its source workbook. The sheet is named `Result` unless the recipe gives a name. A taken sheet name, including the workbook's own sheet names, gets `-2`, `-3` without regard to case. A sheet name is cut to at most 31 UTF-16 units without splitting a character. The copy is named the way the editor names a saved copy, by `suggestedFileName`. A unit that fails or does not fit a sheet adds nothing. With no usable unit there is no copy. Combined: one workbook for the whole run, `Combined.xlsx`, with one sheet per unit. A combined sheet is named `{file.name}__{unit.name}` unless the recipe gives a name, and made unique the same way.

**A deadline between the units of a file (DECIDED 15).** When the file deadline passes between the units of a Transform file, the units already finished land as usual (DECIDED 15). Each unit not started is a `failed` row with reason code `m.timeout` and the reason "the deadline passed before the next unit", and the report has a row for every unit. No unit is written half way: the output holds exactly the units that finished and reads back as its sources, and the released bytes are the same when the same deadline fires at the same unit. A deadline that passes before the first unit gives a failed row for every unit and no output. A user Cancel is a different path: the file is `cancelled` with no output and one row per unit, and nothing from a file that did not finish is released.

**In place and Excel compute are held.** A recipe that asks for in place gets a `refused` row with `refused.inPlaceHeld` for every unit, and nothing is written. A recipe that asks Excel to compute gets a `refused` row with `refused.excelComputeHeld` for every unit, and nothing is written.

**Sheets added to a copy of a workbook are checked against what the writer declared.** Adding sheets to a copy of a workbook changes four parts: `xl/styles.xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` and `[Content_Types].xml`. The writer declares, for each part, the text it wrote and the fragments it inserted. After the write each part must equal the declared text. After the write each part must equal the original once only the declared fragments are removed. The counts of the lists whose count was edited are compared last, and each such count must equal the number of its children. The new sheet's part must have a content type. A workbook with no `numFmts` element takes a sheet like any other. A workbook whose `numFmts` is an empty element takes a sheet, and the element is replaced by a counted one. A part that an earlier writer had already changed in the same save is compared against the text it had before the sheets were added.

**Sentences for unit rows (DECIDED 17).** The report and the Preview show a sentence that names the detail for `unit.notTable`, `unit.binding`, `unit.nameCollision`, `unit.missing` and `scope.pattern`; the raw detail stays in the engine's row (DECIDED 17).

## Claims in the decisions text (S7)

One row per sentence of the decisions text above. A reference is a test (file, then test name; a name with `${...}` is a test run for several cases) or a source line. Checked on `d9f1e73`: every named test exists in its file and every source line contains what the sentence says.

| # | Sentence | Reference |
|---|---|---|
| 1 | The four tokens `{file.name}`, `{file.folder}`, `{unit.name}` and `{unit.index}` work in the text of an injected query or module, as they do in a transform recipe's query and output name. | `batch-tokens.test.js` › an injected query takes the four tokens, filled in for each file; `batch-tokens.test.js` › a module takes the tokens too; `batch-units.test.js` › tokens are replaced as raw text before the query is parsed; `batch-scope.test.js` › the output name is filled in per unit, with the same tokens as the query |
| 2 | They do not work in the `with` text of a replace. | `batch-tokens.test.js` › the replace with-text does not take tokens |
| 3 | For an inject the unit is the workbook: `{unit.name}` is the file's name without its extension and `{unit.index}` is 1. | `batch-tokens.test.js` › an injected query takes the four tokens, filled in for each file |
| 4 | A token that is not one of the four is a planning error, `recipe.token`, in injected text, in a query's text and in an output name. | `batch-tokens.test.js` › a token that is not one of the four in the injected text is a planning error; `batch-scope.test.js` › an unknown token in the output name or in the query text is a planning error and the plan is still made |
| 5 | A plan with a planning error does not run. | `src/app/plan-run.js:56` |
| 6 | Braces that M and VBA use for lists, records and lookups are left alone. | `batch-tokens.test.js` › braces that M and VBA use are left alone and only the four tokens change; `batch-scope.test.js` › braces that M uses for lists and record lookups are not tokens |
| 7 | A unit whose query names a column or field its table does not have is a skipped unit, not a failed one. | `batch-units.test.js` › a query that names a column or field the unit does not have is skipped, with the name, and every other error stays an error; `batch-transform.test.js` › a unit whose query names a column it does not have is a skipped row with the column and nothing is written for it |
| 8 | The row verdict is `skipped`, the reason code is `skip.missingColumn`, and the reason is the engine's message, which names the column. | `batch-transform.test.js` › a unit whose query names a column it does not have is a skipped row with the column and nothing is written for it |
| 9 | The other units of the file still land. | `batch-transform.test.js` › a unit whose query names a column it does not have is a skipped row with the column and nothing is written for it; `batch-worked-example.test.js` › running the ten files gives ten workbooks and thirteen rows, eleven changed and two skipped for a missing column, with the originals untouched |
| 10 | A query that reads a missing field of a record is treated the same way. | `batch-units.test.js` › a query that names a column or field the unit does not have is skipped, with the name, and every other error stays an error |
| 11 | A scope picks the units of each file: worksheets, tables, or the whole workbook. | `batch-scope.test.js` › a transform plan over sheets has one sheet unit per worksheet, numbered in workbook order; `batch-scope.test.js` › a table scope has one table unit per table, ordered by sheet and then by position in the workbook; `batch-scope.test.js` › a workbook scope on a transform recipe is one workbook unit per file |
| 12 | A pin on a file beats the scope rule for that file. | `batch-scope.test.js` › §3.3 a pin always beats the scope rule, including when the rule would pick other units or none; `batch-scope.test.js` › a pin replaces the rule for its file and wins over hidden, pattern and exclude |
| 13 | An exclude beats an include by pattern or by position and does not promote the next sheet. | `batch-scope.test.js` › §3.3 an explicit exclude beats an include by pattern or by position and does not promote the next sheet |
| 14 | A pin on the same name still wins over an exclude. | `batch-scope.test.js` › §3.3 an exclude is part of the rule, so a pin on the same name still wins |
| 15 | The header-row filter applies to tables only; using it with a sheet scope is the planning error `scope.headerOnSheets`. | `batch-scope.test.js` › the header row filter does not apply to sheets: it is a planning error and nothing is filtered |
| 16 | A sheet unit is its used range with columns `Column1` to `ColumnN`, and no header row is guessed. | `batch-units.test.js` › a sheet unit joins the snapshot as its used range with Column1 to ColumnN and no header row promoted |
| 17 | A table unit is the table. | `batch-units.test.js` › a table unit is the table with its own header names and a workbook unit adds nothing |
| 18 | A sheet that shares its name with a table of the workbook cannot be a unit: it fails with `unit.nameCollision` and the other units still run. | `batch-units.test.js` › a sheet that shares its name with a table or a name is an error naming it, never a silent choice; `batch-transform-corpus.test.js` › `transform over the corpus: ${scopeName} scope, ${mode}` |
| 19 | A file's units run in index order. | `batch-chain.test.js` › units run in index order, whatever order the plan lists them in |
| 20 | A unit may read an earlier unit's output through `Excel.CurrentWorkbook()` by the output name the plan gives that unit. | `batch-chain.test.js` › a unit reads an earlier unit output by its output name |
| 21 | Nothing is shared between files. | `batch-chain.test.js` › nothing is shared across files: a second file starts with no outputs |
| 22 | An output named like a table of the workbook is not offered to later units and is flagged `output.nameTaken`. | `batch-chain.test.js` › an output named like a table of the workbook is not offered to later units and is flagged, and the units are not affected |
| 23 | The report row of such a unit keeps the verdict `changed`, carries the reason code `output.nameTaken`, and the output is still written (DECIDED 16). | `batch-transform-deadline.test.js` › a unit whose output is named like a table of the workbook keeps verdict changed, carries output.nameTaken and is still written; `batch-transform-deadline.test.js` › a unit whose output is named like a table is flagged in combined output too, and one that is not is not; `src/batch/execute/transform.js:130` |
| 24 | New file: the name is the template `{file.name}__{unit.name}.xlsx` unless the recipe gives one. | `batch-scope.test.js` › a new file without a name template gets the default file name |
| 25 | A new-file name that does not end in `.xlsx`, in any case, gets `.xlsx` appended, `.xlsm` and every other ending included; new-sheet and combined names are not changed (DECIDED 14). | `batch-scope.test.js` › a new file name that does not end in .xlsx in any case gets .xlsx, and new sheet and combined names are left alone; `src/batch/resolve/resolve.js:12` |
| 26 | A taken new-file name gets `-2`, `-3` before the extension, without regard to case, across the whole run. | `plan-output.test.js` › two files whose names differ only by case do not overwrite each other: the second gets -2 before the extension; `plan-output.test.js` › transform outputs whose names differ only by case get -2 before the extension, and each row names its own path; `batch-scale.test.js` › a run over every file accounts for each of the 1,200 units once, writes one output per changed unit and releases nothing else |
| 27 | New sheet: each unit adds one sheet to a single copy of its source workbook. | `batch-transform.test.js` › a new sheet per unit is added to one copy of the source workbook and the source content is untouched |
| 28 | The sheet is named `Result` unless the recipe gives a name. | `batch-scope.test.js` › a new sheet and a combined sheet without a name template get their default names and in place has none; `batch-transform.test.js` › without a name template every sheet is called Result and a taken name gets -2, -3 without regard to case |
| 29 | A taken sheet name, including the workbook's own sheet names, gets `-2`, `-3` without regard to case. | `batch-transform.test.js` › without a name template every sheet is called Result and a taken name gets -2, -3 without regard to case; `batch-naming.test.js` › a taken sheet name gets -2, -3 and so on, compared without case |
| 30 | A sheet name is cut to at most 31 UTF-16 units without splitting a character. | `batch-naming.test.js` › a sheet name is cut to 31 UTF-16 units and a character is never split; `batch-naming.test.js` › the suffix is made to fit by shortening the base, counted by UTF-16 units; `batch-combined.test.js` › sheet names made of emoji stay within 31 UTF-16 units and stay unique in the combined workbook |
| 31 | The copy is named the way the editor names a saved copy, by `suggestedFileName`. | `batch-transform.test.js` › the copy is named the way the editor names a saved copy, and the output carries its hash; `src/core/filename.js:31` |
| 32 | A unit that fails or does not fit a sheet adds nothing. | `batch-transform.test.js` › a unit that fails adds no sheet and the others still land in the copy; `batch-transform.test.js` › a result that does not fit a sheet is refused and the copy holds only the others |
| 33 | With no usable unit there is no copy. | `batch-transform.test.js` › when no unit gives a table there is no copy at all |
| 34 | Combined: one workbook for the whole run, `Combined.xlsx`, with one sheet per unit. | `plan-output.test.js` › a combined zip holds report.csv and one Combined.xlsx at its root, and each row names it and its sheet; `batch-combined.test.js` › combining the results of several files gives one workbook with unique sheet names and patched rows |
| 35 | A combined sheet is named `{file.name}__{unit.name}` unless the recipe gives a name, and made unique the same way. | `batch-scope.test.js` › a new sheet and a combined sheet without a name template get their default names and in place has none; `batch-combined.test.js` › sheet names are made valid and unique with the Appendix C rules |
| 36 | When the file deadline passes between the units of a Transform file, the units already finished land as usual (DECIDED 15). | `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`; `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`; `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout` |
| 37 | Each unit not started is a `failed` row with reason code `m.timeout` and the reason "the deadline passed before the next unit", and the report has a row for every unit. | `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`; `src/batch/execute/transform.js:106` |
| 38 | No unit is written half way: the output holds exactly the units that finished and reads back as its sources, and the released bytes are the same when the same deadline fires at the same unit. | `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`; `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout` |
| 39 | A deadline that passes before the first unit gives a failed row for every unit and no output. | `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout`; `batch-transform-deadline.test.js` › `a deadline after unit ${k} of 4 lands ${k} units and reports the other ${4 - k} as failed with m.timeout` |
| 40 | A user Cancel is a different path: the file is `cancelled` with no output and one row per unit, and nothing from a file that did not finish is released. | `batch-scale.test.js` › a stop in the middle leaves no partial output, accounts for every file and gives the same result when repeated |
| 41 | A recipe that asks for in place gets a `refused` row with `refused.inPlaceHeld` for every unit, and nothing is written. | `batch-transform.test.js` › in place is held back until the real-Excel check: every unit is refused and nothing is written |
| 42 | A recipe that asks Excel to compute gets a `refused` row with `refused.excelComputeHeld` for every unit, and nothing is written. | `batch-transform.test.js` › a recipe that asks Excel to compute is refused for every unit, not run and not a crash |
| 43 | Adding sheets to a copy of a workbook changes four parts: `xl/styles.xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` and `[Content_Types].xml`. | `sheet-selfcheck.test.js` › the declaration is exactly what a new sheet adds: four parts, whole fragments, counts only for what changed |
| 44 | The writer declares, for each part, the text it wrote and the fragments it inserted. | `sheet-selfcheck.test.js` › the declaration is exactly what a new sheet adds: four parts, whole fragments, counts only for what changed |
| 45 | After the write each part must equal the declared text. | `sheet-selfcheck.test.js` › a sheet added to a copy is refused when ${label} |
| 46 | After the write each part must equal the original once only the declared fragments are removed. | `sheet-selfcheck.test.js` › ${label}: refused even when the writer itself had expected the damaged text; `sheet-selfcheck.test.js` › a declared insertion that was not made is refused even when the same text is already in the original |
| 47 | The counts of the lists whose count was edited are compared last, and each such count must equal the number of its children. | `sheet-selfcheck.test.js` › a count that no longer matches its children is refused even when the text was declared and the fragments are intact |
| 48 | The new sheet's part must have a content type. | `sheet-selfcheck.test.js` › a new sheet whose content type was dropped is refused by name |
| 49 | A workbook with no `numFmts` element takes a sheet like any other. | `sheet-selfcheck.test.js` › one sheet is added to a workbook with no numFmts and the after-write check accepts it; `sheet-selfcheck.test.js` › two sheets are added to a workbook with no numFmts and the after-write check accepts both |
| 50 | A workbook whose `numFmts` is an empty element takes a sheet, and the element is replaced by a counted one. | `sheet-selfcheck.test.js` › a workbook whose numFmts is an empty element takes a sheet and the element is replaced by a counted one |
| 51 | A part that an earlier writer had already changed in the same save is compared against the text it had before the sheets were added. | `sheet-selfcheck.test.js` › a part another writer had already changed is checked against the text it had before the sheets were added, and only when that is declared |
| 52 | The report and the Preview show a sentence that names the detail for `unit.notTable`, `unit.binding`, `unit.nameCollision`, `unit.missing` and `scope.pattern`; the raw detail stays in the engine's row (DECIDED 17). | `errors.test.js` › a failed unit row whose reason is the detail reads as a sentence that names the detail; `errors.test.js` › the scope pattern error names the pattern, and the name-taken flag has a sentence; `batch-transform.test.js` › a row whose error has no message shows its detail as the reason |

Sentences taken out because nothing in code or tests makes them true: "the old idea of falling back to inject only is dropped" (a statement about a decision, not behaviour); "In place waits for the real-Excel check X03 ... if it fails it moves to the next version" (a plan, kept in Open below); "nothing in the tree writes in place or lets Excel run a query on open" (rewritten as the two refusals, which are tested); "a token that is not one of the four ... and nothing is changed" (rewritten as "a plan with a planning error does not run"); "the old rule stripped counts before it looked for the fragments and refused it" (history).

## Open

- Real Excel for both packs; F3-08 and F3-09 until X03 passes; decision 2 of `HANDOVER.md` (the 15-line report) needs the user.

HAND BACK S16
