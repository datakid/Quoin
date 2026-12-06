# Notes: ui lane

Written by the ui lane only. The integrator reads this and moves what matters into PROGRESS.md and MANAGER.md.

Brief: docs/fable/lanes/ui.md

## State
Updated: 2026-12-05 at 7bd72a7
Milestone: U9 is built on this branch: the bar strip (`8accb38`), the words of requests 1 to 7, 12, 21 and 27 to 36 (`ca7b22f`) and request 37 (`1740d23`). U8 and everything before it are as before.
Last green commit on my branch: 8cc7fcf (`ci` run 47482633951 success). The U9 head 7bd72a7: `browsers` run 47669161074 is green (Firefox 0 failed, 466 passed, 8 skipped; WebKit 0 failed, 463 passed, 11 skipped); `ci` run 47669165606 has unit 2149 tests, 2141 pass, 0 fail, 8 skipped and 538 browser tests passed, 11 failed, and all 11 are visual. I expect them to be the images whose words changed: `fable-visual` matrix at 1280 (2), recipe-preview (3) and `09-settings-dialog` (4), plus two more that the annotation does not name and that I take to be `08-vba-module` at 390 in both themes (it failed here too, and its image may carry `vbaInfo`). They need the baseline regeneration on `fable`.
Next action: none in my lanes until the integrator hands something over. After the merge into `fable` with `[update-baselines]`, open the regenerated images that carry changed words (matrix, recipe-preview, settings, 08-vba-module, the Files list states) and write a line each.
Blocked on: nothing for my own work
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

## U9 words on the screens (the review's R6) and the bar strip

The integrator's question about the 390x844 `previewing` and `running` baselines: I opened the regenerated images (`1a19530`). The sticky bar is on screen, but about 11 px of the Result card showed under it (the bar stopped one shell padding above the bottom of the scroller). That was not intended. `8accb38`: the bar paints a 12 px strip of its own colour below itself while it is sticky; the check looks at every point from the bar to the bottom of the scroller at 375x667 and fails without the strip. `fable-shell-recipe-preview` at 1280 in both themes now shows `StudentResults` with `Query` on the first line and `1 file, 1 version` under the name (RV9 is right in the CI image). The strip is not in the baselines yet; they pass under the tolerance.

Requests built, with their commits (numbers are the rows of the R6 table in `NOTES-review.md`):

| Requests | Commit | What changed in the `S` object |
| --- | --- | --- |
| 1 | `ca7b22f` | `setTitle` is `N files — Quoin` and `titleWithApp` is `name · Quoin`. |
| 2 | `ca7b22f` | `Quoin` with a capital in `printNoteDialog`, `printNotePages`, `printNoteBrowser`, `differencesIntro`, `differenceColumns` and `dropType`. `appName` stays `quoin`, the wordmark. |
| 3 | `ca7b22f` | `matrixNotReleased` is `Not saved`. The other words of request 3 are in `ERRORS`. |
| 4 | `ca7b22f` | `matrixUnit` is `Sheet or table`; `rowWrites`, `recipeOutputNotYet`, `planSummary` and `recipeTokensIntro` say sheet or table where they said unit. The `ERRORS` sentences are the integrator's. |
| 5 | `ca7b22f` | `setBadgePending` is `Reading` and `setRunIndexing` is `Reading N of M`. |
| 6, 7 | `ca7b22f` | `matrixOldHash` and `matrixNewHash` are `Old version ID` and `New version ID`; `matrixCompute` is `Calculated by`. |
| 12 | `ca7b22f` | `noMacros` and `vbaInfo` say macros (VBA) and the macros (VBA project). |
| 21 | `ca7b22f` | `bindingWants` reads `The query Q reads F from K, which Quoin cannot open itself. Choose a copy of that file, or skip it.` |
| 27, 28, 29 | `ca7b22f` | `upstreamLabel`, `timeoutLabel`, `cultureLabel`, `csvGuardLabel`, `printSticky`, `printHeadFoot` and `printNoteOverflow` as the table gives them. |
| 30, 31, 32, 33, 34, 35, 36 | `ca7b22f` | `recipeKind` (Export, Add or replace code, Make match), `rowDiffOps.align`, `rewireConfirm`, `batch.state.skipped`, `batch.nothing`, `dropRecipeOpen`, `resizeRail`, `bindingTitleWeb`. |
| 37 | `1740d23` | The Files list badge word follows the reason code: `Skipped` for `file.lockFile` and `file.unsupportedExtension`, `Refused` for every other refused file. The badge kind, the colour and the counts are unchanged (`badgeWord` in `shell.js`, `setBadgeRefused` in `S`). |

Left alone as the integrator said: 8 to 11, 13 to 20 and 22 to 26 are `ERRORS`, `reasonWords` and the `reasonWords` rows (request 18 stays as it is).

Two additions of mine, both the same word as a request: `prevItem` and `nextItem` in the command list said "in the rail" (`in the side panel` now, like request 35), and `bindingWebNote` said "saved copy of this response" next to the new title `Choose a saved copy of the web page` (it says `web page` now).

Checks: a unit test in `tests/unit/grid-labels.test.js` scans every string in `S` (functions called with sample arguments, 300 strings and more) for lowercase quoin, Fable, hash, released, Indexing, unit, rail, rewire, upstream and VBA alone, and a second one pins the new text of every key above. With the old word put back, one spec per group fails: the title (`fable-shell.spec.js`), Not saved (`fable-matrix.spec.js`), Calculated by (`fable-preview.spec.js`), the binding sentence (`bindings.spec.js`), Reading (`fable-shell.spec.js`), the recipe kinds (`fable-preview.spec.js`), the settings label (`grid.spec.js`), Move and update references (`steps-panel.spec.js`), No queries to run (`run-modes.spec.js`), Quoin in running text (`drop.spec.js`), and the Refused badge (`fable-shell.spec.js` and the new unit test). No spec reads `printNote*`, `differences*`, `noMacros`, `vbaInfo`, `upstreamLabel`, `csvGuardLabel`, `cultureLabel`, `printSticky`, `printHeadFoot`, `printNoteOverflow`, `rowDiffOps.align`, `batch.state.skipped`, `bindingTitleWeb`, `bindingWebNote`, `resizeRail` or `dropRecipeOpen`; only the pinned-text unit test guards them. In `results.spec.js` the word `Function` in `#status` is another label than `batch.state.skipped` and stays.

Specs I changed because they named an old word, all owned by someone else, so `check-ownership lane ui` lists them: `bindings.spec.js`, `drop.spec.js`, `fable-get.spec.js`, `fable-parity.spec.js`, `fable-preview.spec.js`, `fable-recipe-drop.spec.js`, `fable-recipe-files.spec.js`, `fable-recipes.spec.js`, `fable-shell.spec.js`, `fable-transform-combined.spec.js`, `fable-transform.spec.js`, `fable-worked-example.spec.js`, `run-modes.spec.js`, `steps-panel.spec.js` (integrator) and `fable-transform50.spec.js` (beta lane). Each change is one old word to the new one; the diff of `ca7b22f` shows them. Unit: `plan-run.test.js` (ui) has the plan summary in the new words.

Results here: lint 0 findings; unit tests 2149, 2141 pass, 0 fail, 7 skipped; Chromium: the five specs that failed on old words pass again. The visual specs that fail here until the baselines are regenerated, because the words in the images changed: `fable-visual` matrix at 1280 (light, dark) and recipe-preview at 1280 (light, dark) and 390, and `visual.spec.js` `09-settings-dialog` (four, the labels). `visual.spec.js` `08-vba-module` at 390 fails here in both themes; the light one also failed at `96bf230^`, before any U7 work, and I did not check the dark one against the earlier code. The Files list images (`ready`, `done`, `doneWithFailures`, `previewing`, `running`) now show Refused instead of Skipped, which is under the tolerance, so they pass and are stale.

## Open

- U6 behaviour to know: the index column counts the visible rows, not the source rows. The selection clears when the toggle changes the rows.
- Ctrl+A then Ctrl+C on a selection larger than the loaded pages copies empty text for the rows that are not loaded. This is how selection copy already worked; I did not change it.
- The 5,000 file Preview stall is 153 ms, at the 150 ms line.
- The variants list's summary arrow sits about 16 px before the name (its margin plus the row's gap). I left it, because changing it moves visual baselines.
- Engine skips on tests I added: `fable-matrix.spec.js` twice and `grid.spec.js` once skip off Chromium with the reason on the skip line (the clear pseudo-element screenshot and the scroll bar width, which Playwright reports as none on Firefox).
- Scaled scroll: a grid taller than 10 million px maps scroll to row by a ratio of 3 at 1,000,000 rows, so one pixel of scroll is three rows.

## Needed from another owner

- integrator, visual baselines (`tests/__visual__`): `fable-shell-matrix-1280x800-light` and `-dark` change on purpose. A line above the grid reads "1 unchanged row is hidden" with a Show unchanged rows button. I did not touch baselines. U7.2 changes none: the filter keeps the 19 px floor.
- integrator, `tests/e2e/visual.spec.js` `T-I-04: 08-vba-module at 390x844 in the light theme`: on my local Chromium 141 it differs by 743 pixels, and it differs by the same 743 at 96bf230^, before any U7 work. I do not know whether CI sees it. If CI is green on Chromium it is my environment's fonts.
- integrator, `tests/lint/checks.js`: I set `NATIVE_CONTROL_DEBT` to `{}` in U7.3, as U7 allows.
- integrator, `styles/app.css` line 209: at 390 wide with a file open `.file-name` spills over the Search button (finding 1 under U8). A rule that clips it (an inner element with `overflow: hidden; text-overflow: ellipsis`) or hides the name at that width is yours to choose.
- integrator, `src/ui/strings.js`: `settingsNote` reads "Only the theme is remembered." and should say what the home footer says, that the theme and the recipes you choose to save are remembered (finding 3 under U8). `tests/` has no check for the note.
- integrator, `tests/__visual__`: `fable-shell-previewing-390x844-light` and `fable-shell-running-390x844-light` show the run bar below the fold. The bar is now sticky, the render differs by less than the tolerance, and the CI job can regenerate them.
- integrator, `docs/fable/ownership.json`: `tests/e2e/fable-final-walk.spec.js` is named as mine in U8 but is not in the ui lane's `owns`, so `check-ownership lane ui` and `handover-check` report it as `integrator`. Add the path to the ui lane.
- integrator, merge commit: put `[update-baselines]` in the message when you merge this branch into `fable`; the job reads the head commit of the push to `fable`, and my commit's own marker is not seen there.
- integrator, `src/app/outputs.js` line 76: the report gives `refused` to every file whose code does not start with `skip.`, which includes `file.lockFile` and `file.unsupportedExtension`. DECIDED 26 says those two are Skipped in the report as well; the Files list says Skipped for them now.
- integrator, `S.setRunReady` and the counts line: it still reads `N ready · M skipped · K failed`, and a Refused file in the list counts as skipped there. Not in the requests; say if it should read refused.
- integrator, ownership: U9 changed 14 integrator-owned specs and one beta-owned spec (`fable-transform50.spec.js`) by one old word each, as the brief asks; `check-ownership lane ui` lists them. A merge from the beta lane may conflict on that one line of `fable-transform50.spec.js` (the plan summary words).
- integrator, merge commit: put `[update-baselines]` in the message again when you merge U9; the words in the matrix, recipe-preview and settings images changed.

HAND BACK 7bd72a7
