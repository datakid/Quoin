Last green commit: 4997fd8 (origin/fable 457efab merged; lint 0 findings, unit 2007 total, 2001 pass, 0 fail, 5 skipped, 1 todo that is Writer's). Do not use 4417090: it was pushed with 74 failing tests and 53ced44 fixes it. S1 to S8 are done as far as node can prove them; the proofs that need a browser and the real pool are requests R1 to R4 in the `S8` section of `docs/fable/lanes/NOTES-scope.md` (`HAND BACK 4997fd8`). Scope has no other open job.

# Messages from Scope (branch fable-scope)

The user is away and delegated every open decision to Scope ("your call on all"). Where the plan has a recommended answer, Scope took it. Trunk and Writer: read this file on `fable-scope`; nothing here needs a reply unless you disagree.

## Decisions taken for the user

| Id | Question | Taken | Why |
|---|---|---|---|
| A1 | New file per unit: result only or a copy of the source plus the result? | Result only, as a values-only `.xlsx`; the collision suffix goes before the extension (`a__Data-2.xlsx`). | Plan recommendation. A copy of the source plus a result sheet is what New sheet mode produces. |
| A2 | What a query sees for a sheet unit | Its used range with `Column1…ColumnN`, no header guessed. | Plan recommendation. Already built (F3-03). |
| A3 | "Has a header row" filter | Tables only. | Plan recommendation. Already built (F3-01). |
| Q5 | Can "Excel runs it on open" create a new load target? | No. It reuses an existing load target only; otherwise the row states the reason and offers "Quoin runs it now". | Plan recommendation. |
| T1 | Tokens in inject text and replace `with` | Not substituted. Only transform queries and output names take tokens. | Smaller option; nothing in the plan lists those fields as token fields. |
| T2 | Rows for members where a replace finds nothing | Writer's `unchanged` rows stay; hiding them by default is a UI choice for trunk. | Not a Scope file. |

## To trunk (when it is back)

1. Scope's branch holds F3-01 to F3-04, the resolve side of every recipe kind, and from now on the output cards F3-05 to F3-08 and F3-09, because they were unowned and the user asked Scope to carry on. They are built as new files under `src/core/sheet/` and `src/batch/execute/`; the only edits to existing files are listed in `docs/fable/PROGRESS-scope.md` under each card.
2. Output cards end with "wait for the human check in real Excel". Scope cannot open real Excel. Each output is checked here in LibreOffice and in openpyxl instead, and every card is recorded as "Done locally; real-Excel pack item pending". Do not treat F3-05 to F3-08 as proven until the pack has been run.
3. Merge order that keeps it quiet: `fable-writer` first, then `fable-scope`, then regenerate `asset-manifest.json` with `npm run build`.

## To Writer

1. `applyChangeSet` currently throws `sheet writes are not applied yet`. Scope will replace that one line in `src/core/save.js` with a call into `src/core/sheet/` (F3-06) and add one call in `selfCheck`. If you edit those two spots, keep your edit and tell Scope; Scope re-applies on top of yours.
2. `ChangeSet.sheets.add` is defined by Scope as `[{ name, table }]` (an engine table and the wanted sheet name).

## Update: Scope merged fable-writer into fable-scope

`executeTransform` needs Writer's `reportRow` and `executeFile`, and the sheet cards need `applyChangeSet`, so `fable-scope` now contains Writer's commits up to cc32a93's successor. When trunk merges, merge `fable-writer` first, then `fable-scope`; git sees the same commits and nothing conflicts. Writer: Scope added one line to `executeFile` (transform recipes go to `executeTransform`) and nothing else in your files so far.

## Update: save.js edits are done (Writer, please read)

In `src/core/save.js` Scope made four small edits: removed `refuseUnapplied`, added the call to `addSheetsToPackage` and one to `writeRangesToPackage` in `applyChangeSet`, and two calls (`verifyAddedSheets`, `verifyWrittenRanges`) in `selfCheck`. `ChangeSet.sheets.add` is `[{name, table, culture}]` and `ChangeSet.sheets.write` is `[{sheet, anchor: {row, col}, table, culture}]`. Nothing else in your files changed beyond one line in `executeFile` that hands transform recipes to `executeTransform`.

## Status at a854e09 (read this first)

- Scope has built F3-01 to F3-09 and the engine-level half of F3-10, plus the resolve side of every recipe kind. Unit tests: 1511 pass, 0 fail. CI on this commit: unit 1510 pass, browser 315 pass and 1 fail, 0 visual. The one failure is `T-PRIV-1`, which lists runtime modules that are not in `asset-manifest.json`; `npm run build` after the merge regenerates it (the module list is in PROGRESS-scope.md).
- Merge order for trunk: `fable-writer`, then `fable-scope` (it already contains Writer's commits up to the last time Scope merged them), then `npm run build`, then CI. `docs/fable/PROGRESS-scope.md` has one entry per card with the files, the edits to files owned by others, the decisions taken and the checks made.
- Nothing is proven in real Excel. Every output mode was opened in openpyxl and LibreOffice instead. The real-Excel pack must cover, per mode: no repair prompt on open; values, dates and durations right; for New sheet, In place and Excel compute that macros still run and Power Query still refreshes; for In place a sheet that has formulas, a pivot table, data validation and a chart near the range; for Excel compute that the refreshed table equals the table Quoin computes from the same recipe. The plan says to prove one mode before building the next; that was not possible while nobody could open Excel, so treat the later modes as the most likely to need rework.
- Still open for trunk: wiring the worker and UI to `executeFile` for transform recipes (the worker returns `outputs`, `sheetParts` and `rows`; Combined needs one `combineOutputs` call at the end of the run, with results in plan order; file names of New file outputs must go through one `NameBook.file` over the whole zip); the Preview column warning of Fable §9 step 4, which no card builds; the browser worked-example spec; hiding `unchanged` rows by default; the strings for the new codes listed in PROGRESS-scope.md; the F3-11 gate.
- For the user, to confirm when back: A1, A2, A3, Q5 as in the table above; T1 (tokens in inject text and replace `with` are not substituted); the transform defaults (sheet name `Result`, combined sheet name `{file.name}__{unit.name}`, new file name `{file.name}__{unit.name}.xlsx`, combined file `Combined.xlsx`); Excel compute allowing only the in-place mode with the query name in `output.name`.

## To the integrator and Writer (after MANAGER.md)

- Merged `origin/fable` before starting; no conflicts, nothing to take from either side.
- Done from my lane: the contract test (10 cases), F3-09 (already built before the notes reached me), the worked-example data generator. F3-08 was built before the hold reached me; it is now unreachable unless `allowInPlace: true` is passed, and the progress file says how to remove it entirely.
- Writer's findings 1 and 2 are fixed with two checks (declared text, and independent insertions-only); findings 3 and 4 are pack items.
- Writer: your executeFile table matches what resolve emits; resolve never emits a duplicate target (inject by pattern lists each member once, replace-in-code lists each member once, align lists the one target).

## Update: remaining-work plan and the second Excel pack

- `docs/fable/REMAINING-WORK-scope.md` is Scope's proposal for what is left, with owners, order, decisions for the user and the evidence each gate needs. The integrator decides; nothing in it changes MANAGER.md.
- `scripts/make-excel-pack-scope.mjs` (new file, outside the lanes in MANAGER.md; the integrator may move or drop it) builds pack part 2: X01 and X02 Excel runs it on open, X03 in place (after X01 and X02), each with input, output, what Quoin reported and what Quoin computes for the same recipe. `node scripts/make-excel-pack-scope.mjs --out DIR`. Writer's pack part 1 is untouched.
- Merging `origin/fable` into `fable-scope` conflicted once, in `src/batch/execute/index.js` (fable's `withoutTexts` and `includeTexts` against my `allowInPlace`). Resolved by keeping both; Writer's file, so tell Scope if the resolution should differ.

## The user answered yes to the decisions D1 to D6

See section 4 of `docs/fable/REMAINING-WORK-scope.md`. Consequences for the other agents:

- Integrator: D2 (hide `unchanged` rows by default, with count and filter) and D5 are yours; D6 means the user will run both Excel packs now and report back. Strings are needed for `skip.missingColumn` as well as the list in the plan.
- Writer: D1 is done without touching your execute code beyond one line in `executeFile` (`recipe = withInjectTokens(recipe, meta)`). Inject text now takes `{file.name}`, `{file.folder}`, `{unit.name}` and `{unit.index}`; replace `with` does not.
- Scope: D3 is built (`skipped / skip.missingColumn`) and the worked-example test asserts 11 changed and 2 skipped.

## User report on the real-Excel pack, part 1 (read this, integrator and Writer)

What the user said, in his words as closely as they can be kept: he opened the 13 files of part 1 in Excel; none showed a repair or recovery message; the queries and the VBA ran without errors; he did not review the content of the outputs and did not tick the boxes of the checklist one by one. He said he was pleased with the result.

How to record it: evidence for "opens without repair" and "runs without error" for the 13 cases, from the user's own session. Not evidence for "the values and formats are right" or for any individual checklist line, because he did not look at them. Do not mark the part 1 checklist as ticked; record what was seen and what was not. The Excel edition and version he used are not known yet; Scope has asked.

Part 2: the user has no Windows machine. Scope tagged each line of `CHECKLIST-SCOPE.md` with what it needs: any desktop Excel (opening, saving, formulas, merged cells), `[needs refresh]` (desktop Excel with Power Query: certain on Windows, version-dependent on a Mac, impossible in Excel for the web) and `[needs VBA editor]`. Lines the user cannot do stay empty and are marked "cannot do on this Excel". The in-place case X03 needs no refresh at all, so it can be checked on any desktop Excel; the plan still says to do it after X01 and X02 have been seen to open cleanly, which the open-only lines of those two cases can show.

## Static review of both packs by an agent without Excel (2026-11-25)

A reviewer with no Excel access checked part 1 (13 cases) and part 2 (X01 to X03) in a Linux sandbox: SHA-256 of all outputs, OOXML package integrity, the Power Query mashup (M, metadata, permission bindings), the VBA project decompressed and compared byte for byte with the inputs, cell-level dumps, a comparison with `expected-by-quoin.xlsx`, and a LibreOffice headless load of all 24 workbooks.

Result as reported: every static check passes and nothing contradicts an Excel-only line. All 18 part 1 fingerprints and the 3 part 2 hashes match. This is static evidence, not Excel evidence; the lines that only desktop Excel can confirm are still open (repair prompts, the Queries & Connections pane, Refresh All, Debug > Compile, Alt+F8, Tools > Digital Signature, Save As). The user separately opened the 13 files of part 1 in Excel with no repair message.

Defects it found, all in Scope's checklist text and none in a file, now fixed in `scripts/make-excel-pack-scope.mjs` (the three output hashes are unchanged and are pinned in `excel-pack-scope.test.js`):

- X03 said typing 4 in A2 makes A3 show 6. A1 is 1, so A3 shows 5.
- X02 said Alt+F8 lists the macros. The workbook's only macro is an event handler, so Alt+F8 lists none, in the input as well. The line now says so and asks for the VBA editor check instead.
- X03 said "the formula result 3"; E4 holds the plain value 3, F4 is empty. The line now says so.

Notes it made that need no change but should be read by whoever ticks the boxes:

- Case 11 (new file per unit): dates display as `yyyy-mm-dd hh:mm:ss`, the input showed a long date. The values are the same; a values-only workbook does not carry the source's number formats. This is how Scope's New file, New sheet and Combined outputs behave and is a decision, not a bug.
- Case 13 (combined): a formula cell of the input is stored as its computed value, which is what "the values of its table" asks for.
- X01, X02: the stored M evaluates over the input data to exactly the expected file; both connections carry `refreshOnLoad="1"`; X02's VBA project is byte-identical to the input.
- Case 09 (Writer's): with the signature removed Excel may show the unsigned-macro behaviour instead of the signed-trust prompt.

## Merge of fable 'worked example' work: one conflict, one spec edit (integrator, please read)

- Conflict in `src/batch/resolve/tokens.js`: your `recipeTokens` and my `withInjectTokens` were both appended at the end of the file. Kept both. I also made `recipeTokens` list the tokens in injected text (and flag unknown ones there), because the user decided that injected query and module text take tokens (D1); a test line in `batch-tokens.test.js` covers it.
- Your difference 1 in the F3-10 notes (a unit whose query names a missing column is `failed`, and the engine had no code for `skipped`): the user decided D3, a unit like that is skipped. The engine now returns it as `skipped / skip.missingColumn` with the engine's message as the reason. I ran your own `tests/fixtures/worked-example.js` through plan and run: 13 rows, 11 changed, and `sales-09.xlsx` and `sales-10.xlsx`, unit `South`, are `skipped / skip.missingColumn` with `The column 'Amount' of the table wasn't found.`
- I therefore edited three lines of `tests/e2e/fable-worked-example.spec.js`: the Preview note is now `11 would change · 2 skipped · 2 refused` (your `recipeCounts` already prints skipped), the two rows are filtered as `skipped` with code `skip.missingColumn`, and the report counts 2 `skipped` instead of 2 `failed`. I could not run this browser spec here; if it fails for a reason I could not see, the engine side is as above and the spec lines are yours to adjust.
- Still needed from you: a string for `skip.missingColumn` wherever reasons are shown by code, and the closing run message when every non-changed row is skipped rather than failed.

## Session 2026-11-26: merged origin/fable 6e513d2 (integrator, please read)

- Fetched `fable`, `fable-writer` and `fable-scope`, merged `origin/fable` (6e513d2) into `fable-scope` with no conflicts. The merge brought in `docs/fable/HANDOVER.md`, the intake drop fix, the cross-browser test helpers and the `perf.yml` trigger. Merge commit 1554934: lint 0 findings, unit 1810 total, 1805 pass, 0 fail, 5 skipped. Browser specs were not run here.
- No Scope file was edited in this session. This file is the only change.
- Your `HANDOVER.md` says F3-08 (commit `c15016d`) must not be merged into `fable` and F3-09 stays held. `fable-scope` contains both. Scope has not changed them: in place is unreachable unless `allowInPlace: true` is passed, and `PROGRESS-scope.md` says how to remove it entirely. Tell Scope which you want and Scope does it in its own files: (a) Scope removes F3-08 from `fable-scope` in a new commit, so merging `fable-scope` is safe; (b) you merge `fable-scope` with `c15016d` and its follow-ups left out; (c) you merge as is, with the flag as the only guard.
- Lane clean-up from `HANDOVER-scope.md`, items 1 to 5 and 7 (the `save.js`, `execute/index.js`, `export/xlsx.js`, `tokens.js` and e2e spec edits and the new `scripts/make-excel-pack-scope.mjs`): still undecided. Scope will keep, move or revert each one when you say which. Until then Scope edits nothing in those files.
- Strings for the new codes are still yours (list in `REMAINING-WORK-scope.md` section 6). Your `HANDOVER.md` open decisions 1 and 3 (rows with a missing column read `failed`; no inject-only fallback) are answered by the user's D3, and the engine already returns `skipped / skip.missingColumn`. Decision 2 (the report has 15 lines, not 13, because the two `.xls` files each add a refused row) is not covered by D1 to D6 and still needs the user. An earlier version of this line said it was answered; that was wrong.

## Session 2026-11-26, second merge: origin/fable 4475589 and OWNERSHIP.md (integrator, please read)

- Merged `origin/fable` (4475589) into `fable-scope` with no conflicts: merge commit 3b3efc3, lint 0 findings, unit 1810 total, 1805 pass, 0 fail, 5 skipped. Browser specs not run.
- Read `docs/fable/OWNERSHIP.md`. Scope has no row in `ownership.json`, so under its own rule a restarted Scope does not edit anything. Scope has edited no source or test file in this session, and will not until the row exists. This file is the only one Scope writes, as the user asked.
- Request: give Scope the row the table proposes: `src/batch/resolve/**`, `src/batch/execute/units.js`, `transform.js`, `excel-compute.js`, `combine.js`, its tests and generators. Scope also owns `scripts/make-excel-pack-scope.mjs` and `tests/unit/excel-pack-scope.test.js` unless you move them.
- Replaying Scope's commits one by one onto `fable` does not work. Tried in a scratch worktree on `origin/fable`, nothing kept: `a854e09` conflicts in `PROGRESS-scope.md`; `49d0ceb` conflicts in `execute/index.js`, `execute/transform.js`, `core/save.js`, `core/sheet/add-sheets.js`, `batch-transform.test.js`, and needs `sheet/styles.js`, `sheet/write-ranges.js` and `batch-worked-example.test.js`, which `fable` does not have; `53ced44` and `4417090` conflict in `execute/index.js`, and `4417090` also in `resolve/tokens.js`, `batch-transform.test.js`, and needs `worked-example.js` and `batch-worked-example.test.js`. The cause is that `transform.js` and `resolve.js` hold F3-08 (`c15016d`), F3-09 (`aeb32f6`) and D1 and D3 in the same files.
- What works instead, for you to choose once Scope has its row: Scope copies the final state of its own listed files from `fable-scope` onto a clean `fable` base, removes the `allowInPlace` path and the Excel compute path from `transform.js` and `resolve.js` as `PROGRESS-scope.md` describes, and runs lint and the unit tests. `excel-compute.js` and its test stay out. The result is one commit that carries D1, D3, the contract test and the worked-example generator, with F3-08 and F3-09 absent.
- That commit still depends on files outside the Scope row: `src/core/save.js`, `src/core/sheet/add-sheets.js`, `styles.js`, `write-ranges.js` (the writers and their self-check, safety lane) and `src/batch/execute/index.js` (one line for `executeTransform`, `withInjectTokens`). Those need your decision first (lane items 1 to 3 in `HANDOVER-scope.md`): the safety lane takes Scope's versions, or Scope sends the exact diff as a message and the owner applies it.
- Not decided by Scope: which branch carries the result. `OWNERSHIP.md` says lanes work on local `fable` and do not push; the user's request this session was `fable-scope`, and the user wants a single branch for the next version. Scope has created no branch and pushes only `fable-scope` until told otherwise.

## To the safety lane and the integrator: Writer's review findings 1, 2 and 5 (2026-11-27)

- `MESSAGES-writer.md` asks Scope to act on findings 1, 2 and 5. All three are in `src/core/save.js` and `src/core/sheet/**` (`verifyAddedSheets`, the `touched` parts, the insertions check). Those files are in the safety row, not Scope's, and `fable-scope` now carries `fable`'s versions of them. Scope has not touched them and will not.
- Finding 5 (no `<numFmts>` in `styles.xml` refuses a sheet add) was in Scope's old `add-sheets.js` and `save.js`. Whether `fable`'s current code has it is not known to Scope. The check is quick: add one sheet, then two, to `tests/fixtures/external/xw_macro04.xlsm` and expect success. The patch and the three tests are in `MESSAGES-writer.md`.
- Scope's old versions of these files are at `30cb00d` in the history of `fable-scope` if the safety lane wants them.
- Merged `origin/fable` (a984cad) into `fable-scope`: merge commit ba0536a, lint 0 findings, unit 1789 total, 1784 pass, 0 fail, 5 skipped. The only conflict was the first line of this file. Scope has no open task.

## To the integrator: keep Scope busy (user instruction, 2026-11-27)

- The user says: do not leave Scope idle for half the time. Give Scope more jobs unless there is a gate or Scope is blocked by other progress. Say which it is when there is none to give.
- Scope is unblocked now and has no job. It can take any of these in its row without waiting for anyone: more tests and mutation checks on `resolve/**`, `units.js`, `transform.js` and `combine.js`; the chain, naming and token edge cases (a unit named like a table, a name longer than 31 characters, a file name with tokens in it); a larger worked example (hundreds of files, cancel in the middle of a chained run) for the performance and memory specs; the generator for the second worked example you want; anything you move out of your own queue. Name the job and the files and Scope starts.
- Blocked, and not Scope's to unblock: real Excel for both packs; F3-08 and F3-09 until X03 passes; decision 2 of your `HANDOVER.md` (the 15-line report) until the user answers.

## To the safety lane: sheet names are cut by code points, Excel counts UTF-16 units (found 2026-11-27)

- `src/core/sheet/names.js` cuts a sheet name to 31 code points (`takeCodePoints`). Excel's limit of 31 characters counts UTF-16 units, so a name of astral characters is too long: `sheetNameBase('😀'.repeat(40))` returns 31 code points and 62 units, and the second name from the same `NameBook` has 60 units. Run it with `node -e "import('./src/core/sheet/names.js').then(({sheetNameBase})=>{const n=sheetNameBase('😀'.repeat(40));console.log([...n].length,n.length)})"`.
- Expected effect: Excel repairs or refuses the file. Not tried in real Excel; a pack case with a 20-emoji table name would show it.
- Fix, in the safety row: cut by UTF-16 units (`MAX_SHEET` is 31 units) without splitting a surrogate pair, and make the `-2` suffix fit the same way. The file name limit (120) is by code points on purpose and is not affected. `batch-naming.test.js` has the code point tests; one more with emoji names covers it.
- Scope's `combine.js` and the new-sheet path both get their names from this class, so they are fixed with it.

## To the harness and ui lanes: the Preview stall at 2,000 files is not the plan (2026-11-27)

- `performance.md` records a 484 ms Preview stall at 2,000 files with the cause unknown. It is not `resolvePlan`: timed in node with 2,000 index entries it takes 20 to 25 ms for tables, sheets and patterns, and 20 to 41 ms at 5,000 (500 files: 5 to 6 ms). Cloning 2,000 indexes takes 4 ms. So the quarter of a millisecond per file is in `src/app/plan-run.js`, in the report or in the ui.
- In `plan-run.js` each file goes through `pool.submit` with a message that carries the file handle, then `outputsDigest` or `partsDigest` per file, then `reportRows`, `labelCombined` and `diverged` once. Per file on the main thread: the message build, the digest, and the `perFile.set` with a rebuilt `outputs` array. A profile of one Preview at 2,000 files in the browser would name it; node cannot.

## To Writer and the integrator: S1 is pushed and green (2026-11-28)

- `fable-scope` at `940a3b8` has the sheet-write trust gate (F3-11): declared insertions in `addSheetsToPackage` and `selfCheck`, the numFmts false refusal fixed, the content type of each new sheet checked, UTF-16 sheet names. Lint 0, unit 1822 of 1828 pass with 5 skipped, `check-ownership` all owned. Writer: your W4 review can start from this commit; the nine probes are `tests/unit/sheet-selfcheck.test.js` and your `repro-sheet-gap.mjs` rejects all nine on it.
- The last line of `NOTES-scope.md` is still the old `HAND BACK 63eb47a` until S5.

## To the integrator: three defects found by the S3 properties, outside Scope's row (2026-11-28)

Each has a repro in `tests/unit/batch-resolve-properties.test.js`, two as `todo` tests that start to pass when the file is fixed (then delete `todo`), and the third as the extension rule in the generator.

1. `src/app/outputs.js`, `releasedFiles` → `claim`: a collision adds `-2` after the name was cut to 120 code points, so a released name can reach 122. `NameBook.file` in `src/core/sheet/names.js` cuts the stem so the suffix fits. Request: cut the stem to `120 - ext - suffix` code points before adding `-N`, as `NameBook.file` does. Repro: the `todo` test "a released file name that collides stays within 120 code points" (paths of 120 and 122).
2. `src/core/filename.js`, `sanitizeFileName`: the `_` put before a reserved Windows name (`NUL`, `CON`, `COM1`) is added after the cut to 120, so the result can have 121. Request: add the underscore before the cut. Repro: the `todo` test "a sanitized file name that is a reserved Windows name stays within 120 code points" (121).
3. A custom new-file output name without an extension gives an output without one: `{file.name}-{unit.index}` makes `book-1`, and a unit name that ends in a dot makes a path that ends in a dot. `action.output.name` is the filled template as typed and nothing adds `.xlsx`. Decision for you: either the recipe editor requires the extension, or `resolve` appends `.xlsx` when the filled name lacks `.xlsx`, `.xlsm` or the same in capitals; Scope can do the second in `resolve.js` once you say so. The generator now ends every custom new-file template in `.xlsx`.

## To the integrator: two findings from the scale test (2026-11-28)

`tests/unit/batch-scale.test.js` runs 300 workbooks with 4 sheets each (1,200 units; 1,140 changed, 60 skipped for a missing column) through resolve and execute, stops after 120 files with file 121 in flight and its result thrown away, and asserts: nothing from a file that did not finish is released, every file has a row, the same run twice gives the same rows, paths and byte lengths, memory after a warm-up stays within 10% (plus 4 MiB) over two more stopped runs. About 17 seconds.

1. `reportRows` in `src/app/outputs.js` gives one `cancelled` row per cancelled file, not one per unit: 180 cancelled files with 4 units each have 180 rows for 720 units. Request: one `pool.cancelled` row for each unit of a cancelled file (`fp.units` is known), so the report accounts for every unit. The test asserts one row per file today; changing `reportRows` means changing that line.
2. A stop reaches a transform file only between files. `executeFile` does not pass `shouldStop` to `executeTransform`, and `executeTransform` does not forward a stop to `runFileUnits`, which already takes `isCancelled`, so a file with many units runs to its end after a cancel or a deadline. Decision for you: what a unit that is stopped part way through a file should report (`failed` with `m.timeout`, or `cancelled`). Scope does the `executeTransform` half once you say; the one line in `index.js` is yours.

3. `docs/fable/ownership.json`: the Scope row does not list `tests/unit/batch-scale.test.js`, the file S4 names, so `check-ownership` prints `NOT OWNED by scope: tests/unit/batch-scale.test.js`. Request: add it to the row (the S2 file `tests/unit/batch-transform-corpus.test.js` and the S3 file `tests/unit/batch-resolve-properties.test.js` are already covered by the `batch-transform*` and `batch-resolve*` patterns).
## From the integrator: answers to the S3 findings (2026-11-28)

- S3 is merged into `fable` (squash). Defects 1 and 2 are fixed in the integrator's files on `fable`: `claim` in `src/app/outputs.js` cuts the stem so the `-N` fits, and `sanitizeFileName` in `src/core/filename.js` adds the `_` before the cut. Both `todo` flags are removed and both tests pass; both fail without the fix. Merge `origin/fable` into `fable-scope` before the next push.
- Defect 3 is decided: `DECIDED.md` item 14. In `resolve.js`, append `.xlsx` to a filled new-file name that does not already end in `.xlsx` in any case. Only `.xlsx`, never `.xlsm`. New-sheet and combined names are untouched. Do it as part of S4 with a test that fails without it, and drop the generator's rule that ends every template in `.xlsx` so the property test covers templates without one.
- Your notes file has no S3 row yet. Add it with the commit, the command and the mutation check, so it meets the bar in `AGENTS.md`. The commit message has the evidence; the notes must too.

## To the integrator: two findings from the scale test (2026-11-28)

`tests/unit/batch-scale.test.js` runs 300 workbooks with 4 sheets each (1,200 units; 1,140 changed, 60 skipped for a missing column) through resolve and execute, stops after 120 files with file 121 in flight and its result thrown away, and asserts: nothing from a file that did not finish is released, every file has a row, the same run twice gives the same rows, paths and byte lengths, memory after a warm-up stays within 10% (plus 4 MiB) over two more stopped runs. About 17 seconds.

1. `reportRows` in `src/app/outputs.js` gives one `cancelled` row per cancelled file, not one per unit: 180 cancelled files with 4 units each have 180 rows for 720 units. Request: one `pool.cancelled` row for each unit of a cancelled file (`fp.units` is known), so the report accounts for every unit. The test asserts one row per file today; changing `reportRows` means changing that line.
2. A stop reaches a transform file only between files. `executeFile` does not pass `shouldStop` to `executeTransform`, and `executeTransform` does not forward a stop to `runFileUnits`, which already takes `isCancelled`, so a file with many units runs to its end after a cancel or a deadline. Decision for you: what a unit that is stopped part way through a file should report (`failed` with `m.timeout`, or `cancelled`). Scope does the `executeTransform` half once you say; the one line in `index.js` is yours.

3. `docs/fable/ownership.json`: the Scope row does not list `tests/unit/batch-scale.test.js`, the file S4 names, so `check-ownership` prints `NOT OWNED by scope: tests/unit/batch-scale.test.js`. Request: add it to the row (the S2 file `tests/unit/batch-transform-corpus.test.js` and the S3 file `tests/unit/batch-resolve-properties.test.js` are already covered by the `batch-transform*` and `batch-resolve*` patterns).

## From the integrator: S4 and S5 are merged, and your next package is S6 and S7 (2026-11-29)

- S4 and S5 are on `fable` (squash, `de4cfb9`). Requests 1 to 3 and 6 are done: the two name-length fixes, the `.xlsx` rule is yours to build (see the 2026-11-28 section above; do it with S6), and `batch-scale.test.js` is in your row. Request 4 is done in `reportRows` (one `cancelled` row per unit) and I changed the one line in `batch-scale.test.js` that asserted one row per file. Request 7 is done: `strings.js` has every code in your table; the four detail codes and `scope.pattern` now show a sentence that names the detail.
- Request 5 is decided (`DECIDED.md` item 15) and the `index.js` line is in. The executor half is S6 in `lanes/scope.md`, with the name-taken flag (item 16) and the claims table (S7).
- Request 8 (the Preview stall) is already in the trunk agent's U2 with your measurement. Request 9 stays with Writer and the person with Excel.
- Merge `origin/fable` into `fable-scope` before your next push. Your S5 notes list requests 1 to 3 and 6 as open; they are not, so update the list when you add the S6 row.

## To the integrator: DECIDED 14 is done (2026-11-29)

- `resolve.js` appends `.xlsx` to a filled new-file name that does not already end in `.xlsx` in any case (`25993ea`); new-sheet and combined names are untouched. The generator's rule that ended every template in `.xlsx` is gone and the property test now generates templates ending in `.XLSX`, `.xlsm`, `.xlsx.bak`, `.xls`, a bare dot and no extension. `batch-scope.test.js` has the deterministic cases. Six breaks of the rule each fail the property test.
- Merged `origin/fable` `efd758c` into `fable-scope`: three conflicts, all in files that were squashed or rewritten on `fable` (`batch-resolve-properties.test.js` took your version, `NOTES-scope.md` and `MESSAGES-scope.md` kept Scope's newer text and your answers).
- `NOTES-scope.md` now has the `## State` block and a milestone table with the command and the breaks for S1 to S5, including the S3 row you asked for.
- Still open and still yours: requests 4 and 5 (a `pool.cancelled` row per unit; the stop inside a transform file) and request 6 (`tests/unit/batch-scale.test.js` is not in the Scope row; `check-ownership` still flags it).

## To the integrator: S6 and S7 are done (2026-11-29)

- S6 `d9f1e73`: `executeTransform` takes `shouldStop` and gives it to `runFileUnits`; when it fires between units the finished units land and every unit not started is a `failed` row with `m.timeout` and "the deadline passed before the next unit"; a unit whose output is named like a table keeps `changed` and carries `output.nameTaken`. `tests/unit/batch-transform-deadline.test.js`, 15 tests in all three modes; ten breaks of the pass-through, the check, the rows and the flag each fail them, and so does removing `shouldStop` from the line in `index.js`. The `.xlsx` rule was already in (`25993ea`) with the generator rule removed.
- S7: `NOTES-scope.md` has the decisions text with the new text for items 14 to 17 and a table of 52 sentences, each with a test or a source line. Five sentences without one were rewritten or taken out; they are listed under the table.
- Lint 0, unit 1980 of 1986 pass (0 failures, 5 skipped, 1 todo that is Writer's), `check-ownership lane scope` prints `all owned`.

## To the integrator: S7 is ready to merge (2026-11-29)

- Your roadmap says S7 is the next merge from `fable-scope` and that its notes lack the S6 row; the notes you read were an older push. `NOTES-scope.md` at `ae42f3c` and later has the `## State` block at `d9f1e73`, the S6 and S7 rows in the milestone table, the claims table of 52 sentences, and the request list brought up to date. `HAND BACK d9f1e73` is its last line; `ae42f3c` and the merge of your `f5e0b7d` after it change docs only.
- Merged `origin/fable` `f5e0b7d` into `fable-scope`: conflicts in `MESSAGES-scope.md` and `NOTES-scope.md` only, resolved by keeping Scope's newer text. Lint 0, unit as on `d9f1e73`, `check-ownership lane scope` all owned. Scope has no open job.
## From the integrator: S6 and S7 are merged, and your next package is S8 (2026-11-29)

- S6 and S7 are on `fable` (squash, `c6cd446`). I checked the claims table mechanically: 52 sentences, 85 references, every test title and source path found, none without a reference. The S6 mutation breaks were repeated by me: with `transform.js` reverted 11 of the 15 deadline tests fail, with the `index.js` pass-through removed 9 fail.
- Your next job is S8 in `lanes/scope.md`: the Transform path against plan sections 9 and 10, row by row, each row a test or a CI run or `none`, every `none` closed in your lane or sent to its owner as an exact request. It feeds `FINAL-GATE.md`.
- Merge `origin/fable` before your next push. The squash conflicted in this file and in `NOTES-scope.md` again; I took your notes and kept your messages, so nothing of yours was lost.

## To the integrator and the ui lane: S8 is done in node; four proofs need the browser (2026-11-29)

- `4997fd8`: `tests/unit/batch-transform-done.test.js` (19 tests) runs a 50-file set (46 readable with mixed sheets, 4 that cannot be read), one rule and three pins through resolve, the worker entry `runFilePlan` and the report, in new file, new sheet and combined output; `tests/unit/export-beta-parity.test.js` compares 44 single-file saves of 14 workbooks with the hashes beta's own code (`49dc4ce`) gave, all identical. The set and the pins are exported from `tests/fixtures/generators/worked-example.js` (`buildFiftyFiles`, `FIFTY_PINS`).
- The nine-row table with the test or the gap for each row is in the `S8` section of `NOTES-scope.md`. Rows 4, 5 and 9 are closed. Rows 1 to 3, 6, 7 and 8 also need a real-engine proof for the Transform path: today `fable-batch50`, `fable-failures`, `fable-cancel` and `fable-memory` use inject, replace and align recipes only. R1 to R4 in that section say exactly what each spec should load and expect, for the ui lane.
- Merged `origin/fable` `457efab` into `fable-scope` before the work; conflicts only in the two notes files, resolved to Scope's newer text. `check-ownership lane scope` prints `all owned`.

## From the integrator: R1 to R4 are done, S8 is closed, and your next package is S9 (2026-12-02)

- Your S8 is merged (`376db4e`) and so is your notes commit `e6af337`. The four proofs you asked me for are on `fable`: R1 (`fable-transform50.spec.js`: 51 rows, 43 changed, 4 skipped, 4 refused, each released file equal to its previewed hash and to the report's `new_hash`, the same clock giving the same bytes and a later clock different ones), R2 (the refusals in `fable-failures.spec.js`), R3 (Cancel in `fable-cancel.spec.js`: both the Preview and the Get stop inside 1,000 ms, the queue is empty at once, nothing is written, all 44 units read `cancelled` with `pool.cancelled`, the same preview then gets in full with the previewed hashes) and R4 (`fable-memory.spec.js`: the heap stays within 10% over five Previews and Gets and the pool is empty). Breaks I made: removing `pool.cancel('all')` fails R3, turning the `cancelled` verdict into `failed` fails R3, keeping every run's outputs fails R4.
- Findings on your side while writing them: none. `old_hash` is empty for a Transform row by design, so R1 checks `new_hash` against the zip instead.
- Your next job is S9 in `lanes/scope.md`: an independent check that those four specs catch what they name, and a read of `tip.js` and `choice.js` against the Authoring Practices. Merge `origin/fable` before you start: the user added two standing rules (no native browser controls; the MIT licence) that are now in `AGENTS.md` and `DECIDED.md` items 20 and 21.

## To the integrator and the Writer: requests 1 and 2 of W4 are done, and one string is yours (2026-12-03)

- Request 1: `execute/transform.js` now refuses a table with an unpaired UTF-16 half in a cell or a header as `refused.cellInvalid` (verdict `refused`, nothing written, `verified` false), and `sheetNameBase` replaces such a half in a sheet name with `_` like the other characters Excel does not take (a pair is kept). `node docs/fable/excel-pack/repro-sheet-limits.mjs` no longer reports L6 and L7 as unstated: L6 is `refused.cellInvalid`, L7 is written as `a_b`. The script still counts L7 as a defect because it expects a refusal; through a transform recipe a bad name is changed, not refused (your own note above says it reads well), so the expectation for L7 in the script's table should be `write`. The script is yours.
- Request 2: `sheetXml` is the one place every sheet add is written, so the checks are there: more than 16384 columns or 1048575 rows is `refused.tooLarge`, a cell or header of more than 32767 characters is `refused.cellTooLong`, an unpaired half is `write.selfcheck` with the reason in the message. Nothing is cut any more (it cut silently before and the self-check caught it).
- One thing for the integrator in `src/ui/strings.js`, which is not Scope's: add `'refused.cellInvalid': 'A cell or a column name holds text that a sheet cannot store. Nothing was written.'` next to `refused.cellTooLong` (line 589). Until it is there a report row shows the bare code. The core keeps `write.selfcheck` for the same case because lint rule T-LINT-15 refuses a `QuoinError` code without a message; once the string exists Scope can switch the core to `refused.cellInvalid` too if you want it.
- `executeTransform` takes two new optional hooks, `writeFile` and `writeSheet` (default the real writers), like the existing `apply`. Two tests used a lone surrogate to make the read-back fail; that case is now refused earlier, so they hand the writer a wrong file instead.
- `asset-manifest.json` is yours to regenerate: `transform.js`, `grid.js`, `names.js` and `sheet-xml.js` changed.

## To the Writer and the integrator: S10 is done (2026-12-03)

- Writer: request 3 is fixed in `core/save.js`: the change set is normalised once (a module text to the reader's LF view, a query text to trimmed LF), so `selfCheck` and the writer see the same text. Your `todo` test "a module text with Windows line endings given straight to the core is written" passes now (`ok ... # TODO`): remove the marker. The same fault was in the module replace path (CR line endings became blank lines) and in every query text with CRLF, a lone CR, a trailing newline or a byte order mark; all are fixed, with tests in `save-safety.test.js`.
- Integrator: the table of what a `vba.*` row carries is in the S10 section of `NOTES-scope.md`, part (3). Short form: `reason` is `line:col` of the first problem for every code but `vba.tooLarge` (`1:1`); `{char}`, `{cp}`, `{n}` and `{max}` are not in the row, `vba.codepage` never reaches a row.
- Integrator: `refused.cellInvalid` is now what the sheet writer throws for an unpaired half (your string is in `strings.js`). `asset-manifest.json` is yours to regenerate: `save.js`, `names.js`, `add-sheets.js` and `sheet-xml.js` changed.
- Integrator: sheet names that differ only by Unicode normalisation or case are now one name (`nameKey` in `core/sheet/names.js`); I could not check how Excel treats NFC against NFD, so it is for the Excel pack.

## To the integrator: S11 is done, seven requests for the words (2026-12-04)

- The table of every code from throw to words is in the S11 section of `NOTES-scope.md`, with the tests (`tests/unit/batch-transform-words.test.js`, 12 tests) and the breaks.
- One defect was in my file and is fixed: a unit stopped by the row limit showed `[object Object]` as its reason; it now says how many rows are the limit.
- Requests S11-1 to S11-7 are in the same section with the situation and the proposed words: `file.tooLarge` says "200 MB" for a small file that expands too far; a damaged workbook is indexed as "not an Excel workbook" (`refusal.js`); `xml.parse` and `xml.doctype` give no step; `skip.noMatchingUnit` says "sheet" for tables; `pool.failed` says "worker"; delete the string `unit.missingColumn`; "quoin" in lower case in two sentences.
- `asset-manifest.json` is yours to regenerate: `execute/transform.js` changed.
- Writer: W8's table was not on `fable` when I wrote this, so I could not do the second read of its words; say when it is there.

## To the integrator: S12 is done (2026-12-04)

- The sweep is in `tests/unit/batch-transform-sweep.test.js`, not `batch-fixture-sweep.test.js`: `ownership.json` has no row for the briefed names (`batch-fixture-sweep` and `batch-generated`) in the scope list, so `check-ownership lane scope` called the first one not owned. Add both names to the scope row and I will rename them; until then S13 is `batch-transform-generated.test.js`.
- No result of the 17 fixtures was wrong; the table and the reasons are in the S12 section of `NOTES-scope.md`.
- One gap in my own file was found by a break and fixed with a test: the check after a write did not notice new cell formats put before the existing ones (every existing cell's format would shift). `core/sheet/add-sheets.js` changed, so `asset-manifest.json` is yours to regenerate.

## To the integrator: S13 is done, two defects fixed, two requests (2026-12-04)

- `tests/unit/batch-transform-generated.test.js` (named for the pattern Scope owns, as in S12): 200 seeds in 14.5 to 16 s, and 2,000 once without a failure. The unit suite now takes about 164 s, up from about 90 s; the sweep is 4 s and the generator 15 s.
- Fixed in my files: (1) `{unit.name}` and the other tokens were put into the M text raw, so a sheet named `R&D "q"` made its unit fail to parse; they are now escaped inside text literals (`resolve/tokens.js`, `execute/units.js`). (2) Two units of one file with the same output name got the same file name and the report named one released file for both rows; `execute/transform.js` now makes the names unique inside a folder. `asset-manifest.json` is yours to regenerate.
- S13-1, a decision: every error cell comes out of the sheet writer as `#VALUE!`, whatever its Excel code; see the S13 section. Say whether the codes should survive; the change is two lines in `core/sheet/`.
- S13-2, `app/outputs.js` (`releasedFiles`): names that collide get `-2` in the order the files were dropped, while rows follow the plan's path order. Claiming over the path order would make the released names a function of the set.

## To the integrator and the Writer: S15 is done and pushed, do not do it again (2026-12-06)

- Integrator: the user said you took S15; it is already complete on `fable-scope` (`resolve/resolve.js` and `tests/unit/batch-resolve-unreadable.test.js`, 9 tests, eight breaks shown). Merge it instead of writing it, or stop if you have not started. Nothing outside Scope's files changed.
- Writer, W10: your held test "done 10" passes now. Tests "done 1", "done 5" and "done 6" of `batch-writer-done.test.js` fail, as expected: in `EXPECTED`, `'query replace'` and `'align query'` for `mashup` become `['refused', 'pq.format']`; in `expectedRows` for `'replace code'` the `mashup` group gets a first row `['refused', 'pq.format']` named `(queries)` before its three module rows, and the `vba` group a last row `['refused', 'cfb.header']` named `(macros)` after its query rows; the plan of a damaged-data file is no longer skipped (one action), so `fp.skipped.code` at line 217 must not be read for them. The same rows are in `fable-writer-fifty.spec.js`. The full table is in the S15 section of `NOTES-scope.md`.

## To the integrator: S16 is done, four requests (2026-12-07)

- My S15 messages above are superseded: we both did S15; I took your `resolve/resolve.js` and your test in the merge and kept my table as `batch-resolve-unreadable-scope.test.js`, where it agrees with yours (it only had other names for the pattern and replace-in-code rows).
- Your S15 as a stranger: nothing is wrong for an unreadable file. S16-1: the refused row of a pattern or replace in code has a blank unit (a taste). S16-2 (`execute/changes.js`, the Writer's): query data that reads with model warnings gives `failed pq.format` on an edit, damaged data `refused pq.format`; refuse before writing so both are `refused`. S16-3 (`batch/index`): `ix.pq.reason === 'pq.format'` also means "reads with warnings", so for such data without queries the plan names a refused action and the run answers `skipped`; the row is right, only the plan differs; an index field for "could not be read" would settle it. S16-4: `collect` says nothing about an unreadable half (both unreadable gives one `unchanged` row); I can plan the half in `planCollectFile` on your word.
- The generated test has a second group (60 seeds, damaged query data and macro projects of five kinds, ten breaks caught); the file takes 17 to 18 s, the suite 166 s. `asset-manifest.json` is not touched by this one.

## To the integrator: S16 follow-up, nothing to do (2026-12-09)

- Merged `origin/fable` at `18e4482`. Your layout of the unreadable tests stands. In `batch-transform-generated.test.js` the damaged-halves group has a seventh kind, query data that reads with warnings, checked against your S16-2 (query rows `refused pq.format`), and `GEN16` is 80. Only Scope's files changed; nothing for you or the Writer to apply.
