# Notes: docs lane

Written by the docs lane only. The integrator reads this and moves what matters into PROGRESS.md and MANAGER.md.

Brief: docs/fable/lanes/docs.md

## State
Updated: 2026-12-03 on top of d76b9bc
Milestone: D1, D2 and D3 are done. D4 is next.
Last green commit on my branch: b141e9c on `fable`, which merged my branch through 413fa56 (`browsers` Firefox 0 failed, WebKit 0 failed). The docs lane changes no code.
Next action: D4, the last item of `docs/fable/lanes/docs.md`.
Blocked on: nothing
Uncommitted work: none

## Changes

| Milestone | Files | Commits | Command and result |
|---|---|---|---|
| D1 README | `README.md` | the commit this file is in | `npm run test:lint`: 0 findings. `npm run test:unit`: 1980 of 1986 pass, 6 skipped, 0 failed. The five recipe examples were taken from the README text and parsed with `parseRecipe`: all five accepted with no warnings. The error table was generated from `ERRORS` in `src/ui/strings.js` by grouping codes with the same message: 124 codes, 97 messages. |
| D1 License | `README.md` | the commit this file is in | `## License` at the end of the README, in the words DECIDED.md item 21 gives: "MIT. See `LICENSE`. Bundled third-party components keep their own licences." `node tests/lint/run.js`: 0 findings. `npm run test:unit`: 2050 of 2056 pass, 5 skipped, 0 failed (`licence.test.js` T-LIC-1 to T-LIC-3 pass). |
| D2 decisions | `docs/decisions.md` | the commit this file is in | Entries 27 to 35 added to the 26 that existed: the copy gap, the items of `DECIDED.md` (22 at first, 23 and 24 added after the merges of 2026-12-03), D1 to D6, Scope's S5 text, Writer's W5 checks, the squash, the ownership model, the ui engine findings, and what is held or open. `node tests/lint/run.js`: 0 findings. Checked for this entry: all 52 rows of Scope's claims table were re-read mechanically (71 test references found in their files, 5 source references exist, the one parametrised title read by hand); all 22 commit hashes in entries 27 to 35 exist and all 20 test files they name exist; `git log origin/fable -S allowInPlace -- src` is empty, so the held code is not on `fable`; the copy gap was read in `selectionTsv` in `src/ui/grid.js`. |
| D3 final gate | `docs/fable/FINAL-GATE.md` | the commit this file is in | Sections 9 and 10 as tables, 7 every-phase rows, 21 phase-line rows, 8 section 10 rows, the two rules of 2026-12-01, and the user's list. Ran on `d76b9bc`: `git diff 9afea2a HEAD -- package.json` (only the licence and two test scripts), `grep` for network calls in `src` (none), `STORAGE_KEYS` in `tests/lint/checks.js` and the `quoin.` keys in `src`, `git diff --diff-filter=D` on `tests` (no test file deleted), test titles at `9afea2a` against now by script (3 absent), skip markers at both (0 and 7), removed assertion lines in modified test files (11 in 7 files), `node tests/lint/run.js` (0 findings), `npm run test:unit` (2073 tests, 2067 pass, 0 fail, 5 skipped, 1 todo). Rows taken from lane records and not re-run: the break proofs of the Writer, Scope and integrator lanes, and the claim that the parity spec covers every row of Fable section 6.1. Open: the reviewed baselines. User: the by-hand slice, real Excel. |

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
## Open

- D1 describes the beta behaviour in the sections above it ("What it does") unchanged, except that the library count was re-checked against `docs/m-coverage.md`.
- The README says nothing of Excel having opened an output, because `docs/observations.md` is the record and it is D3's. D1 only says that in-place and Excel compute are held.

## Needed from another owner

- No test checks that the README has a `## License` section. The docs lane writes no tests. If the integrator wants one, it is a `T-LIC-4` in `tests/unit/licence.test.js` that matches `/\n## License\n\nMIT\. See `LICENSE`\./` against `README.md`, and DECIDED.md item 21 gets its test column filled with it.
