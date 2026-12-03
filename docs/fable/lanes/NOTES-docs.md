# Notes: docs lane

Written by the docs lane only. The integrator reads this and moves what matters into PROGRESS.md and MANAGER.md.

Brief: docs/fable/lanes/docs.md

## State
Updated: 2026-12-03 on top of d76b9bc
Milestone: D1, D2, D3 and D4 are done. The docs lane has no queue left.
Last green commit on my branch: b141e9c on `fable`, which merged my branch through 413fa56 (`browsers` Firefox 0 failed, WebKit 0 failed). The docs lane changes no code.
Next action: none in the docs lane. Fetch and merge `origin/fable` when the integrator asks; apply the D4 text only when `RESULTS.csv` comes back.
Blocked on: nothing
Uncommitted work: none

## Changes

| Milestone | Files | Commits | Command and result |
|---|---|---|---|
| D1 README | `README.md` | the commit this file is in | `npm run test:lint`: 0 findings. `npm run test:unit`: 1980 of 1986 pass, 6 skipped, 0 failed. The five recipe examples were taken from the README text and parsed with `parseRecipe`: all five accepted with no warnings. The error table was generated from `ERRORS` in `src/ui/strings.js` by grouping codes with the same message: 124 codes, 97 messages. |
| D1 License | `README.md` | the commit this file is in | `## License` at the end of the README, in the words DECIDED.md item 21 gives: "MIT. See `LICENSE`. Bundled third-party components keep their own licences." `node tests/lint/run.js`: 0 findings. `npm run test:unit`: 2050 of 2056 pass, 5 skipped, 0 failed (`licence.test.js` T-LIC-1 to T-LIC-3 pass). |
| D2 decisions | `docs/decisions.md` | the commit this file is in | Entries 27 to 35 added to the 26 that existed: the copy gap, the items of `DECIDED.md` (22 at first, 23 and 24 added after the merges of 2026-12-03), D1 to D6, Scope's S5 text, Writer's W5 checks, the squash, the ownership model, the ui engine findings, and what is held or open. `node tests/lint/run.js`: 0 findings. Checked for this entry: all 52 rows of Scope's claims table were re-read mechanically (71 test references found in their files, 5 source references exist, the one parametrised title read by hand); all 22 commit hashes in entries 27 to 35 exist and all 20 test files they name exist; `git log origin/fable -S allowInPlace -- src` is empty, so the held code is not on `fable`; the copy gap was read in `selectionTsv` in `src/ui/grid.js`. |
| D3 final gate | `docs/fable/FINAL-GATE.md` | the commit this file is in | Sections 9 and 10 as tables, 7 every-phase rows, 21 phase-line rows, 8 section 10 rows, the two rules of 2026-12-01, and the user's list. Ran on `d76b9bc`: `git diff 9afea2a HEAD -- package.json` (only the licence and two test scripts), `grep` for network calls in `src` (none), `STORAGE_KEYS` in `tests/lint/checks.js` and the `quoin.` keys in `src`, `git diff --diff-filter=D` on `tests` (no test file deleted), test titles at `9afea2a` against now by script (3 absent), skip markers at both (0 and 7), removed assertion lines in modified test files (11 in 7 files), `node tests/lint/run.js` (0 findings), `npm run test:unit` (2073 tests, 2067 pass, 0 fail, 5 skipped, 1 todo). Rows taken from lane records and not re-run: the break proofs of the Writer, Scope and integrator lanes, and the claim that the parity spec covers every row of Fable section 6.1. Open: the reviewed baselines. User: the by-hand slice, real Excel. |
| D4 Excel sitting text | `docs/fable/lanes/NOTES-docs.md` (this section) | the commit this file is in | Exact replacement text for outcome A (no case marked `no`) and outcome B (some case marked `no`, by case), for the two README bullets, the first paragraph of "Waiting for real Excel", one new paragraph and the MX-3 row in `docs/observations.md`, and the 26 case ids with names. Checked: the kit built with `node scripts/make-excel-kit.mjs /tmp/kit.zip` (26 cases, 70 files); case ids and titles read from its `CHECKLIST.md`; `scripts/read-excel-results.mjs` read for the sentence it prints; the README lines 276 and 277 and the observations paragraphs quoted from the files; only MX-3 maps to a case (`scripts/make-excel-pack.mjs` line 83). Not run: the reader on a filled `RESULTS.csv`, because no result exists. |

## Claims in the README and where each is checked

| Claim | Where it is checked |
|---|---|
| Two or more workbooks or a folder build a set, one opens as before, the picker opens one workbook, a folder is read recursively | `src/app/main.js` (`this.input` has no `multiple`, `collectIntoSet`, `hasFolder`), `tests/e2e/fable-shell.spec.js` |
| A file that is not an `.xlsx .xlsm .xltx .xltm` workbook is listed as Skipped with its reason | `file.unsupportedExtension` in `src/ui/strings.js`; `tests/e2e/fable-matrix.spec.js` (skipped and refused rows read in words) |
| Dropped workbooks are never opened for writing | `src/app/main.js` reads files only; outputs are new files, `tests/e2e/fable-get.spec.js` |
| Index pool of up to four workers, fewer on few cores or little memory, a memory budget of 768 MiB or 384 MiB | `poolSize`, `lowMemory`, `budgetFor` in `src/app/pool.js` |
| The top bar shows the file and query counts; a chosen file opens beside the list with an All files button | `tests/e2e/fable-shell.spec.js`, `tests/e2e/fable-visual.spec.js` |
| Recipe pane: Load recipe, Preview, Get, Get into a folder only where the browser has a folder picker, Save in this browser, Download recipe file, Saved recipes with Use and Delete, Tokens | `src/ui/set/recipe-panel.js` (`folderBtn` hidden unless `canPickFolder`), `src/app/folder-output.js` (`hasDirectoryPicker`), `tests/e2e/fable-recipes.spec.js` |
| Versions panel groups queries and modules by name and content with a file count, and shows a diff against the most common version | `tests/e2e/fable-variants.spec.js` |
| Result rows with an unchanged verdict are hidden with a count and a Show unchanged rows button, and the report keeps every row | `tests/e2e/fable-matrix.spec.js` (hidden by default, report CSV holds every row) |
| Selecting a row shows what would change | `tests/e2e/fable-row-diff.spec.js` |
| Grid keys: arrows, Home, End, PageUp, PageDown, Ctrl+Home, Ctrl+End, Shift to extend, Ctrl+A, Ctrl+C | `tests/e2e/fable-matrix.spec.js` (U5 tests) |
| Below 900 px the panes stack and the screen scrolls | `styles/set.css` (`max-width: 899px`), `tests/e2e/fable-responsive.spec.js` (320, 375 and 768 px) |
| Selection and focus keep an outline or a rule as well as their colour in forced colours and in the dark theme | `styles/grid.css`, `tests/e2e/fable-matrix.spec.js` (U4 tests) |
| A recipe file is at most 256 KB | `RECIPE_FILE_MAX` in `src/app/recipe-files.js`, `recipe.tooLarge` |
| A recipe dropped with files loads and goes to Preview; dropped alone onto an open set it only loads; with no set or with a single workbook open it is refused | `dropWithRecipe` in `src/app/main.js`, `dropRecipeAlone` and `dropRecipeOpen` in `src/ui/strings.js`, `tests/e2e/fable-recipes.spec.js` |
| Recipe kinds collect, inject, replace, align and transform, their needs, and the shared fields scope, overrides, output, compute and more with their values and defaults | `src/batch/recipe/recipe.js` (`normalise`, `normaliseScope`, `normaliseOutput`, `normaliseMore`), `tests/unit/batch-recipe.test.js`; a minimal transform recipe parses with the default scope of the whole workbook and no output, and resolves to an action with `output: null` |
| A field Quoin does not know is ignored with a warning | `known()` in `src/batch/recipe/recipe.js` |
| Tokens `{file.name}`, `{file.folder}`, `{unit.name}`, `{unit.index}` | `recipeTokenWhat` in `src/ui/strings.js`, `src/batch/resolve/tokens.js` |
| The five JSON examples are accepted with no warnings | parsed from the README text with `parseRecipe` |
| Verdicts are changed, unchanged, skipped, refused, failed, cancelled and not released | `VERDICTS` in `src/app/plan-run.js`, `VERDICT_TEXT` in `src/ui/set/result-matrix.js` |
| Get writes `Inject`, `Replace`, `Align` or `Transform` `<date>.zip` with `report.csv` and the changed workbooks, or the same into a folder | `planZipName` and `buildPlanOutput` in `src/app/outputs.js`, `recipeGotFolder` in `src/ui/strings.js`, `tests/e2e/fable-get.spec.js` |
| A workbook is released only after being rebuilt, read back and checked, with the bytes Preview described; stopping leaves complete files; one question for signed projects | `tests/e2e/fable-get.spec.js`, `tests/e2e/fable-cancel.spec.js`, `docs/fable/DECIDED.md` |
| Export everything writes `Collect <date>.zip` with `index.xlsx`, `report.csv`, and per workbook `queries/` as `.m` and `modules/` as `.bas`, `.cls` or `.frm` | `buildCollectOutput` in `src/app/outputs.js`, `src/batch/execute/collect.js`, `queryFile` and `moduleFile`, `tests/e2e/fable-collect.spec.js` |
| `index.xlsx` columns file, name, kind, load target, hash | `INDEX_COLUMNS` in `src/app/outputs.js` |
| Transform output modes newFile, newSheet and combined, with the file names `{file.name}__{unit.name}.xlsx`, `{file} (edited)` and `Combined.xlsx` | `src/batch/resolve/resolve.js`, `src/batch/execute/transform.js`, `tests/e2e/fable-transform.spec.js`, `fable-transform-sheet.spec.js`, `fable-transform-combined.spec.js` |
| inPlace and compute excel are refused row by row | `refused.inPlaceHeld` and `refused.excelComputeHeld` in `src/ui/strings.js`, `docs/fable/DECIDED.md` (question 6) |
| The report columns and their order | `REPORT_COLUMNS` in `src/batch/execute/collect.js`, `fakeRows` in `tests/e2e/fable-matrix.spec.js` |
| All 124 error codes and messages | generated from `ERRORS` in `src/ui/strings.js`, which `tests/unit/errors.test.js` (T-E-11) keeps in step with the code |
| Each limit in the table | `src/core/limits.js` (file, parts, ratio, nesting, module and line sizes), `SORT_LIMIT` in `src/ui/grid.js`, `src/app/recipe-store.js` (50 recipes, 1,000,000 characters, 80 characters), `src/batch/recipe/recipe.js` (30,000 ms, 1,000,000 rows), `src/app/outputs.js` (1 GiB, 65,534 entries), the export limits and `MAX_CELL_TEXT` in `src/core/sheet/grid.js`, `src/core/sheet/names.js` (31 characters), `MAX_RELEASED_NAME` (120) |
| Storage: the three keys `quoin.theme`, `quoin.recipes` and `quoin.recent`, and nothing else | `STORAGE_KEYS` in `tests/lint/checks.js`, `src/app/main.js`, `src/app/theme-init.js`, `src/app/recipe-store.js`; `quoin.recent` is allowed and nothing writes it yet |
| The library has 545 entries: 511 full, 2 partial, 32 unsupported | `docs/m-coverage.md` |
| The browser suite runs on Chromium, Firefox and WebKit with the skips named | `.github/workflows/browsers.yml`, `docs/fable/lanes/NOTES-harness.md` |
| The licence is MIT, `LICENSE` holds the text, the two font licences stay in `public/fonts/` | `LICENSE`, `package.json` (`"license": "MIT"`), `public/fonts/LICENSE-*.txt`, `tests/unit/licence.test.js` (T-LIC-1 to T-LIC-3) |
## Prepared text for the Excel sitting (D4)

For the integrator, who owns `docs/observations.md`, to apply the day `RESULTS.csv` comes back. Nothing here is true until that file says so: apply a block only when the cells justify it, and run `node scripts/read-excel-results.mjs RESULTS.csv` first. Its output supplies every slot written `<READER>` below: after the line "Wording for docs/observations.md and the README sentence about real Excel:" it prints one sentence that starts "Checked in real Excel (<edition>): Of the N cases checked for a repair message, ..." and it counts empty cells as not checked. `<DATE>` is the day of the sitting and `<EDITION>` is the `excel-edition-and-version` cell. The text below was written against the kit that `node scripts/make-excel-kit.mjs` builds on `fable` at `d76b9bc`: 26 cases, 23 from `quoin-excel-pack.zip` and `X01` to `X03` from the committed second pack.

Where it goes, and what the text replaces. In `README.md` the bullet that starts "- Real Excel has been tried only informally." (line 276) and the bullet after it that starts "- Writing in place and Excel compute are held." (line 277). In `docs/observations.md` the first paragraph of "Waiting for real Excel" ("None of the manual checks in spec section 14.10 has been ticked off one by one."), a new paragraph after the paragraph that starts "On 2026-11-25 an agent with no Excel", and the MX-3 row. The 2026-11-24 and 2026-11-25 paragraphs stay as history.

### Outcome A: no case is marked `no`

README, replacing the bullet "- Real Excel has been tried only informally. ...":

> - Real Excel: on <DATE> a person opened the outputs of the 26 cases of the Excel kit in desktop Excel and recorded the result of each in `RESULTS.csv`. <READER> The case-by-case results are in [`docs/observations.md`](docs/observations.md).

Then the second README bullet depends on X01, X02 and X03:

- X01, X02 and X03 all `yes` in `opened_without_repair`, and the held code merged behind a test by the integrator first (that is a code change, not text): replace the bullet "- Writing in place and Excel compute are held. ..." with

> - Writing in place and Excel computing on open opened without a repair message in real Excel on <DATE> (cases X01 to X03 of the Excel kit, <EDITION>), and a recipe can ask for either.

- X03 empty or `cannot`, or X01 or X02 not `yes`: leave the bullet "- Writing in place and Excel compute are held. ..." exactly as it is.

observations.md, replacing "None of the manual checks in spec section 14.10 has been ticked off one by one.":

> The manual checks in spec section 14.10 are not ticked off one by one. The Excel kit's 26 cases are a different list: only MX-3 maps to one of them, case 01.

New paragraph, after the 2026-11-25 paragraph:

> On <DATE> a person ran the Excel kit (26 cases, built by `scripts/make-excel-kit.mjs`) in <EDITION> and recorded each result in `RESULTS.csv`. <READER> No case was marked `no`.

MX-3 row, by case 01:

- `opened_without_repair` is `yes` and the note does not mention `output-no-bindings.xlsx`:

> | MX-3 | Excel opens an edited workbook with its permission bindings written unchanged: case 01 of the Excel kit, <DATE>, <EDITION> |

- `yes` and the note says the first output was rejected and `output-no-bindings.xlsx` opened clean (case 01 then reads as a failure of the stored bindings; use outcome B for it and this row):

> | MX-3 | Excel rejected the edited workbook with its stored permission bindings and opened the copy without them (case 01 of the Excel kit, <DATE>, <EDITION>). Write length 0 for `PermissionBindings` and test again |

- `cannot` or empty: leave the MX-3 row as it is. No other MX row maps to a kit case; they stay "Not run".

### Outcome B: some case is marked `no`

The reader prints "Cases that failed:" with one line per failed check: the case, the pack, the step and the note. Turn those lines into `<FAILED>`, one clause per failed case, in the form `case <id> (<name from the table below>, <step>): <note>`, separated by semicolons, and "no note" where the person gave none. A case with two failed checks gets two clauses.

README, replacing the bullet "- Real Excel has been tried only informally. ...":

> - Real Excel: on <DATE> a person opened the outputs of the 26 cases of the Excel kit in desktop Excel and recorded the result of each in `RESULTS.csv`. <READER> Failed: <FAILED>. Each is an open defect, listed in [`docs/observations.md`](docs/observations.md).

The bullet "- Writing in place and Excel compute are held. ..." stays as it is, and so does the rule that no mode is built from a case that failed. If X03 is the failed case, replace it with

> - Writing in place and Excel compute are held. Case X03 of the Excel kit, an in-place output, failed in real Excel on <DATE> (<note of X03>), so a recipe that asks for either is refused row by row.

observations.md, replacing the first paragraph of "Waiting for real Excel" as in outcome A, and the new paragraph after the 2026-11-25 paragraph:

> On <DATE> a person ran the Excel kit (26 cases, built by `scripts/make-excel-kit.mjs`) in <EDITION> and recorded each result in `RESULTS.csv`. <READER> Failed: <FAILED>. These are open defects in the writer or in the kit, and none has been fixed or explained yet.

MX-3 row: as in outcome A. If case 01 is marked `no` in `opened_without_repair`, use instead

> | MX-3 | Failed: neither output of case 01 of the Excel kit opened without a repair message (<DATE>, <EDITION>). <note of case 01> |

### The 26 cases by the id in `RESULTS.csv`

| Id | What it is |
| --- | --- |
| `01-query-replace` | Replace a query |
| `02-query-add` | Add a query to a workbook that has queries |
| `03-query-add-excel-made` | Add a query to a workbook that Excel made |
| `04-query-remove` | Remove a query that Quoin added |
| `05-query-rename` | Rename a query that Quoin added |
| `06-query-replace-refresh` | Replace a query and make it refresh when the file opens |
| `07-query-add-awkward-names` | Add queries whose names need quoting |
| `08-module-replace` | Replace a module |
| `09-module-add` | Add a module |
| `10-module-remove` | Remove a module |
| `11-signature-removed` | Change a module in a signed macro project |
| `12-module-excel-made-replace` | Replace a module in an Excel-made macro workbook |
| `13-module-excel-made-add` | Add a module to an Excel-made macro workbook |
| `14-module-excel-made-remove` | Remove a module from an Excel-made macro workbook |
| `15-signed-add-remove` | Add and remove a module in a signed macro project |
| `16-module-locked-project` | A project locked for viewing must be refused |
| `17-replace-in-code` | Replace text in code |
| `18-new-file` | Transform: a new file per unit |
| `19-new-sheet` | Transform: a new sheet in a copy |
| `20-combined` | Transform: one combined workbook |
| `21-new-sheet-macro-workbook` | Transform: new sheets in a copy of a macro workbook |
| `22-new-sheet-signed-workbook` | A new sheet in a copy of a signed macro workbook |
| `23-new-sheet-emoji-name` | Transform: a new sheet named with 16 emoji |
| `X01` | Second pack: the query StudentResults, which reads the table StudentNames and keeps people aged 30 or more, refreshing when the file opens |
| `X02` | Second pack: a macro workbook where the table FinalTable has the columns of RawInput plus a column Pack |
| `X03` | Second pack: an in-place output, a small table written from E1 on Sheet1 (held until X01 and X02 pass) |

The names of `X01` to `X03` are worded from their checklist lines, not from a heading, because the kit gives them no title, and the kit does not say which of them test Excel computing on open and which test in place output. Case 16 has no output: the person makes the locked file, so a `yes` there means Quoin refused it and Excel opened the file unchanged.

## Open

- D1 describes the beta behaviour in the sections above it ("What it does") unchanged, except that the library count was re-checked against `docs/m-coverage.md`.
- The README says nothing of Excel having opened an output, because `docs/observations.md` is the record and it is D3's. D1 only says that in-place and Excel compute are held.

## Needed from another owner

- No test checks that the README has a `## License` section. The docs lane writes no tests. If the integrator wants one, it is a `T-LIC-4` in `tests/unit/licence.test.js` that matches `/\n## License\n\nMIT\. See `LICENSE`\./` against `README.md`, and DECIDED.md item 21 gets its test column filled with it.
