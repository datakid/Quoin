# Notes: scope

## State
Updated: 2026-11-29 at 25993ea
Milestone: S1 to S5 and the DECIDED 14 follow-up (all done)
Last green commit on my branch: 25993ea (local: lint 0 findings, unit 1942 tests, 1936 pass, 0 fail, 5 skipped, 1 todo that is Writer's; CI green on it)
Next action: `git fetch origin`, merge `origin/fable`, read the new lines of `MESSAGES-scope.md` for answers to requests 4 and 5 below, do what they say; with no answer, no job
Blocked on: the integrator, for requests 4 and 5 (cancelled rows per unit, the stop inside a transform file); the user and real Excel for the packs
Uncommitted work: none

Scope's side of the hand-over: what was done and how it was checked, and what belongs to another owner as exact requests. `HAND BACK` is the last line.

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

Unit on `25993ea`: 1942 tests, 1936 pass, 0 fail, 5 skipped, 1 todo (Writer's second pack kit). CI was green on `940a3b8`, `1ab7281`, `bf86af4`, `0c3546a`, `6f84630` and `25993ea`.

## Requests for other owners (exact)

1. Fixed by the integrator on `fable` (`96eae75`). Was: `src/app/outputs.js`, `releasedFiles` → `claim`: cut the stem to `120 - ext - suffix` code points before adding `-N`, as `NameBook.file` in `names.js` does. Today a collision gives 122. Repro: `todo` test "a released file name that collides stays within 120 code points" in `batch-resolve-properties.test.js`; delete `todo` when fixed.
2. Fixed by the integrator on `fable` (`96eae75`). Was: `src/core/filename.js`, `sanitizeFileName`: add the `_` before a reserved Windows name before the cut to 120, not after. Today `NUL.` plus 200 characters gives 121. Repro: the second `todo` test in the same file.
3. Decided (`DECIDED.md` item 14) and done in `25993ea`: `resolve` appends `.xlsx` to a filled new-file name that does not end in it. Was: a custom new-file output name without an extension gives an output without one, and a unit name ending in a dot gives a path ending in a dot. Either the recipe editor requires `.xlsx`, or `resolve.js` appends it when the filled name lacks `.xlsx` or `.xlsm`. Scope does the second on your word.
4. `src/app/outputs.js`, `reportRows`: one `pool.cancelled` row per unit of a cancelled file (`fp.units` is known), not one per file. 180 cancelled files of 4 units give 180 rows for 720 units. `batch-scale.test.js` asserts one row per file today; change that line with the fix.
5. A stop reaches a transform file only between files: `executeFile` does not pass `shouldStop` to `executeTransform`, and `executeTransform` does not give a stop to `runFileUnits`, which takes `isCancelled`. Decision: what a unit stopped part way reports (`failed` with `m.timeout`, or `cancelled`). Scope does the `executeTransform` half; the line in `index.js` is yours.
6. `docs/fable/ownership.json`: add `tests/unit/batch-scale.test.js` to the Scope row.
7. Strings for the codes the tree emits that `src/ui/strings.js` does not have (table below). `unit.notTable`, `unit.binding`, `unit.nameCollision` and `unit.missing` show their detail as the row reason, so use `errorMessage(code, { detail })` for them.
8. Preview stall at 2,000 files is not `resolvePlan` (20 to 25 ms; 41 ms at 5,000): look in `plan-run.js` or the ui with a browser profile. Details in `MESSAGES-scope.md`.
9. Excel pack, for the person with desktop Excel: a sheet name of 16 emoji added to a copy (Excel counts UTF-16 units; names are now cut to 15 emoji), and Writer's findings 3 and 4 (`docProps/app.xml` titles, `codeName` for a new sheet in a macro workbook). `scripts/make-excel-pack-scope.mjs` cannot run on this tree (it needs the held in-place and compute paths); delete it or leave it for when they return.
10. Already applied by the integrator and no longer open: the two lines in `execute/index.js` and the four e2e lines for D3 (CI green on `e4688ef`).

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

**D1. Tokens in injected text.** The four tokens `{file.name}`, `{file.folder}`, `{unit.name}` and `{unit.index}` work in the text of an injected query or module, as they do in a transform recipe's query and output name. They do not work in the `with` text of a replace. For an inject the unit is the workbook: `{unit.name}` is the file's name without its extension and `{unit.index}` is 1. A token that is not one of the four is a planning error, `recipe.token`, and nothing is changed. Braces that M and VBA use for lists, records and lookups are left alone.

**D3. A missing column skips the unit.** A unit whose query names a column or field its table does not have is a skipped unit, not a failed one. Row verdict `skipped`, reason code `skip.missingColumn`, and the reason is the engine's message, which names the column, so it is never silent. The other units of the file still land. A query that reads a missing field of a record is treated the same way. The old idea of falling back to inject only is dropped.

**Units.** A scope picks the units of each file: worksheets or tables, or the whole workbook. A pin on a file beats the scope rule for that file. An exclude beats an include by pattern or by position and does not promote the next sheet; a pin on the same name still wins over an exclude. The header-row filter applies to tables only, so using it with a sheet scope is a planning error. A sheet unit is its used range with columns `Column1` to `ColumnN`, no header row is guessed. A table unit is the table.

**Chain.** A file's units run in index order. A unit may read an earlier unit's output through `Excel.CurrentWorkbook()` by the output name the plan gives that unit. Nothing is shared between files. An output named like a table of the workbook is not offered to later units and is flagged `output.nameTaken`.

**Output naming.** New file: the template `{file.name}__{unit.name}.xlsx` unless the recipe gives one; a taken name gets `-2`, `-3` without regard to case, across the whole run. New sheet: each unit adds one sheet to a single copy of its source workbook, named `Result` unless the recipe gives a name; a taken name, including the workbook's own sheet names, gets `-2`, `-3` without regard to case, and a sheet name is cut to at most 31 UTF-16 units without splitting a character (Excel counts UTF-16 units, so emoji count twice; cutting by units is the safe direction whichever way a given Excel counts); the copy is named by `suggestedFileName`; units that fail or do not fit a sheet add nothing, and no usable unit means no copy. Combined: one workbook for the whole run, `Combined.xlsx`, with one sheet per unit, named `{file.name}__{unit.name}` unless the recipe gives a name and made unique the same way.

**In place and Excel compute.** Both are held. A recipe that asks for either gets a `refused` row for every unit and nothing is written. In place waits for the real-Excel check X03 to pass in desktop Excel; if it fails it moves to the next version. Excel compute is held with it. Nothing in the tree writes in place or lets Excel run a query on open.

**Sheets added to a workbook are checked against what the writer declared.** A sheet written into a copy of a workbook changes four parts: `xl/styles.xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` and `[Content_Types].xml`. The writer declares, for each, the text it wrote and the fragments it inserted. After the write the check requires each part to equal the declared text and to equal the original once only the declared fragments are removed, with the counts of the lists whose count was edited compared last and each such count equal to the number of its children, and requires the new sheet's part to have a content type. A workbook with no `numFmts` element takes a sheet like any other; the old rule stripped counts before it looked for the fragments and refused it with `check.part xl/styles.xml`. A part that an earlier writer had already changed in the same save is compared against the text it had before the sheets were added.

## Open

- Real Excel for both packs; F3-08 and F3-09 until X03 passes; decision 2 of `HANDOVER.md` (the 15-line report) needs the user.

HAND BACK 25993ea
