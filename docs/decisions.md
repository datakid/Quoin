# Decisions

Each entry records a place where the build differs from `docs/QUOIN_SPEC.md`, or where the spec left a choice open, with the reason.

## 1. A small XML scanner instead of `DOMParser`

The spec names `DOMParser` for XML. Quoin uses its own scanner in `src/core/xml.js`. Reasons: it runs in Node, so every part of the core is unit-tested without a browser; it records the byte span of every element and attribute, so edits are made as text splices and everything else in the part stays byte-for-byte identical (declaration, namespaces, attribute order, `mc:Ignorable`); and the same tokenizer streams large sheets. DOCTYPE and ENTITY are rejected before parsing, as the spec requires.

## 2. Operator precedence of `meta`

The spec's precedence list puts `meta` lowest. The official M grammar puts it between unary and multiplicative operators, and `as` and `is` below equality. The parser follows the official grammar, because queries written for Excel assume it.

## 3. `pq.trailing` and `pq.version` are warnings

Spec DM-1 says trailing bytes give an error, while S-4 and T-PQ-5 say reading still works and only writing is blocked. The parser records a warning, reading proceeds, and writeback refuses. Length overflow still throws `pq.length`.

## 4. Edits are trimmed at both ends

A query's expression span excludes surrounding whitespace, so a trailing newline typed in the editor cannot be stored. The editor text is trimmed at both ends before it is compared or written, and a difference in whitespace alone is not an edit. If the edit ends inside a `//` comment, a line break is added before the member's closing `;`, otherwise the terminator would become part of the comment.

## 5. Binding requests re-run the query

The spec has the worker pause and wait for a file. A synchronous interpreter cannot wait without `SharedArrayBuffer`, which needs cross-origin isolation headers that static hosts rarely send. The interpreter stops with a `NeedBinding` signal, the host asks for the file, and the run starts again with the binding in place. The result is the same for the user.

## 6. Time values

Date-times and durations hold their ticks as `BigInt`, because 100 ns ticks since year 1 exceed 2^53. Dates hold a day count and times hold ticks within a day as numbers.

## 7. Final partial OVBA chunk

A final chunk shorter than 4096 bytes that does not compress below 4096 bytes cannot be written as a raw chunk without zero padding. Source text never behaves like this, but the writer decompresses its own output and compares it with the input, and refuses to write if they differ.

## 8. Fonts

Atkinson Hyperlegible Next and Commit Mono come from the `@fontsource` packages (SIL Open Font License). The licence texts are in `public/fonts/`.

## 9. Fixtures

The spec asks for fixtures made in real Excel. No Excel was available. The fixtures are real Excel-saved files from public repositories (see `tests/fixtures/external/NOTICE.md`) plus synthetic variants produced by `tests/fixtures/generators/build.js`. Synthetic files are marked as such in `tests/fixtures/workbooks/README.md`. F-MIXED has three modules, not four.

## 10. Browser coverage

The spec asks for Chromium, Firefox, and WebKit. Only Chromium was available. The code uses standard APIs only (`CompressionStream`, `DecompressionStream`, module workers, `<dialog>`), but Firefox and WebKit runs are outstanding.

## 11. `frame-ancestors`

Browsers ignore `frame-ancestors` in a meta tag and log a console error. The meta policy omits it; `_headers` carries the full policy.

## 12. Rounding functions

`Number.RoundUp`, `RoundDown`, `RoundTowardZero` and `RoundAwayFromZero` are directed (ceiling, floor, truncate, away from zero), matching their documented examples. `RoundingMode.AwayFromZero` inside `Number.Round` rounds halves away from zero, which is how it is used in practice. The default mode is `ToEven`, as documented, and is on the list of things to confirm in Excel.

## 13. Cells in tables may hold unevaluated values

Table cells can hold lazy values so that one failing cell does not fail the table. `cell()` forces them. Any code that reads a table cell goes through it.

## 14. Not built

The lexer fuzz test runs 1,000 seeds of 4 KB and a few seeds of 1 MB, not 1,000 seeds of 1 MB.

## 15. What counts as a change

Query text is compared after trimming both ends through `normalizeQueryText` in `src/core/pq/section.js`; the session and the writer share that one function. VBA module text is compared exactly, without trimming, because leading whitespace and trailing blank lines are significant in a module.

## 16. Identity

The name stays quoin. The mark is a square ring with a solid sodium block replacing the bottom-right corner (`public/mark.svg`, `public/mark-dark.svg`, `public/favicon.svg`, `public/icon-maskable.svg`). The app embeds the mark with `<img>`, which cannot inherit `currentColor`, so there are two files with the ring in ink and in bone, and `src/ui/mark.js` swaps the `src` when the theme (explicit choice or system scheme) changes. `favicon.svg` is the only file with a `<style>` element: an SVG used as a favicon is a separate document, so the page policy does not apply to it, and the block inside follows the operating system colour scheme.

## 17. Palette and tokens

`styles/tokens.css` holds the ground, sodium, cobalt, minium and patina sets from `docs/next/02_IDENTITY.md`. Differences from that document, each forced by the contrast test or by the existing code:
- `--tide` is gone; its two roles fold into `--cobalt-ink` and `--cobalt-soft`.
- `--marker` is new: the selected-row bar. Sodium on the light grounds is about 1.5:1, so light uses the dark gold of `--sodium-ink` and dark uses sodium.
- `--readout-alert` is new: error text on the inverted status strip, which is dark in both themes, so `--minium-ink` cannot be used there.
- Dark `--line-strong` is `#5B6760` instead of `#4A544E` to reach 3:1 on both dark grounds.
- Radii are rounder than the document (8, 12, 16 and 22 px) and a pill radius is added; `--font-code` keeps Commit Mono; type tokens keep their existing split of size and line height.
- The sodium fill of the primary button is not paired for boundary contrast: the label is paired at well above 4.5:1 and the button is identified by its text.

## 18. Layout below 1024 px

The rail becomes a sheet opened from an Items button in the item header; selecting an item closes it. Below 700 px the wordmark and file size are hidden; below 640 px the Code and Result switch is shown and the Run bar stays visible in both panes. The grid rows of the main column are assigned explicitly so that a visible information strip cannot push the editor into the wrong row.

## 19. Visual baselines

`tests/__visual__` holds 36 baselines (nine states, two sizes, two themes) from Chromium on Linux with reduced motion and the status strip masked where it shows a duration. They are not platform-suffixed, so a different operating system will show small font-rendering differences; regenerate them with `npx playwright test tests/e2e/visual.spec.js --update-snapshots` after checking the screenshots by eye.

## 20. One line differ

`src/core/diff.js` holds the longest-common-subsequence matcher that `module-source.js` already used to place hidden `Attribute` lines, now shared with the Changes view and the printed diff. Above four million line pairs the middle of the text is not matched and shows as removed and added; the shared prefix and suffix are always matched.

## 21. Saving

When the browser offers `showSaveFilePicker` the workbook is written through it, read back from the handle and compared byte for byte before the status says it was saved; a mismatch is reported as `write.verify` and nothing is called saved. If the chosen entry is the file that was dropped in (known only when the browser gives a handle for a drop), a dialog asks before the original is replaced. Elsewhere the file goes through an `<a download>` and the status says only that it was downloaded. The feature is detected, never inferred from the user agent.

When a digital signature is removed on save, the rewritten `[Content_Types].xml` is written first and the signature parts and `vbaProject.bin.rels` are dropped; every other entry keeps its position and its original compressed bytes.

## 22. Printing: we own the pagination

A browser cannot repeat a footer row at the bottom of every printed page, cannot print page numbers (CSS margin boxes are not implemented in any shipping browser), cannot report the page count and cannot read the paper or orientation chosen in the print dialog. quoin therefore builds the pages itself: `src/core/print/layout.js` decides how many rows fit (pure, unit-tested in Node), `src/ui/print-render.js` builds one `.print-page` element per page with its own running head, repeated rows and a `Page N of M` foot, and the browser only has to put each element on one sheet.

- Lengths in the layout are integers in tenths of a millimetre. A page element is 0.5 mm shorter than the sheet so that rounding never pushes a blank page behind it.
- `@page` cannot read a custom property or a class. Paper and orientation are twelve named pages (`@page a4-landscape { size: A4 landscape; margin: 0 }`) selected through the `page` property on `.print-page`; margins are padding on the page element, so they are exact. A browser that ignores the `page` property prints on the default sheet and the panel says that the print dialog can override the choice.
- One stylesheet, `styles/print.css`, linked for all media: the preview on screen and the printed output share the same classes.
- Chosen rows per page win over the fit calculation. When the chosen number cannot fit at full height, the rows of that table are drawn smaller and the panel says by how much; nothing is clipped.
- Repeated first rows and last rows are taken out of the body and drawn on every page; row numbers stay true. The header is a real `<thead>`.
- Wide tables are split into column bands, printed band by band, each with the index column and the chosen sticky columns.
- Code is wrapped in `src/core/print/code-lines.js`; a wrapped continuation has a blank gutter and a hanging indent, so numbers stay true. Printed pages use light-theme colours on white paper whatever the app theme is.
- Above 20,000 rows the preview asks first and above 200,000 rows it refuses; both limits are in `src/core/limits.js`. Pages are built 25 at a time between animation frames.
- A print started from the browser menu without the preview (`beforeprint`) prints the open item's code, or its result when every row is already in memory.
- Fit columns to width is not offered; scale (60 to 140 percent) and column bands cover the same need.

## 23. Not built, so nobody tries it later

No PDF library in the app (the browser's Save as PDF is the supported route and G-6 forbids a dependency); no control over the file name of a printed PDF; no duplex, tray, copies or printer choice; no CSS margin boxes; no replacement for the browser's own headers and footers (the panel tells the user to turn them off).

## 24. Fable: a set of files, a worker pool and a set shell

These entries cover the Fable branch (`fable`, cut from `beta`). The plan is `docs/fable/01_PLAN.md` and progress is `docs/fable/PROGRESS.md`.

- Batch code lives in `src/batch/` and may import only `src/core/` and itself; workers import `src/core/` and `src/batch/`; the UI imports `src/ui/` and `src/core/`, with one named exception (`src/ui/wb/steps-panel.js` imports `matches` from `src/app/commands.js`). Lint rules T-LINT-18 to T-LINT-20 enforce the direction, keep DOM and worker globals out of `src/batch/`, and keep base64 helpers inside `src/core/`.
- The worker protocol for open, inspect, apply, cancel and progress is a set of pure message constructors and a validator in `src/batch/protocol.js`. A result buffer must own its whole `ArrayBuffer`, so transferring it cannot detach another view.
- A file index (`src/batch/index/`) is built from `openWorkbook`. A name that is a lock file or has an unsupported extension is refused before any bytes are read, on the main thread and again in the worker.
- Workers are pooled (`src/app/pool.js`): size `min(4, max(1, cores - 1))`, at most 2 on devices that report 4 GB or less; admission by an in-flight byte budget (768 MiB, or 384 MiB on those devices); a job larger than the budget runs alone; jobs queue in relative-path order. A worker that does not acknowledge a cancel within 1000 ms is terminated and replaced. The interactive `Runner` leases its own worker from the pool.
- A set (`src/app/set-session.js`) is a state machine with one active move at a time. A single dropped workbook still opens the workspace. With no workbook open, two or more files or a folder create a set; with a workbook open they are refused as before, so unsaved edits are never replaced.
- The set shell shows Files, Recipe and Result regions and a run bar. The start screen is unchanged.
- The `.github/workflows/ci.yml` workflow runs lint, unit and browser tests on every push to `fable`, and condenses the results into check annotations.

## 25. Fable Phase F1: Collect and Variants (read only)

- A recipe is data. `src/batch/recipe/recipe.js` parses the JSON of Appendix A with defaults, warns on unknown fields and on blocks that belong to another recipe kind, refuses newer versions, and serialises to one canonical form. Nothing in a recipe is evaluated.
- The resolver (`src/batch/resolve/resolve.js`) is pure: a recipe, the file indexes and a frozen time give a plan, independent of input order. Collect makes one workbook unit per usable file with one action per query and per module.
- Collect output equals the single-file "everything" zip byte for byte, because the worker uses the same `queryFile`, `moduleFile` and `zipFiles` and reads the zip back before releasing it. Every writer takes a frozen time, and the zip clock is built from its UTC parts, so the bytes do not depend on the machine's time zone.
- The Collect zip holds `index.xlsx`, `report.csv` and one folder per file that produced output, named after its path without the extension (`-2`, `-3` on collisions, compared without regard to case). `report.csv` carries timings, so it is the one entry that differs between two runs of the same set. A run over 1 GiB of compressed outputs or 65,534 entries is refused with `output.zipTooLarge`.
- The result table reuses the virtualised grid. A verdict is always a word; colour only adds to it.
- The Versions panel groups names by content hash; its diff text comes from running a Collect on one file through the worker pool, so no parsing happens on the main thread and the worker protocol did not change.
- "Read only" is tested: a run that spies on every file system write API sees no call, and the dropped files are byte-identical afterwards (`tests/e2e/fable-readonly.spec.js`).

## 26. Fable Phase F2: Inject and Replace

- A batch is three steps. The resolver turns a recipe and the set into a plan. The runner executes the plan. The report is read from the plan after the run. Preview and Get run the same executor with the same frozen time, so the bytes Preview describes are the bytes Get writes. A difference is `verify.planDrift`: that file is not released, its row reads not released, and the run is flagged.
- Preview never keeps bytes and a run never keeps text. `apply` takes `includeTexts` only in a preview and returns the before and after text of each query and module change, which feeds the per-row diff. The diff reuses the line diff of the Versions panel.
- Every output is verified before it is released: the rebuilt workbook is read back and compared with the original, and only the declared adds, replaces, renames, removes and the signature part may differ. Everything else must be byte-identical. A file that fails is reported and not written.
- Folder output writes each file after it is verified and aborts the stream on error or stop. Zip output is built at the end from verified files only. Both write `report.csv` with a row for every file in the set. A source file is never opened for writing; a test spies on the write APIs to show it.
- A stopped Get leaves only complete files. The preview table comes back and a note says how many workbooks went to which folder, or that nothing was written. A second run cannot start until the stopped one has finished the file it was writing.
- Verdicts are changed, unchanged, skipped, refused, failed, cancelled and not released. A file the recipe does not apply to is skipped; a file the recipe applies to but must not change is refused with its reason in words, with the detail in brackets.
- One confirmation per set names how many workbooks have a signed macro project, because editing removes the signature. The report marks each one. This rests on an earlier "approved" and is open to change once real Excel results are in.
- Removing or renaming a query that Excel made, not Quoin, is refused for now. The same applies: it stays refused until the real-Excel pack has been checked.
- Aligning a class or document module reads the collected file back through `moduleSourceOfFile`, which undoes the export header or footer that the index hash does not include. A module with characters outside ASCII is still refused at the align check, which is safe but not yet right.
- The grid ended a drag only when the button came up inside it; a plain click left drag mode on and repainted forever once rows were re-created. A pointer entering a cell without the primary button down now ends the drag.
- On a phone the set shell scrolls and every pane is as tall as its content. Before, the three rows were squeezed into the screen and the recipe's Versions list ran over the Result pane.
- Real Excel has not opened any output. `node scripts/make-excel-pack.mjs` builds a zip of inputs, outputs and a checklist for a person to open in Excel; nothing in it is marked verified.
- Transform can write a new sheet in a copy and Preview and Get handle it (F3-06). One copy per source workbook, named `{file} (edited).{ext}` beside the source, holds every original sheet and one new sheet per unit (`Result`, `Result-2`, and so on). A report row names the copy and its sheet as `path [Sheet]`.
- The first real-Excel report (2026-11-24, from the person, not a ticked checklist): the pack's files opened without a repair message and the queries and macros ran without errors; the outputs themselves were not reviewed. The integrator took that as enough to wire new sheet (F3-06), which is a copy of a workbook that opened cleanly, and kept in place (F3-08) and Excel-computes-on-open (F3-09) held, because the pack has no case for either.
- Transform can write one combined workbook for the whole set and Preview and Get handle it (F3-07). `Combined.xlsx` has a sheet per unit in plan order and sits at the root of the zip or folder. A preview keeps only the digest of each sheet; the workbook itself is built once at run time, after every file's check against its preview, and a file that drifted is left out.
- A person can keep a recipe in two ways: in this browser (`quoin.recipes`, the recipe text only) or as a file named `{name}.quoin-recipe.json`. The home footnote now says so, because "nothing is stored" had stopped being true. Recent sets are not shown: the browser gives the page no way to reopen a folder, so a list of names would promise something the app cannot do.
- A saved recipe that cannot be read (corrupt, or from a newer version) is counted in the panel and left in storage, never deleted for the person.
- A recipe file dropped with a folder or workbooks goes straight to Preview; the recipe is recognised only by the suffix `.quoin-recipe.json`, and only at the top of the drop. A recipe alone is refused when no set is open, and loads when one is.
- Tokens are listed in the Recipe panel and flagged when unknown, both when a recipe loads and at Preview. There is no recipe editor, so "editing" is a list with Copy.
- Indexing redraws the Files list at most five times a second while files settle, and at once for a state change or an action by the person. The old redraw after every file made indexing quadratic (196 s for 2,000 files, now 17 s).
- The pool is charged `max(file size, declared inflated size)` for each job, so Q4's budget counts inflated bytes as written. The index carries `inflated` for this.
- The memory test takes its baseline after one warm-up run, because the first run loads and compiles the batch modules. A worker's own heap is not readable from Playwright, so the test checks the pool's accounting.
- The README names `quoin.theme` and `quoin.recipes` as the keys in use and says `quoin.recent` is allowed but never written, because recent sets were not wired.
- Firefox and WebKit run in a separate workflow that is not a gate until its first results are read.

## 27. Selecting everything and copying gives only the rows that are loaded

- **What.** Ctrl+A selects every cell of the result grid. Ctrl+C then copies the selected range as tab-separated lines, but a row the grid has not loaded yet gives empty cells, so a selection larger than the loaded pages copies empty text for those rows.
- **Why.** `selectionTsv` in `src/ui/grid.js` reads each row from the grid's row cache and writes an empty string when the row is not in it. The cache fills a page of 200 rows at a time as the grid scrolls (`PAGE` in the same file).
- **Not decided.** Whether copy should fetch the missing rows first. The ui lane did not change how selection copy worked, and nobody has asked for it.
- **Tested.** `fable-matrix.spec.js`, the Ctrl+A test, covers the loaded rows. No test covers the not-loaded case.

## 28. Questions the plan already answered

`docs/fable/DECIDED.md` lists 24 questions that waited on the user and that the plan or an earlier answer settles. Nobody asks them again. A change needs the user to say so in words. Each line gives the decision, the basis, what was rejected where the item says so, and where it is tested.

1. **A column the query names is missing.** The row is `skipped` with `skip.missingColumn` and the engine's message, which names the column. Rejected: `failed`. Basis: the user's decision D3. Tested: `batch-units.test.js`, `batch-worked-example.test.js`, `fable-worked-example.spec.js`.
2. **The worked example's report has 15 lines, section 9 says 13.** 15 is right. Section 9's 13 counts unit rows, and each of the two `.xls` files that cannot be opened gets one `refused` row. Basis: the plan wants the report to account for every file and every unit. Tested: the same two tests (15 body lines, 11 changed, 2 skipped, 2 refused).
3. **A file whose rows are skipped.** No inject-only fallback. A new-sheet transform has no inject step, and the file still releases a copy with the sheets that worked. Basis: the user's decision D3. Tested: the same two tests.
4. **A recipe editor.** None. Recipes are JSON files that are loaded, saved in the browser, downloaded and reused, and the README documents the format with one example per kind. Basis: a feature not in Fable needs the user's yes and none was given. Tested: `fable-recipes.spec.js` (load, save, download, reuse).
5. **The Excel sitting.** It is a person's action, not a decision, and nothing waits on it. Fable is finished with the Excel rows marked `user` in `FINAL-GATE.md`, and each closes when `RESULTS.csv` from Writer's kit comes back. Basis: plan section 9 and the user's decision D6. Built: `docs/fable/excel-pack/`.
6. **In place and Excel computes on open.** Both stay held and out of the tree. A recipe that asks for either gets one `refused` row per unit (`refused.inPlaceHeld`, `refused.excelComputeHeld`) and nothing is written. They return only after the in-place case X03 passes in desktop Excel. Basis: plan section 9, F3, and the user's decision D4. Tested: `batch-transform.test.js`.
7. **Writer's `connect`.** A connection entry for an added query stays opt-in at the `applyChangeSet` level, with no recipe field and no default, until pack 3 case 02 is reported from Excel. Tested: `batch-pq-members.test.js`.
8. **Signed VBA.** One confirmation per set that names the count. Basis: plan Q3, approved by the user on 2026-11-21. Tested: `fable-get.spec.js`.
9. **"Excel runs it on open" and a load target.** Reuse an existing target only, held with item 6. Basis: plan Q5, accepted by the user. Tested: `batch-transform.test.js`.
10. **Removing or renaming a query that Excel made.** Refused until real-Excel results exist. Tested: `batch-pq-members.test.js`.
11. **Unchanged rows in the result.** Hidden by default, with a count and a button to show them. Basis: the user's decision D2. Built in ui milestone U6.
12. **The sheet-write check (F3-11).** Closed for the Transform gate now that Scope's S1 is on `fable` (`88c2764`). Tested: `sheet-selfcheck.test.js`.
13. **The second Excel pack (X01 to X03).** It tests the held in-place and compute code, which is not on `fable`, so it is built once from `fable-scope` at `a73dd99`, committed as a zip under `docs/fable/excel-pack/`, and used by the kit by default. The held code stays out of the tree. Tested: a SHA-256 test of the zip and a kit test that reads it.
14. **A new-file output name with no extension.** `resolve` appends `.xlsx` to a filled new-file name that does not end in `.xlsx`, in any case. Only `.xlsx`: the output is a values-only `.xlsx`, so `.xlsm` or another ending would make Excel refuse it. Combined output keeps `Combined.xlsx`, and new-sheet names are not file names. Tested: `batch-resolve-properties.test.js`.
15. **A per-file deadline that passes between the units of a Transform file.** The finished units land. Each unit not started reports `failed` with `m.timeout` and the reason "the deadline passed before the next unit", and no unit is written half way. A user Cancel is a different path: the pool asks the worker to stop, ends it after 1,000 ms, and the whole file reports `cancelled` with no output, one row per unit. Tested: Scope's tests of `executeTransform`.
16. **`output.nameTaken`.** The unit's row keeps the verdict `changed` and carries that reason code, with the sentence from `strings.js`. The output is still written.
17. **The failed-unit codes whose reason was only the detail** (`unit.notTable`, `unit.binding`, `unit.nameCollision`, `unit.missing`, `scope.pattern`). The report and the Preview show a sentence that names the detail, and the raw detail stays in the engine's row. Tested: `errors.test.js`.
18. **A workbook whose query data (`DataMashup`) is damaged part of the way in.** The workbook opens, `wb.mashup.error` carries the code, no queries are listed, every query operation refuses with `pq.format`, and macros, sheets and Transform stay available. The damaged part is copied byte for byte. Rejected: refusing the workbook, which `openWorkbook` used to do for damage found late. Basis: 17 damaged cases already opened this way, and Writer's W3 run of 338 damaged cases, none of which rejects. Tested: `workbook-damaged-mashup.test.js`.
19. **The unchanged-rows button.** Its words change ("Show unchanged rows", "Hide unchanged rows") and it carries no `aria-pressed`, because words and pressed state together made a screen reader say "Hide unchanged rows, toggle button, pressed" while the rows were shown. Basis: the WAI-ARIA toggle button guidance (change the label or the pressed state, never both). Tested: `fable-matrix.spec.js`.
20. **Native browser controls.** The user's rule of 2026-12-01: no native browser controls, everything in our CSS. Banned: `<select>`, `<progress>`, `<meter>`, `<datalist>`, the date, time, datetime-local, month, week, color and range inputs, `showPicker`, `alert`, `confirm`, `prompt`, and the `title` attribute as a tooltip. A tooltip is `data-tip`, drawn by our CSS, shown on hover and on keyboard focus. `button`, `input` (text, search, number, checkbox, radio), `textarea`, `details` and `dialog` stay as elements for their keyboard and screen reader behaviour and are fully restyled. Tested: lint T-LINT-23 (`NATIVE_CONTROL_DEBT` is empty) and `fable-native-controls.spec.js`.
21. **Licence.** The user's rule of 2026-12-01: MIT, like the main version. `LICENSE` is the MIT text copied byte for byte from `beta`, `package.json` says `"license": "MIT"`, the README has a `## License` section, and the two font licences stay in `public/fonts/`. A merge of `fable` into `beta` or `main` must keep the file. Tested: `tests/unit/licence.test.js` (T-LIC-1 to T-LIC-3). No test reads the README section.
22. **A regular expression that never reaches a time check.** The pool holds a hard stop for every job that carries a limit: a file still running at its `timeoutMs` plus 5,000 ms is stopped, its worker is ended and replaced, and the file reports `failed` with `m.timeout`. The grace is 5,000 ms and not the 1,000 ms of a Cancel, because a worker that stopped itself at the limit still writes the units that finished. A Cancel replaces the hard stop, so a cancelled file never reports `m.timeout`. Jobs without a limit have no hard stop. Basis: the review agent's measurement (plain Node, limit 100 ms, 30 `a`: 15,215 ms). Tested: `batch-pool.test.js` (T-POOL-T1 to T5), `pool-timeout.test.js` (T-POOL-T6 to T8), `errors.test.js`, and `fable-writer-replace-code.spec.js`, which names the stop per browser (see entry 35).
23. **A press outside an open `choice` list with an option highlighted.** Keep the old value and close the list, with no `change` event. The native `<select>` that `choice` replaces does the same, and rule 20 asks for a widget at least as good as the native one. Enter, Space on an option and Tab commit the highlighted option. Escape and a press outside do not. Alt+ArrowUp with the list open selects the active option and closes it, as the WAI-ARIA Authoring Practices select-only pattern says. Basis: item 20 and those practices. Tested: `choice.test.js` and `fable-native-controls.spec.js`, which gets the press outside and Alt+ArrowUp in agent beta's assignment A1.
24. **When a macro project is locked.** Any non-zero protection state, and any protection field that cannot be decoded (`CMG=""`), is locked and refused as `vba.locked`. The state is read as an unsigned 32-bit number. Before, only bits 0 and 2 counted, so a state of 2 (host protected), any bit above 7 and an empty field were written. Basis: MS-OVBA `ProjectProtectionState` (bit 0 user, bit 1 host, bit 2 VBE protected), and the safety rule that a refusal costs one message and no data while a wrongly written locked project is a damaged file. If a real Excel sitting shows state 2 on a project people do want edited, the rule narrows with a test. Tested: `vba-locked.test.js`.

## 29. The user's decisions D1 to D6

The user answered yes to the whole list in `docs/fable/REMAINING-WORK-scope.md` section 4, which takes the recommendation for each.

- **D1.** Tokens work in injected query and module text and not in the replace `with` text. For an inject the unit is the workbook. Built by Scope (`withInjectTokens` in `src/batch/resolve/tokens.js`). Tested: `batch-tokens.test.js`.
- **D2.** Unchanged rows are hidden by default, with a count and a button. Built in ui milestone U6. Tested: `fable-matrix.spec.js`, `fable-row-diff.spec.js`.
- **D3.** A unit whose query names a missing column is a skipped unit, the other units still land, and the sentence in section 9 about falling back to inject only is dropped. Rejected: the fallback. Tested: `batch-units.test.js`, `batch-worked-example.test.js`.
- **D4.** In place stays held until the Excel case X03 passes, and moves to the next version if it fails. Tested: `batch-transform.test.js` (the held rows).
- **D5.** CI is enough evidence for Firefox and WebKit where they cannot run in the build environment. They run in `.github/workflows/browsers.yml`, started by hand on `fable-trunk-handover`.
- **D6.** The user runs both Excel packs in one sitting and reports what was seen. The first report, on 2026-11-24, is recorded in entry 26: the pack's files opened without a repair message, and the content of the outputs was not reviewed.

## 30. What the Transform path does (Scope's S5 text)

Scope wrote this text. Each sentence has a test or a source line in the claims table of `docs/fable/lanes/NOTES-scope.md` (52 sentences). That table was re-checked for this entry: all 71 test references were found in their files and all 5 source references exist.

**Tokens in injected text (D1).** The four tokens `{file.name}`, `{file.folder}`, `{unit.name}` and `{unit.index}` work in the text of an injected query or module, as they do in a transform recipe's query and output name. They do not work in the `with` text of a replace. For an inject the unit is the workbook: `{unit.name}` is the file's name without its extension and `{unit.index}` is 1. A token that is not one of the four is a planning error, `recipe.token`, in injected text, in a query's text and in an output name. A plan with a planning error does not run. Braces that M and VBA use for lists, records and lookups are left alone.

**A missing column skips the unit (D3).** A unit whose query names a column or field its table does not have is a skipped unit, not a failed one. The row verdict is `skipped`, the reason code is `skip.missingColumn`, and the reason is the engine's message, which names the column. The other units of the file still land. A query that reads a missing field of a record is treated the same way.

**Units.** A scope picks the units of each file: worksheets, tables, or the whole workbook. A pin on a file beats the scope rule for that file. An exclude beats an include by pattern or by position and does not promote the next sheet. A pin on the same name still wins over an exclude. The header-row filter applies to tables only; using it with a sheet scope is the planning error `scope.headerOnSheets`. A sheet unit is its used range with columns `Column1` to `ColumnN`, and no header row is guessed. A table unit is the table. A sheet that shares its name with a table of the workbook cannot be a unit: it fails with `unit.nameCollision` and the other units still run.

**Chain.** A file's units run in index order. A unit may read an earlier unit's output through `Excel.CurrentWorkbook()` by the output name the plan gives that unit. Nothing is shared between files. An output named like a table of the workbook is not offered to later units and is flagged `output.nameTaken`. The report row of such a unit keeps the verdict `changed`, carries the reason code `output.nameTaken`, and the output is still written (entry 28, item 16).

**Output naming.** New file: the name is the template `{file.name}__{unit.name}.xlsx` unless the recipe gives one. A new-file name that does not end in `.xlsx`, in any case, gets `.xlsx` appended, `.xlsm` and every other ending included; new-sheet and combined names are not changed (entry 28, item 14). A taken new-file name gets `-2`, `-3` before the extension, without regard to case, across the whole run. New sheet: each unit adds one sheet to a single copy of its source workbook. The sheet is named `Result` unless the recipe gives a name. A taken sheet name, including the workbook's own sheet names, gets `-2`, `-3` without regard to case. A sheet name is cut to at most 31 UTF-16 units without splitting a character. The copy is named the way the editor names a saved copy, by `suggestedFileName`. A unit that fails or does not fit a sheet adds nothing. With no usable unit there is no copy. Combined: one workbook for the whole run, `Combined.xlsx`, with one sheet per unit. A combined sheet is named `{file.name}__{unit.name}` unless the recipe gives a name, and made unique the same way.

**A deadline between the units of a file (entry 28, item 15).** When the file deadline passes between the units of a Transform file, the units already finished land as usual (entry 28, item 15). Each unit not started is a `failed` row with reason code `m.timeout` and the reason "the deadline passed before the next unit", and the report has a row for every unit. No unit is written half way: the output holds exactly the units that finished and reads back as its sources, and the released bytes are the same when the same deadline fires at the same unit. A deadline that passes before the first unit gives a failed row for every unit and no output. A user Cancel is a different path: the file is `cancelled` with no output and one row per unit, and nothing from a file that did not finish is released.

**In place and Excel compute are held.** A recipe that asks for in place gets a `refused` row with `refused.inPlaceHeld` for every unit, and nothing is written. A recipe that asks Excel to compute gets a `refused` row with `refused.excelComputeHeld` for every unit, and nothing is written.

**Sheets added to a copy of a workbook are checked against what the writer declared.** Adding sheets to a copy of a workbook changes four parts: `xl/styles.xml`, `xl/workbook.xml`, `xl/_rels/workbook.xml.rels` and `[Content_Types].xml`. The writer declares, for each part, the text it wrote and the fragments it inserted. After the write each part must equal the declared text. After the write each part must equal the original once only the declared fragments are removed. The counts of the lists whose count was edited are compared last, and each such count must equal the number of its children. The new sheet's part must have a content type. A workbook with no `numFmts` element takes a sheet like any other. A workbook whose `numFmts` is an empty element takes a sheet, and the element is replaced by a counted one. A part that an earlier writer had already changed in the same save is compared against the text it had before the sheets were added.

**Sentences for unit rows (entry 28, item 17).** The report and the Preview show a sentence that names the detail for `unit.notTable`, `unit.binding`, `unit.nameCollision`, `unit.missing` and `scope.pattern`; the raw detail stays in the engine's row (entry 28, item 17).

## 31. What the writers check (Writer's W5)

- **What.** Every refusal, error code and anomaly in the Power Query and VBA writer directories was switched off once in a scratch copy, and the tests that could reach it were run. There were 76 sites: 72 checks, and 4 that only declare, copy or return the anomaly list.
- **Why.** Before this, 19 of the 65 checks that could be switched off mechanically had a test that failed. The other 46 had none, because many checks share a handful of codes and the tests asserted only the code, so another check of the same code fired in its place.
- **Now.** Every check is caught by a test that asserts the code and the message. The tests are in `tests/unit/batch-writer-checks.test.js` and `tests/unit/batch-pq-members.test.js`. The table of every site and its test is `Item 3` in `docs/fable/lanes/NOTES-writer.md`.
- **No test, because no input reaches the check.** `vba/cfb-read.js:89` (the loop and FAT index checks fire first), `vba/cfb-write.js:142` and `vba/writeback.js:143` and `:207` (they trip only on a bug in the writer or the compressor).
- **Rejected.** Counting a check as covered because a test asserts its code. Writer's first run also left half of every `A || B` condition active and reported nearly everything as untested; the condition is now wrapped whole.
- **Found for another owner.** A workbook whose query data is damaged part of the way in was rejected by `openWorkbook`; it now opens (entry 28, item 18).

## 32. The Scope branch is merged by squash, and F3-08 and F3-09 stay out

- **What.** Scope's work reached `fable` as squash merges: S2 (`1ab7281`), S3 (`bf86af4`), S4 and S5 (`6f84630`), S6 (`d9f1e73`) and S7 (`ae42f3c`). F3-08 (in place) and F3-09 (Excel computes on open) were kept out on purpose. The held code exists only on `fable-scope`; `git log origin/fable -S allowInPlace -- src` finds nothing, and the second Excel pack was built from `fable-scope` at `a73dd99` (entry 28, item 13).
- **Why.** Plan section 9, F3: each output mode passes its human check before the next starts, and in place has not been checked in Excel. The user's decision D4 holds it until X03 passes.
- **Rejected.** Merging the branch whole, which would have brought the two held commits in.
- **Tested.** A recipe that asks for either mode gets one `refused` row per unit and nothing is written (`batch-transform.test.js`).

## 33. One owner per file

- **What.** Every path has one owner. The lanes in `docs/fable/ownership.json` are harness, ui, writer, scope, docs, review and beta, and the integrator owns everything not listed. A lane edits only its own paths. When it needs a change in a file it does not own, it writes the exact change into its notes file under "Needed from another owner", and the integrator applies it or hands it to the owner. `node scripts/check-ownership.mjs lane <lane>` must print `all owned`, and `who <file>` names an owner.
- **Why.** `docs/fable/OWNERSHIP.md` states the rule and does not give a reason. What it does in effect is that two lanes never edit the same file, and a defect one lane finds in another's file reaches its owner as a written request.
- **Rejected.** Letting a lane fix a file it does not own because the fix is small. The rule is in `docs/fable/OWNERSHIP.md`, which overrides the lane text in `MANAGER.md`.
- **Tested.** `scripts/check-ownership.mjs`, run before each hand back.

## 34. What the ui lane found in each engine

Firefox and WebKit run only in CI. Each finding below was reproduced with a probe on the engine named or follows from a run there, and is recorded with its commit in `docs/fable/lanes/NOTES-ui.md`.

- **Firefox drops an element taller than about 17.8 million px.** A grid sizer for 1,000,000 rows computed to 40 px and the grid scrolled 490 px. The sizer is capped at 10 million px and the scroll position maps to a row by a ratio, so at 1,000,000 rows one pixel of scroll is three rows (U1.5, `fc87f59`). Tested: `grid-limits.spec.js` (a 3,000,000 row grid fails without the change).
- **WebKit painted every row before the matrix trimmed itself.** The pane got `data-matrix` after the grid had painted, so the grid was 150,040 px tall and painted all 5,000 rows until a ResizeObserver trimmed it. The pane now gets the attribute in the same call that shows the result (U1.6, `1356636`). Tested: `fable-matrix.spec.js` counts painted rows.
- **Firefox fires a synthetic `pointerenter` with no button on a repainted cell,** which ended a drag. The grid takes pointer capture and hit-tests in `pointermove` (U1.3, `41a8d41`, `5901421`).
- **Firefox ignores the `clipboardData` of a constructed `ClipboardEvent`,** while a real Ctrl+C works. The test was wrong and the app was right (U1.4, `3a849c5`).
- **Firefox keeps `activeElement` on the grid after Tab,** because the grid is the last focusable element. The test adds a button after the table (U1.2, `33c7ac1`).
- **WebKit scrolled the Preview button into view after the next layout,** which undid the phone reveal 16 ms later. The shell is scrolled directly and the focus call passes `preventScroll` (U1.1, `2b16fb6`, `7ade6db`).
- **Chromium's 484 ms Preview stall was mostly the test.** Playwright's role polling over a 2,000 row Files list was more than half of the main-thread time. With cheap polling the stall was 291 ms, and 74 ms after three changes (U2, `5f828e8`, `6f78e96`; the numbers are in `docs/fable/performance.md`).
- **Forced colours and the dark theme.** Selection and focus carry a rule or an outline as well as a colour, and the dark selection tint against hover had a contrast of 1.04 before it was changed (U4, `1b515db`).
- **The grid lost focus after a click** because the press replaced every row. Selection is restyled in place, and Ctrl+A or Cmd+A is added (U5, `34d21b8`).
- **Native controls.** The run bar is a `div` with `role="progressbar"` (U7.1, `a7f7da2`), the file filter has its own clear button and its box keeps the 19 px minimum height the bare input had in the short phone pane, because at 20.31 px the list moved by a fraction of a pixel and every text line on the page lost its sub-pixel rendering on Chromium (U7.2, `c38fdbc`), grid tooltips are `data-tip` (U7.3) and the scroll bars come from one stylesheet rule (U7.4). Tested: lint T-LINT-23, `fable-matrix.spec.js`, `grid.spec.js`, `fable-native-controls.spec.js`.

## 35. Held, blocked or open, and why

- **In place and Excel computes on open.** Held until X03 passes in desktop Excel (entry 28, items 6 and 9).
- **`connect` for an added query.** Opt-in at the `applyChangeSet` level until pack 3 case 02 is reported from Excel (item 7).
- **Removing or renaming a query that Excel made.** Refused until real-Excel results exist (item 10).
- **Signed VBA.** One confirmation per set rests on an earlier "approved" and is open to change once real Excel results are in (entry 26).
- **A module with characters outside ASCII.** Still refused at the align check, which is safe but not yet right (entry 26).
- **The Excel sitting.** Everything marked `user` in `FINAL-GATE.md` closes when `RESULTS.csv` comes back (item 5).
- **A regular expression the engine cannot finish, per browser.** Browsers run 47038985544 on `99de668` and run 47087030306 on `413fa56` each failed one spec on Firefox and on WebKit, `fable-writer-replace-code.spec.js` line 91: Firefox read the file as `failed` with `internal` and WebKit as `unchanged`. Writer measured it on CI with a temporary probe (`docs/fable/lanes/NOTES-writer.md`): Firefox runs `(a+)+$` for about 4.5 s and throws `InternalError: too much recursion`, and WebKit returns no match in about 0.8 s, so there is nothing to stop. Writer's `451b324` ends such a search as `m.depth`, the spec allows `m.timeout` or `m.depth` on Firefox and is skipped on WebKit. That change is on `fable` and in this branch. A run of it on this branch is not yet read.
- **Selection copy.** Rows that are not loaded copy as empty cells (entry 27).

## 36. Decisions 25 to 31 of `docs/fable/DECIDED.md`

These seven were decided after entries 1 to 24 above were written. The full text, with the reason and the file each rests on, is in `docs/fable/DECIDED.md`; this is what each one means for the person using Quoin.

- **A damaged workbook says it is damaged (DECIDED 25).** A file with a bad checksum, a broken archive, an unsupported compression, an entry that leaves the archive, a part that is not XML or a DOCTYPE keeps its own `zip.*` or `xml.*` refusal and the words "open it in Excel, save a copy". Only a file with no archive end reads "This is not an Excel workbook"; encrypted and too-large files keep their own words.
- **One word for one file (DECIDED 26).** The Files list and `report.csv` use the same word: `Skipped` for a lock file or an extension Quoin does not open, `Refused` for a file Quoin will not open (damaged, encrypted, `.xlsb`, too large). `fileVerdict` in `src/batch/index/refusal.js` is the one place that decides it.
- **A query or module row names its query or module (DECIDED 27).** For a recipe that targets queries or modules, `unit` is the name and `unit_index` is its place among them, counted from 1; a Transform keeps the sheet or table. The Preview shows the same two columns.
- **The scope is the Fable plan (DECIDED 28).** Joining `fable` with `main`, merging the `beta` line or porting the `beta` workbench is not part of this work and nobody starts it; it would be done with a full plan after the gate. Where `fable` already has its own version of something `beta` has, agent beta compares them and carries over what `fable`'s version lacks, with a test that fails without it.
- **An error cell is written `#VALUE!` (DECIDED 29).** A source cell's Excel error code does not survive into an output sheet, because nothing here can show how Excel loads a Power Query error; it is listed as not checked in real Excel. Colliding released names are claimed in path order, so a set gives the same names in any drop order.
- **An unreadable half is refused, not skipped (DECIDED 30).** When a workbook's query data or macro project cannot be read, a recipe that targets that half gets one `refused` row with the code of the reading failure (`pq.format` or the macro-read code), named `(queries)` or `(macros)` for replace in code and by the pattern for a pattern recipe; a workbook that simply has no queries or no macros is still skipped. The readable half is handled as before.
- **Warned query data is refused, and collect says what it could not read (DECIDED 31).** Query data that reads with model warnings is not editable, so every query action on it is `refused pq.format` before anything is staged, including a query that no change would have touched. A collect over an unreadable half gives that half the same refused row and still collects the half that reads.

## 37. Decision 32 of `docs/fable/DECIDED.md`

- **The oracle tests run on every push, and the connection element has its own Excel case (DECIDED 32).** The checks that read what the writer produces with independent tools (olefile, olevba, openpyxl, LibreOffice) used to skip on the CI runner for want of those tools; the "Oracle tools" step installs them, so the unit totals read 0 skipped. The Excel pack has a 24th case, `query-add-connection`, that adds a query together with its connection element; `connect` stays opt-in with no recipe field until that case and pack 3 case 02 are reported from Excel.

## 38. The workbench of the v2 line: how editing and running behave (was 24 on `main`)

- One engine worker, sequential members inside a batch (`evaluateMany` shares upstream work inside the run). Parallel workers (D-2) are not attempted: dependent queries make a single worker faster, not slower.
- The engine refuses to run any query while one query in the M section does not parse. The batch asks once and offers *Run anyway*; a query that cannot resolve at run time is skipped with a dialog, and the rest continue.
- The navigator is virtualised: rows render in a window (more than 10, fewer than 80) with `aria-setsize` carrying the true total. Counts, not windows, are asserted in tests.
- A query with an error-severity problem shows the error bead and counts under *Errors* in the navigator even before it is ever run; an error problem always wins over the run status.
- Structural edits (view-to-step inserts, moves, bypasses) mark the query stale and its transitive downstream stale; *Run stale* (Ctrl+Shift+Enter) runs exactly that set. Step-level reruns after a structural edit run only up to the edited step.
- The step cursor (F10 / Shift+F10) shows a stored step result without a new run; breakpoints are not built — M is lazy and the cursor is the honest equivalent.
- The *Evaluate steps* run stores per-step results; a plain run does not. The Steps panel beads, deltas and peek all read the step store.
- The column header menu's Sort entries of a stored table result are a view operation like Filter and Hide: the worker sorts the stored table, the chip says `sorted by Age ↑`, one sort column at a time (a second sort replaces the first), the query text is untouched and *Clear view* restores the order. Nulls come first ascending and last descending, ties keep the source order, exactly as `Table.Sort` does (unit-tested against the engine). *Add as steps* writes the view as filters, then one `Table.Sort`, then the column removal, the order the worker applies them. The grid's own display sort is kept for results with no stored table and its 200 000 row limit and reason stay.
- A navigator row shows `N off` (accessible name `N steps bypassed`) when its query has bypassed steps. The count is computed only for the rows that are painted, memoised by the query text, and refreshed after the debounced steps refresh, never per keystroke.
- A step is bypassed only if nothing reads it, and that includes the expression after `in`. The step model lists the references in that expression (`body.refs`); rename, delete, bypass, put back, duplicate, insert with rewiring and move rewrite them by position, quoted or not, and a name that an inner function or `each` shadows is not a reference. A delete or bypass that cannot rewire (the step does not read the one before it) is refused with the reason instead of leaving a dangling name.
- On screens narrower than 640 px the status line wraps to at most two lines and ends in an ellipsis. The bar keeps its one-line height (two lines of `--t-2xs-lh` fit inside `--h-ctl`, and touch screens have more), so nothing jumps when a long message appears. The whole text stays in the live region, so a screen reader still gets all of it. The items sit in one `.status-flow` wrapper because a line clamp needs a box with a single block child: it is `display: contents` on wide screens, so the desktop flex row is unchanged, and a block on narrow ones. A third item that does not fit is hidden by design.
- Selects keep the native `<select>` as the control: its value, label, keyboard handling, accessible role and `selectOption` in the tests all stay. Only the list that opens is ours. `installSelectMenus` (`src/ui/select-menu.js`, installed at boot, so every select including future ones is covered) takes over a left click, Enter, Space, F4 and Alt+Down on a single select and shows a `role="listbox"` list with the same options, the current one ticked. The select keeps focus and carries `aria-haspopup`, `aria-expanded`, `aria-controls` and `aria-activedescendant`. Arrows, Home, End, Page keys, typing, Enter and Alt+Up choose or move, Escape closes only the list (a dialog around it stays open), Tab keeps the highlighted option and moves on; a click outside, a scroll, a resize and losing focus close it. A choice sets `selectedIndex` and fires `input` and then `change`, once. A modal dialog makes everything outside it inert, so a list for a select inside a dialog is a child of that dialog; otherwise it is a child of `body`. Multiple selects and `size` above 1 stay native.
- The closed select is drawn by us too (`appearance: none`, an arrow made of two CSS gradients, `--ink-2`, with room for it at the end). Component rules must not reset it with a `background` or `padding` shorthand, which is what `print.css` did for the print panel: use `background-color` and leave `padding-inline-end` alone. Under forced colours the select falls back to the native look. `select-style.spec.js` checks every select on screen in every visual state, the filter dialog and the print preview.
- The `.diff` rule (width, collapsed borders, code font) belongs to the two diff tables and is scoped to `table.diff`. The compare chip and its dot carry a `diff` modifier class, and the unscoped rule made the dot 100 % wide, which stretched the chip across the status bar on desktop as well.
- The visual tests print a fixed duration (`12 ms`) in the result line before the screenshot. The real duration changes the width of the line by a digit from run to run and moves the verdict chip beside it, which made `06-result-differs` fail in about half of the repeated runs.

## 39. Not built in the workbench phase of the v2 line, so nobody tries it later (was 25 on `main`)

- **Executing VBA** (G-4, D-3). VBA is read, parsed, linked, edited and saved; never run. *Run these queries* resolves the macro's query references and runs those queries.
- **Adding, renaming or deleting queries and query groups** (D-4): DataMashup metadata and workbook parts are out of bounds for this phase.
- **A visual query designer.** The grid's *Add as a step* and *Insert view steps* are the whole UI-generates-code surface.
- **An M formatter.** Re-serialising M risks changing semantics and destroys the user's formatting; quoin rewrites only the lines it must.
- **A cross-run value cache.** Sharing upstream work happens inside a batch; cross-run caching needs invalidation the engine does not track.
- **Parallel workers** (D-2).
- **Breakpoints.** M is lazy; the step cursor is the equivalent.
- **Persisting new state** (layout, pane sizes, last selection) — D-1 stays *No* until the owner says otherwise.
- **AI features, network sources, live data refresh** (G-2).
