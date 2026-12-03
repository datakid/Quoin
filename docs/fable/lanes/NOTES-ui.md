# Notes: ui lane

Written by the ui lane only. The integrator reads this and moves what matters into PROGRESS.md and MANAGER.md.

Brief: docs/fable/lanes/ui.md

## State
Updated: 2026-12-01 at 96bf230
Milestone: U7.2 (the file filter's own clear button) is in progress: its WIP commit 96bf230 is on the branch and two checks fail. U6.1 and U7.1 are done on Chromium.
Last green commit on my branch: 837d089 (browsers run 46310979089: Firefox 0 failed, WebKit 0 failed). The U6 head, run 46353250134, had one failure, `fable-scale.spec.js:108`, which the integrator has since fixed. U6.1, U7.1 and U7.2 have had no browsers run yet.
Next action: finish U7.2, then U7.3 (tooltips), U7.4 (scrollbars) and the four-core section of `performance.md`, then add a row here for U6.1 and U7. After U7, return to the docs lane: add the License section to the README, then D2, D3, D4.
Blocked on: a string. U7.2 needs an accessible name such as `setFilterClear`: "Clear filter" in `src/ui/strings.js`, which is not mine. It uses `S.clearSource` ("Clear") for now.
Uncommitted work: none

What U7.2 still needs. (1) My new test asserts that the engine's clear button computes to `display: none`, and that fails on Chromium: check whether the pseudo-element rule is applied, or drop that assertion and check it by a screenshot instead. (2) `fable-visual` `fable-shell-file-open-390x844-light` now differs, so the filter's layout changed where it should not have. Compare the actual and expected images before changing anything.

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
| U7.2 filter clear button | `src/ui/set/shell.js`, `styles/set.css`, `tests/e2e/fable-matrix.spec.js` | 96bf230 (WIP) | Unfinished, see State. | |

Existing tests changed by U6, because the user decided unchanged rows are hidden: in `fable-matrix.spec.js`, the row count test (now visible plus unchanged equals all), the neutral status test and the verdict words test (both press Show unchanged rows first) and the five thousand rows test (the first visible row is book0001, book0000 is hidden); in `fable-row-diff.spec.js`, the arrow keys test and the unchanged row test (both press Show unchanged rows first).

## Open

- U6 on Firefox and WebKit is unverified until run 46353250134.
- U6 behaviour to know: the index column counts the visible rows, not the source rows. The selection clears when the toggle changes the rows. The button changes both its label and `aria-pressed`, so a screen reader says "Hide unchanged rows, toggle button, pressed". A constant label with `aria-pressed` only is a small change in `result-matrix.js` and `strings.js`.
- Ctrl+A then Ctrl+C on a selection larger than the loaded pages copies empty text for the rows that are not loaded. This is how selection copy already worked; I did not change it.
- The 5,000 file Preview stall is 153 ms, at the 150 ms line.
- Scaled scroll: a grid taller than 10 million px maps scroll to row by a ratio of 3 at 1,000,000 rows, so one pixel of scroll is three rows.

## Needed from another owner

- integrator, visual baselines (`tests/__visual__`): `fable-shell-matrix-1280x800-light` and `-dark` change on purpose. A line above the grid now reads "1 unchanged row is hidden" with a Show unchanged rows button. I did not touch baselines.
- integrator, `tests/e2e/fable-scale.spec.js` line 131: it expects `grid.rowCount` to be `COUNT * 6`, and unchanged rows are no longer drawn. Replace that line with `const counts = await page.evaluate(() => ({ visible: window.__quoin.shell.matrix.grid.rowCount, hidden: window.__quoin.shell.matrix.verdicts.filter((v) => v === 'unchanged').length })); expect(counts.visible + counts.hidden).toBe(COUNT * 6);`. The CSV assertion above it still holds.
- integrator, strings: none needed beyond `matrixHiddenCount`, `matrixShowUnchanged` and `matrixHideUnchanged`.

HAND BACK 96bf230
