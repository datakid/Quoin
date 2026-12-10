# Notes: ui lane

Written by the ui lane only. The integrator reads this and moves what matters into PROGRESS.md and MANAGER.md.

Brief: docs/fable/lanes/ui.md

## State
Updated: 2026-12-10 at eb1cb69
Milestone: U10 and its baseline review are done. The review of the 30 regenerated images of `25964b6` is written in "U10 baseline review" (one line per image) and found one defect: the merged code drew a second edge on the run bar track that the baselines do not show. `U10.1` (`4cd0031`) removed it; six track renders match the baselines at 0 px, so no baseline needs regenerating. `U10.1` changes `styles/set.css` and `fable-final-walk.spec.js`, so it comes after the final code head `6c34579` the integrator named.
Last green commit on my branch: `d9be7a1` (browsers run 48164296809: Firefox 0 failed, 479 passed; WebKit 0 failed, 476 passed). `U10.1` ran on Chromium only (the new check passes in light and dark and fails without the change). On the merged head `eb1cb69`: lint 0 findings, unit 2488 tests, 2481 pass, 0 fail, 7 skipped. No `ci` or browsers run has read the head after `U10.1` yet.
Blocked on: nothing.
Next action: (1) read `ci` and a browsers run on the pushed head, expecting the run bar images to match; (2) check `docs/fable/MESSAGES-integrator.md` for trunk messages after `14f39dc` (none was waiting on 2026-12-10, the newer ones are to the beta and review chat); (3) the docs lane queue in `NOTES-docs.md`.
Uncommitted work: none

Local command for every Chromium result below: `npx playwright test -c <config> --project=chromium <specs>` with a Chromium 141 from the npm package `@sparticuz/chromium`, because the Playwright download is blocked in this environment. Firefox and WebKit ran only through `browsers.yml` by `workflow_dispatch` on `fable-trunk-handover`.

## Changes

| Milestone | Files | Commits | Command and result | Break that shows the check fails |
|---|---|---|---|---|
| U1.6 WebKit paints 5000 rows | `src/ui/set/shell.js`, `tests/e2e/fable-matrix.spec.js` | 1356636 | Cause found with a probe on Firefox and WebKit (run 46114122347): the pane got `data-matrix` after the grid had painted, so the grid was 150,040 px tall and painted every row until a ResizeObserver trimmed it. The matrix spec, 23 tests, passes. | The new test counts painted rows in the same call that shows the result. With `showResult` as before it reads 5000 on Chromium, expected under 80 |
| U1.5 Firefox 1,000,000 rows | `src/ui/grid.js`, `tests/e2e/grid-limits.spec.js` | fc87f59 | Firefox drops an element height above about 17.8 million px: the sizer computed to 40 px and the grid scrolled 490 px (probe). The sizer is capped at 10 million px and scroll maps to row by a ratio. Grid and perf specs pass on Chromium. | A 3,000,000 row grid test fails without the change: scrollHeight 33,554,432, expected at most 10,000,100 |
| U1.3 Firefox drag | `src/ui/grid.js` | 41a8d41, 5901421 | Firefox fires a synthetic pointerenter with buttons 0 on the repainted cell, which ended the drag. Pointer capture plus hit-testing in pointermove. Chromium: drag test passes 6 of 6 repeats. | Not shown on Chromium. Before: Firefox and WebKit failed in run 46144031367 |
| U1.4 Firefox copy | `tests/e2e/grid.spec.js` | 3a849c5 | Firefox ignores the clipboardData passed to a constructed ClipboardEvent while a real Ctrl+C works (probe). The test was wrong, the app was right. It reads `event.clipboardData` and expects the same text. | Not applicable: the expectation is unchanged |
| U1.2 Firefox Tab | `tests/e2e/fable-matrix.spec.js` | 33c7ac1 | The grid is the last focusable element, so Firefox keeps `activeElement` on it after Tab. The test adds a button after the table. The expectation is unchanged. | Not applicable: setup change |
| U1.1 WebKit phone reveal | `src/ui/set/shell.js`, `src/ui/set/recipe-panel.js` | 2b16fb6, 7ade6db | On WebKit `restoreFocus` focused the Preview button and WebKit scrolled it into view after the next layout, undoing the reveal 16 ms later (probe 46191424497). The shell is scrolled directly and the focus call passes preventScroll. | Not shown on Chromium |
| U1 result | | | Whole-suite browsers run 46229930342 on 1547515: Firefox 0 failed, 387 passed, 3 skipped. WebKit 0 failed, 386 passed, 4 skipped. The first attempt, run 46144031367, had Firefox 1 failed and WebKit 2 failed. | |
| U2 Preview stall | `src/ui/set/shell.js`, `styles/set.css`, `tests/e2e/fable-perf.spec.js`, `docs/fable/performance.md` | 5f828e8, 6f78e96 | CPU profile and long-task observer on Chromium 141, 1 core. The recorded 484 ms was mostly Playwright's role polling. With cheap polling the stall was 291 ms at 2,000 files, then 74 ms after the changes, and 153 ms at 5,000 files. Numbers and cause are in `performance.md`. Ui and visual specs pass on Chromium (184 and 215 tests). Browsers run 46229930342 passes. | No automated test fails without it. The perf spec is opt-in (`QUOIN_PERF=1`) and has not run in CI. The evidence is the before and after profile |
| U3 phone and tablet layout | `tests/e2e/fable-responsive.spec.js` | adc19ac | Three tests at 320, 375 and 768 px pass on Chromium, and on Firefox and WebKit in run 46310979089 (0 failed on both). The layout needed no CSS change. | An injected `.set-recipe { min-width: 460px }` and a clipped run bar fail 320 and 375. An injected `.set-recipe { max-height: 60px; overflow: hidden }` fails all three |
| U4 forced colors and dark | `styles/grid.css`, `tests/e2e/fable-matrix.spec.js` | 1b515db | Selected cells get a 1 px rule, and under forced-colors a Highlight outline, a thicker one on the active cell, a dotted one on a differing cell, a wavy underline on an error cell and a 3 px grid focus ring. Dark selection tint against hover was contrast 1.04. Matrix and visual specs pass on Chromium. Run 46310979089 passes. | With `grid.css` stashed both new tests fail |
| U5 keyboard | `src/ui/grid.js`, `tests/e2e/fable-matrix.spec.js` | 34d21b8 | After a click the focus fell to the page body, because the press replaced every row. Selection is now restyled in place, Ctrl+A or Cmd+A is added, and navigation paints at once. Five new tests, 42 of 42 over six repeats, 215 of 216 in the broad run (the one failure was the PageDown race, fixed before the commit). Run 46310979089 passes. | With `grid.js` stashed all five fail |
| U6 hidden unchanged rows | `src/ui/set/result-matrix.js`, `src/ui/set/shell.js`, `styles/set.css`, `tests/e2e/fable-matrix.spec.js`, `tests/e2e/fable-row-diff.spec.js` | 851370b, 3017c76 | Six new tests pass on Chromium, the matrix and row-diff specs pass (25 together). Firefox and WebKit: unverified until browsers run 46353250134. | The six fail without the feature. The mapping test also fails if the visible index is passed instead of the source index |
| U6.1 no aria-pressed | `src/ui/set/result-matrix.js`, `tests/e2e/fable-matrix.spec.js` | f42654c | The button keeps its changing words and loses `aria-pressed`. The matrix spec passes on Chromium. Not yet run on Firefox or WebKit. | Two of the four updated expectations fail with the attribute back |
| U7.1 run bar | `src/ui/set/shell.js`, `styles/set.css`, `tests/e2e/fable-matrix.spec.js`, `tests/lint/checks.js` | a7f7da2 | The run bar is a div with `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and a fill. The `shell.js` entry is removed from `NATIVE_CONTROL_DEBT`. Lint 0 findings and the matrix and shell specs pass on Chromium. Not yet run on Firefox or WebKit. | Three of the four new tests fail without the change |
| U7.2 filter clear button | `src/ui/set/shell.js`, `styles/set.css`, `tests/e2e/fable-matrix.spec.js` | 96bf230, c38fdbc, 99de668 | Two causes of the two failing checks. The engine's clear pseudo-element cannot be read with `getComputedStyle` on Chromium, so a second test takes a screenshot of the filter, forces the native button on with an adopted stylesheet and expects the two images to differ. The visual diff came from the wrapper: the old bare input shrank to 19 px in the short phone files pane, and the wrapper's own floor was 20.31 px, so the list moved 1.31 px and every text line on the page lost its sub-pixel rendering. `.set-filter-box` has `min-height: 19px`, and `fable-shell-file-open-390x844-light` passes with the baseline unchanged. The button is named by `S.setFilterClear`. Full Chromium run before the last two commits: 504 passed, 2 skipped, 1 failed (see Needed). Browsers run 47038985544 on 99de668: no ui spec failed. | The pseudo-element rule removed: the screenshot test fails. `shell.js` and `set.css` back at 96bf230^: both new tests fail. |
| U7.3 tooltips | `src/ui/grid.js`, `tests/e2e/grid.spec.js`, `tests/lint/checks.js` | f973e6f | The three `title` attributes in `grid.js` (column header, cut cell, differing cell) are `data-tip`. An error cell and a differing cell also carry `aria-description`, because grid cells cannot take focus. `NATIVE_CONTROL_DEBT` is `{}`. Two new grid tests, grid, a11y, native-controls, row-diff, grid-limits and matrix specs: 105 passed on Chromium. Browsers run 47087030306 on 413fa56: no ui spec failed. | `grid.js` at the old commit: both new tests fail and lint reports 3 findings (grid.js lines 295, 341, 342). |
| U7.4 scroll bars | `tests/e2e/fable-matrix.spec.js`, `tests/e2e/grid.spec.js` | 1521f5a | `* { scrollbar-width: thin; scrollbar-color }` in `styles/app.css` already reaches the grid, the file list and the two panes, so no source changed. Two Chromium tests guard it. Firefox reports the property as none, so T-NC-11 covers it by the rules. | `scrollbar-width: auto` added for those four selectors: both tests fail. |
| U7 performance | `docs/fable/performance.md` | 413fa56 | Section "Four-core CI runner" with the figures of perf.yml run 46464551687 on 53b9fae, unrounded, and the two-core numbers kept and labelled. | |

Existing tests changed by U6, because the user decided unchanged rows are hidden: in `fable-matrix.spec.js`, the row count test (now visible plus unchanged equals all), the neutral status test and the verdict words test (both press Show unchanged rows first) and the five thousand rows test (the first visible row is book0001, book0000 is hidden); in `fable-row-diff.spec.js`, the arrow keys test and the unchanged row test (both press Show unchanged rows first).

## U8 final walk and baseline review

Walk: `tests/e2e/fable-final-walk.spec.js` does the whole slice from an empty page at 1280x800, 768x1024 and 375x667 in light and dark (6 tests): drop a folder of 8 workbooks, load a replace recipe, Preview, show and hide the 19 unchanged rows, type in the file filter and clear it, hover a column header, Get and open the zip, then a running set. With `QUOIN_WALK_DIR` set it keeps a screenshot of each of the 8 steps. I opened all 48. 1280x800 was opened one image at a time; 768x1024 and 375x667 were opened as light|dark pairs in one image. Break: with the label of the Show unchanged rows button changed the 1280x800 light test fails.

What the 48 showed, with the commit that fixes it where it is mine:

- At 899 px and under the file filter scrolled flush to the top of the scroller and its focus ring was cut off (`768x1024-*-5-filter`, `375x667-*-5-filter`). `.set-shell` takes `scroll-padding-block`.
- At 375x667 the run bar with the progress and Cancel was below the fold during a run (`375x667-*-8-run-bar`). While the set is indexing, previewing or running the bar is sticky at the bottom.
- RV9 (review agent, `fable-shell-recipe-preview` at 1280): confirmed in the baseline sheet I opened. In the 252 px recipe pane `StudentResults` pushed `1 file, 1 version` to a second line under the arrow. The row is now an arrow plus one wrapping line in `src/ui/set/variants.js` and `styles/set.css`, so the second line starts under the name; one-line rows do not move (the 390 baselines and the other 1280 baselines still pass). The check in `fable-matrix.spec.js` measures every row's meta against its name and fails without the change (300 against 321.5). The commit carries `[update-baselines]`, but the CI job that regenerates baselines runs only for pushes to `fable` (`.github/workflows/ci.yml` line 55) and reads the head commit's message, so the marker has to be in the merge commit message for the images to be regenerated. I rendered the Versions list at 1280 in light and dark here and opened both: the wrapped line sits under the name. The recipe-preview baselines still pass unregenerated because the difference is under the tolerance.
- Both are one commit with two tests (`narrow layout at 768x1024` and `at 375x667` in the walk spec). Without the change the focus ring test fails at both widths and the run bar test fails at 375x667. The 390x844 baselines of `ready`, `done` and `doneWithFailures` moved when I first made the bar sticky in every state, so it is sticky only while busy.

Baseline review: the net changed baselines since `da32272` (the U3 to U5 merge) are 39 files. Nothing in `tests/__visual__` changed since `1c83b2b`, the commit the brief names, which is after the last CI regeneration (`be2baa8`). I opened each one: 1280x800 as light|dark pairs and 390x844 three to a sheet, labelled by file.

Findings, in order of weight:

1. Topbar at 390 wide with a file open: `.file-name` is a 16 px wide `inline-flex` button with `overflow: visible` (`styles/app.css` line 209, integrator), so the name runs over the Search button. It is in the `file-open`, `07-parse-error` and `09-settings-dialog` 390x844 baselines. It does not come from U4 to U7.
2. The 390x844 `previewing` and `running` baselines show the run bar below the fold. The sticky bar is on screen now. The new render differs from them by less than the 0.002 tolerance, so they still pass and can be regenerated.
3. Settings says "Only the theme is remembered." (`settingsNote` in `strings.js`) although recipes can be saved to local storage. The home footer says "except your theme and the recipes you choose to save".
4. A disabled primary button (Preview with no recipe) in the dark theme is a filled mid green with dark text and reads as nearly as strong as an enabled one.
5. From the walk, not the baselines: at 375 wide only File and Unit are on screen in the result grid, the verdict column is off screen to the right; the grid column widths change when the unchanged rows are shown; the home hint says "Drop an .xlsx or .xlsm file, or choose one." and does not mention a folder or a recipe; the dark tooltip has little edge against the dark grid; the dark run bar track is faint.

| Baseline | What I saw |
| --- | --- |
| `05-result-10000-rows-1280x800-dark.png` | Reads right; the banner Showing the first 200 rows and the grid are legible. The status bar is masked by the spec. |
| `06-result-differs-1280x800-light.png` | Reads right; the bypassed step is struck through and tagged. The status bar is masked by the spec. |
| `07-parse-error-390x844-dark.png` | Reads right; error tint is legible on dark. Topbar overlap as finding 1. Status bar masked by the spec. |
| `07-parse-error-390x844-light.png` | Reads right; the parse error and Go to the error are legible. Topbar overlap as finding 1. The status bar is masked (magenta) by the spec. |
| `09-settings-dialog-1280x800-dark.png` | Reads right. Note as finding 3. |
| `09-settings-dialog-1280x800-light.png` | Reads right; the note says "Only the theme is remembered." (finding 3). |
| `09-settings-dialog-390x844-dark.png` | Reads right. Note as finding 3. Topbar overlap as finding 1. |
| `09-settings-dialog-390x844-light.png` | Reads right; selects and checkboxes are our own widgets. The note says "Only the theme is remembered." (finding 3). Topbar overlap as finding 1. |
| `10-print-preview-1280x800-dark.png` | Reads right; paper stays white, the options column is dark. |
| `10-print-preview-1280x800-light.png` | Reads right; the paper is white by design, the options column uses our widgets. |
| `10-print-preview-390x844-dark.png` | Reads right. |
| `10-print-preview-390x844-light.png` | Reads right; the options sheet scrolls under a fixed footer with Close and Print. |
| `fable-shell-done-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-done-1280x800-light.png` | Reads right. |
| `fable-shell-done-390x844-light.png` | Reads right. |
| `fable-shell-doneWithFailures-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-doneWithFailures-1280x800-light.png` | Reads right. |
| `fable-shell-doneWithFailures-390x844-light.png` | Reads right. |
| `fable-shell-file-open-390x844-light.png` | Reads right except the topbar: the file name `.file-name` is 16 px wide with `overflow: visible`, so its text runs over the Search button (finding 1). |
| `fable-shell-indexing-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-indexing-1280x800-light.png` | Reads right. |
| `fable-shell-indexing-390x844-light.png` | Reads right; the progress bar and Indexing 1 of 4 are on screen. |
| `fable-shell-matrix-1280x800-dark.png` | Reads right. |
| `fable-shell-matrix-1280x800-light.png` | Reads right; 1 unchanged row is hidden with its button, and each verdict word is distinct. Header says Changed in this report view. |
| `fable-shell-previewing-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-previewing-1280x800-light.png` | Reads right. |
| `fable-shell-previewing-390x844-light.png` | Reads right except that the Previewing line and Cancel are below the fold (finding 2, fixed by the sticky run bar; the new render differs by less than the tolerance, so the baseline still passes and can be regenerated). |
| `fable-shell-ready-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-ready-1280x800-light.png` | Reads right. |
| `fable-shell-ready-390x844-light.png` | Reads right. |
| `fable-shell-recipe-preview-1280x800-dark.png` | Reads right. |
| `fable-shell-recipe-preview-1280x800-light.png` | Reads right; Would change, Yes and Skipped, the ignored-field note and the three recipe rows are legible. |
| `fable-shell-recipe-preview-390x844-light.png` | Reads right; the buttons wrap to three rows and the Versions list scrolls inside its pane. |
| `fable-shell-recipe-tokens-1280x800-dark.png` | Reads right. |
| `fable-shell-recipe-tokens-1280x800-light.png` | Reads right; four tokens, in-use marks, Copy and Saved recipes. |
| `fable-shell-recipe-tokens-390x844-light.png` | Reads right; the Tokens list is complete and Use and Delete are reachable. |
| `fable-shell-running-1280x800-dark.png` | Reads right; pills, status and buttons are legible on dark. The disabled Preview reads as a filled button, which is only a little dimmer than an enabled one (finding 4). |
| `fable-shell-running-1280x800-light.png` | Reads right. |
| `fable-shell-running-390x844-light.png` | Reads right except that Running and Cancel are below the fold (finding 2, same fix and note). |

## U9 and the review of the regenerated baselines

U9 (the words of the review's R6) was taken by the integrator (`6de871b` and the commits after it). I had built it first from the earlier brief; when I merged, its `strings.js`, `shell.js` and the specs that conflicted took the integrator's version, and so did the three spec and test edits that said "sheet or table" while its `S` still says unit (`f285112`). My commits `ca7b22f` and `1740d23` stay in history and add nothing now. What stays of mine from that round: the strip under the sticky run bar (`8accb38`: about 11 px of the Result card showed under the bar at 375 to 390 wide, a check at 375x667 fails without it) and two unit tests in `tests/unit/grid-labels.test.js`, one that scans every string in `S` for retired words (lowercase quoin, Fable, hash, released, Indexing, VBA alone, upstream, rewire) and one that pins the new text of the keys.

My table from `NOTES-review.md` against the integrator's `S`: every key I checked is the same except `vbaInfo` ("Macros (VBA) are shown and edited, never run." where the table says "The macros (VBA project) are shown and edited, never run.") and `bindingWants` (it ends "or skip it and the query will report that the source is missing."). Three `S` sentences still say unit, which request 4 lists: `recipeOutputNotYet`, `planSummary` and `recipeTokensIntro`; and two command strings still say rail (`cmd.prevItem`, `cmd.nextItem`, "in the rail"; request 35 changed `resizeRail`). The `titleWithApp` form is `name — Quoin` where the table says `name · Quoin`. These are yours (`S` is not on loan now); my scan test leaves unit and rail out so it passes.

Baseline review: the 57 baselines changed since `1a19530` (the CI images I opened in U8) are the table below. For every file I computed the region that differs from the version in `1a19530` (outside it the pixels are the same as the ones I opened before) and opened the old and the new crop of that region side by side; the empty states, the settings dialogs, the matrix, the recipe-preview and the indexing and ready shots I opened as whole images too.

Findings, none of them a regression:

1. In the matrix the column title is "Sheet or table" even when the rows are queries or modules: in `fable-shell-recipe-preview` the column holds `StudentResults`, a query. For a recipe that injects a query the old title Unit was less wrong.
2. The home hint now says "or a folder of workbooks" but the only button is Choose file. A folder can be dropped, and `main.js` has a folder input, but I did not find a button for it on the home screen.
3. At 390 wide with a file open the topbar shows no file name at all; the other 390 shots show `pq_…`, `lon…`, `csv…`, which does not tell files apart.

| Baseline | What I saw |
| --- | --- |
| `01-empty-1280x800-dark.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `01-empty-1280x800-light.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `01-empty-390x844-dark.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `01-empty-390x844-light.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `02-empty-drag-1280x800-dark.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `02-empty-drag-1280x800-light.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `02-empty-drag-390x844-dark.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `02-empty-drag-390x844-light.png` | Reads right. The hint is now "Drop an .xlsx or .xlsm file, or a folder of workbooks. A recipe can go in with the folder." on two lines and the drop box is about 20 px taller; the Choose file button is the only button. The drag image keeps its green tint. |
| `03-query-selected-390x844-dark.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `03-query-selected-390x844-light.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `04-query-running-1280x800-dark.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `04-query-running-1280x800-light.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `04-query-running-390x844-dark.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `04-query-running-390x844-light.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `05-result-10000-rows-1280x800-dark.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `05-result-10000-rows-1280x800-light.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `05-result-10000-rows-390x844-dark.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `05-result-10000-rows-390x844-light.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `06-result-differs-1280x800-dark.png` | No visible change: 22 pixels differ from the version in `1a19530` by at most 3 of 765, which is encoder noise, so it is the image I opened in U8. |
| `06-result-differs-390x844-dark.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `06-result-differs-390x844-light.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `07-parse-error-1280x800-dark.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `07-parse-error-1280x800-light.png` | Reads right. The only change is the note "No macros (VBA) in this workbook." where it said "No VBA in this workbook." |
| `07-parse-error-390x844-dark.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `07-parse-error-390x844-light.png` | Reads right. The topbar no longer overlaps: the file name is cut to its first letters and an ellipsis (`pq_…`, `lon…`, `csv…`) and the Ctrl K hint is hidden at this width. |
| `08-vba-module-1280x800-dark.png` | Reads right. The note is "Macros (VBA) are shown and edited, never run." |
| `08-vba-module-1280x800-light.png` | Reads right. The note is "Macros (VBA) are shown and edited, never run." |
| `08-vba-module-390x844-dark.png` | Reads right. New topbar as at the other 390 widths (file name cut to `pq_…`, no Ctrl K) and the note "Macros (VBA) are shown and edited, never run." |
| `08-vba-module-390x844-light.png` | Reads right. New topbar as at the other 390 widths (file name cut to `pq_…`, no Ctrl K) and the note "Macros (VBA) are shown and edited, never run." |
| `09-settings-dialog-1280x800-dark.png` | Reads right. Labels are "Language and number format (culture)", "Query time limit (seconds)", "Protect CSV from formulas" and "Use the results of the queries this one depends on, not the saved values"; the note is "Only your theme and the recipes you choose to save are remembered." |
| `09-settings-dialog-1280x800-light.png` | Reads right. Labels are "Language and number format (culture)", "Query time limit (seconds)", "Protect CSV from formulas" and "Use the results of the queries this one depends on, not the saved values"; the note is "Only your theme and the recipes you choose to save are remembered." |
| `09-settings-dialog-390x844-dark.png` | Reads right. Labels are "Language and number format (culture)", "Query time limit (seconds)", "Protect CSV from formulas" and "Use the results of the queries this one depends on, not the saved values"; the note is "Only your theme and the recipes you choose to save are remembered." |
| `09-settings-dialog-390x844-light.png` | Reads right. Labels are "Language and number format (culture)", "Query time limit (seconds)", "Protect CSV from formulas" and "Use the results of the queries this one depends on, not the saved values"; the note is "Only your theme and the recipes you choose to save are remembered." |
| `fable-shell-done-1280x800-dark.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-done-1280x800-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-done-390x844-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-doneWithFailures-1280x800-dark.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-doneWithFailures-1280x800-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-doneWithFailures-390x844-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-file-open-390x844-light.png` | Reads right. The topbar shows All files, Search, Export, the gear and Download and no file name at this width; the name is on the page under Items. |
| `fable-shell-indexing-1280x800-dark.png` | Reads right. The three pending badges say Reading and the status line says "Reading 1 of 4". |
| `fable-shell-indexing-1280x800-light.png` | Reads right. The three pending badges say Reading and the status line says "Reading 1 of 4". |
| `fable-shell-indexing-390x844-light.png` | Reads right. The three pending badges say Reading and the status line says "Reading 1 of 4". |
| `fable-shell-matrix-1280x800-dark.png` | Reads right. Headers are File, Sheet or table, Action, Calculated by, Changed and Reason; the last row says Not saved; the encrypted file is badged Refused. The Calculated by column is empty in every row. |
| `fable-shell-matrix-1280x800-light.png` | Reads right. Headers are File, Sheet or table, Action, Calculated by, Changed and Reason; the last row says Not saved; the encrypted file is badged Refused. The Calculated by column is empty in every row. |
| `fable-shell-previewing-1280x800-dark.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-previewing-1280x800-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-previewing-390x844-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-ready-1280x800-dark.png` | Reads right. The encrypted file is badged Refused and the counts line says "2 ready · 1 refused · 1 failed". |
| `fable-shell-ready-1280x800-light.png` | Reads right. The encrypted file is badged Refused and the counts line says "2 ready · 1 refused · 1 failed". |
| `fable-shell-ready-390x844-light.png` | Reads right. The encrypted file is badged Refused and the counts line says "2 ready · 1 refused · 1 failed". |
| `fable-shell-recipe-preview-1280x800-dark.png` | Reads right. The recipe line is "Add or replace code · students.quoin-recipe.json" and wraps after the dot; the Sheet or table column holds StudentResults, a query name (see finding below). |
| `fable-shell-recipe-preview-1280x800-light.png` | Reads right. The recipe line is "Add or replace code · students.quoin-recipe.json" and wraps after the dot; the Sheet or table column holds StudentResults, a query name (see finding below). |
| `fable-shell-recipe-preview-390x844-light.png` | Reads right. "Add or replace code · students.quoin-recipe.json" fits on one line at this width. |
| `fable-shell-running-1280x800-dark.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-running-1280x800-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |
| `fable-shell-running-390x844-light.png` | Reads right. The encrypted file is badged Refused in the same amber pill; nothing else moved. |

## U10 layout and colour findings

One commit per finding, each with a check in `tests/e2e/fable-final-walk.spec.js` that failed before the change (the numbers are what it received) and passes after:

| Finding | Commit | Change | Check |
| --- | --- | --- | --- |
| 4: a disabled primary button in dark reads nearly as strong as an enabled one | `U10 ui: a disabled primary button is neutral…` | `.btn.btn-primary[disabled]` in `styles/set.css` has the raised surface, the quiet line and the muted ink at full opacity, in both themes. The shared button rule is in `app.css` (integrator); this override has higher specificity and sits in my file. | Its computed fill is not the accent, in both themes (failed in both). |
| 5: the verdict column is off screen at 375 wide | `U10 ui: the verdict column is on screen in the stacked layout` | At 899 px and under `result-matrix.js` orders the columns File, verdict, Reason, then the rest, and under 600 px it caps the File column at 160 px (`maxWidth` on a column, read by `estimateWidth` in `grid.js`). The wide layout keeps its order. | The verdict header's right edge is inside the grid at 768 and at 375 (it was 72 px and 465 px outside). |
| 5: column widths change when the unchanged rows are shown | `U10 ui: the result grid keeps its column widths…` | `grid.setData` takes `measureRows`; the matrix hands it all its rows to measure and the visible ones to draw. | Every header width is the same before and after the toggle (File grew by 26 px). |
| 5: the dark run-bar track is faint | `U10 ui: the run bar track has an edge…`, then `U10.1 ui: the run bar track has one 1 px edge…` | The track has one 1 px `--line-strong` edge: the `border` of `.set-bar`. `U10` added an inset shadow on top of it, which drew a second edge after the merge; `U10.1` removed it. | The border is 1 px, there is no box shadow, and the edge is at least 3:1 against the page in both themes (without `U10.1` the check fails on the inset shadow, in light and in dark). |
| 5: the dark tooltip has no edge | `U10 ui: the dark tooltip has an edge` | In the dark theme `.tooltip` has a 1 px `--line-strong` border (a media query and the `data-theme` form). | The border is solid, at least 1 px and at least 3:1 against the page (it was 0). |

I opened the result at 375 (hidden and shown) and 768 (shown), the run bar in both themes and the disabled Preview in both themes. Left as they were: the home hint's missing folder button, the topbar file name at 390 and the "Sheet or table" title are in Needed.

Results here: lint 0 findings, unit tests 2370, 2363 pass, 0 fail, 7 skipped; the walk, matrix, grid, grid-limits and native-controls specs pass on Chromium. The images that change when you merge with the tag: every state with a disabled Preview (`ready`, `indexing`, `previewing`, `running`, `done`, `doneWithFailures`, the empty and file states at 1280 and 390, both themes), every image with the run bar (the track edge), and none of the matrix images at 1280. I read them as in U8 after that.

## U10 baseline review

Regenerated images (old = `25964b6^`, which has the same images as `46ddda0`; new = `25964b6`). All 30 compared pixel by pixel and every one read. The changed pixels fall in three groups: the disabled Preview button (23 images, 2620 px each, always the 84x32 button box), the run bar track edge (the 5 `indexing` and `running` images, 228 to 444 px more), and encoder noise (the 7 `05-`, `06-` and `07-` images, 2 to 16 px, at most 4 per channel). No image changed in a layout, a column width or the verdict column.

| Image | Changed px | Reading |
| --- | --- | --- |
| `fable-shell-empty-1280x800-light` | 2620 | home: "Drop workbooks or a folder", Recipe card with Load recipe and a disabled Preview, empty Result; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected, reads disabled and not as the accent. |
| `fable-shell-empty-1280x800-dark` | 2620 | home: "Drop workbooks or a folder", Recipe card with Load recipe and a disabled Preview, empty Result; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Expected, reads disabled and not as the accent. |
| `fable-shell-empty-390x844-light` | 2620 | home: "Drop workbooks or a folder", Recipe card with Load recipe and a disabled Preview, empty Result; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected. |
| `fable-shell-ready-1280x800-light` | 2620 | four files (Ready, Ready, Refused, Failed), no recipe loaded, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected, reads disabled and not as the accent. |
| `fable-shell-ready-1280x800-dark` | 2620 | four files (Ready, Ready, Refused, Failed), no recipe loaded, Preview disabled; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Expected, reads disabled and not as the accent. |
| `fable-shell-ready-390x844-light` | 2620 | four files (Ready, Ready, Refused, Failed), no recipe loaded, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected. |
| `fable-shell-done-1280x800-light` | 2620 | files list after a finished run, no run bar, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected, reads disabled and not as the accent. |
| `fable-shell-done-1280x800-dark` | 2620 | files list after a finished run, no run bar, Preview disabled; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Expected, reads disabled and not as the accent. |
| `fable-shell-done-390x844-light` | 2620 | files list after a finished run, no run bar, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Pixel-identical to `ready` at 390 in the old and the new version. Expected. |
| `fable-shell-doneWithFailures-1280x800-light` | 2620 | files list with book1 Failed after a finished run, no run bar, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected, reads disabled and not as the accent. |
| `fable-shell-doneWithFailures-1280x800-dark` | 2620 | files list with book1 Failed after a finished run, no run bar, Preview disabled; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Expected, reads disabled and not as the accent. |
| `fable-shell-doneWithFailures-390x844-light` | 2620 | files list with book1 Failed after a finished run, no run bar, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected. |
| `fable-shell-previewing-1280x800-light` | 2620 | "Previewing" and Cancel at the foot, Load recipe greyed, no run bar track in the image, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected, reads disabled and not as the accent. |
| `fable-shell-previewing-1280x800-dark` | 2620 | "Previewing" and Cancel at the foot, Load recipe greyed, no run bar track in the image, Preview disabled; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Expected, reads disabled and not as the accent. |
| `fable-shell-previewing-390x844-light` | 2620 | "Previewing" and Cancel at the foot, Load recipe greyed, no run bar track in the image, Preview disabled; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Expected. |
| `fable-shell-matrix-1280x800-light` | 2620 | result matrix; the Preview button box only: pale green fill with grey ink became white with grey ink and a light edge. Nothing else moved: no column width and no verdict column changed. Expected. |
| `fable-shell-matrix-1280x800-dark` | 2620 | result matrix; the Preview button box only: mid-green fill with dark ink became the raised dark surface with muted ink. Nothing else moved. Expected. |
| `fable-shell-indexing-1280x800-light` | 3064 | "Reading 1 of 4", files Reading; 2620 px are the disabled Preview, 444 px are the run bar track (one 1 px edge in the strong line colour around the 200x8 track, fill unchanged in length, 1 px inside the edge). Expected. |
| `fable-shell-running-1280x800-light` | 3064 | "Running 1 of 4"; 2620 px Preview, 444 px the run bar track edge, as in `indexing`. Expected. |
| `fable-shell-indexing-1280x800-dark` | 3064 | "Reading 1 of 4", files Reading; 2620 px are the disabled Preview, 444 px are the run bar track (one 1 px edge in the strong line colour around the 200x8 track, fill unchanged in length, 1 px inside the edge). Expected. |
| `fable-shell-running-1280x800-dark` | 3064 | "Running 1 of 4"; 2620 px Preview, 444 px the run bar track edge, as in `indexing`. Expected. |
| `fable-shell-indexing-390x844-light` | 2932 | 2620 px Preview, 312 px the run bar track edge (the track is narrower here). Expected. |
| `fable-shell-running-390x844-light` | 2848 | 2620 px Preview, 228 px the run bar track edge. Expected. |
| `05-result-10000-rows-1280x800-dark` | 14 | editor, csv-query.xlsx, StudentResults result table "Showing the first 200 rows". Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `05-result-10000-rows-1280x800-light` | 7 | the same screen in light. Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `05-result-10000-rows-390x844-light` | 11 | the same result at 390. Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `06-result-differs-1280x800-dark` | 16 | editor, pq_vba_complex.xlsm, RawInput with "The table has no rows". Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `06-result-differs-1280x800-light` | 2 | the same screen in light. Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `07-parse-error-390x844-dark` | 6 | parse error "Expected an expression. Line 3, column 1." at 390. Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |
| `07-parse-error-390x844-light` | 2 | the same error in light. Encoder noise: at most 4 per channel, nothing outside a few text edges, not the shell and not U10. The magenta bar is Playwright's mask. |

Findings of the reading:
- The integrator expected a run bar track change in `previewing`. The image has no track (it shows "Previewing" and Cancel), so it differs in the button only.
- The committed images have one 1 px edge on the track, drawn by the integrator's `border` (8 px box, 6 px body). The merged code also had my inset shadow, which drew a second edge: a local Chromium 141 render of the head differed from the baselines by 224 to 384 px in the track alone, under the 0.2 percent tolerance (2,048 px), so `ci` stayed green. `U10.1` removes the shadow; six track renders now match the baselines at 0 px. No baseline needs regenerating.
- A local Chromium differs from the CI images in text edges over the whole page, so only the track crops, which hold no text, could be compared.

## Open

- U6 behaviour to know: the index column counts the visible rows, not the source rows. The selection clears when the toggle changes the rows.
- Ctrl+A then Ctrl+C on a selection larger than the loaded pages copies empty text for the rows that are not loaded. This is how selection copy already worked; I did not change it.
- The 5,000 file Preview stall is 153 ms, at the 150 ms line.
- The variants list's summary arrow sits about 16 px before the name (its margin plus the row's gap). I left it, because changing it moves visual baselines.
- Engine skips on tests I added: `fable-matrix.spec.js` twice and `grid.spec.js` once skip off Chromium with the reason on the skip line (the clear pseudo-element screenshot and the scroll bar width, which Playwright reports as none on Firefox).
- Scaled scroll: a grid taller than 10 million px maps scroll to row by a ratio of 3 at 1,000,000 rows, so one pixel of scroll is three rows.

## Needed from another owner

- integrator, `src/ui/strings.js`: three `S` sentences still say unit (`recipeOutputNotYet`, `planSummary` and `recipeTokensIntro`, request 4), two command strings still say rail (`cmd.prevItem` and `cmd.nextItem`, "in the rail"), `vbaInfo` and `bindingWants` read differently from the R6 table (the integrator's wording may be the better one; say if my unit test should pin the table's), and `titleWithApp` is `name — Quoin` where the table says `name · Quoin`. `tests/unit/grid-labels.test.js` scans `S` for the other retired words and would catch unit and rail if you want them on the list; I left them out so it passes.
- integrator, result column title: in `fable-shell-recipe-preview` the column "Sheet or table" holds `StudentResults`, a query, because that recipe works on queries. The old title Unit was less wrong there. A column title per recipe kind, or a neutral word, is yours to choose.
- integrator, home screen: the hint says "or a folder of workbooks" but the only button is Choose file. `main.js` has a folder input; a button for it on the home screen is yours to decide.
- integrator, 390 wide with a file open: the topbar shows no file name, and without one the other shots show `pq_…`, `lon…` and `csv…`, which does not tell files apart. The name is under Items on the page; say if that is enough.
- integrator, final code head: `U10.1` (`4cd0031`) changes `styles/set.css` (one line, the inset shadow on `.set-bar`) and the run bar edge check in `fable-final-walk.spec.js`, after the final code head `6c34579` you named. The visual baselines need no change: the render with `U10.1` matches the committed track at 0 px. Please let `ci` and `browsers` read the new head, and say if `FINAL-GATE.md` should name it as the final code head.

HAND BACK eb1cb69
