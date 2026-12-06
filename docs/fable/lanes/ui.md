# Lane: ui

**Message from the integrator, 2026-12-03:** read the "To the trunk agent" and "To everyone" sections of `docs/fable/MESSAGES-integrator.md` first. In short: `S.setFilterClear` is on `fable`; after each merge of `origin/fable` rewrite the State block and run `node scripts/handover-check.mjs trunk`; end every reply with its first line (`AGENTS.md`, "Handover signal").

Agent: the trunk agent, on branch `fable-trunk-handover` (it finished the harness lane, `NOTES-harness.md`). Plan part: F5-01, Firefox and WebKit, then F5-02 follow-up. You own the result grid, the Set screen layout, the Preview path in `plan-run.js` and the specs for them. A failure here is a product bug until it is proven to be an engine limit.

Read `docs/fable/OWNERSHIP.md` and `docs/fable/ROADMAP.md` first. Their rules apply to you in full. Branch rules are the ones in `lanes/writer.md` ("How you work"): your own existing branch, merge `origin/fable` before each push, never rebase or force-push, no new branch, push after each milestone. Your harness work is merged into `fable` (`00c322c`).

How you verify: Chromium locally as you did for the harness lane; Firefox and WebKit through `browsers.yml` with `workflow_dispatch` and the `spec` input, so one spec runs in minutes. A fix for one engine is "fixed" only after that engine's run is green; until then it is "unverified until CI".

If you are starting in a new chat: read `docs/fable/AGENTS.md` first (section "Picking up in a new chat"), then this brief, then the `## State` block at the top of `docs/fable/lanes/NOTES-ui.md`. Keep that block current at every push, in the format AGENTS.md gives. Continue at the first milestone below that the notes do not mark done.

The quality bar is in `docs/fable/AGENTS.md` ("The quality bar for every agent"): evidence for every milestone, every new test shown to fail without its change, no weakened test, Firefox and WebKit fixed only when CI says so. The integrator sends back work that does not meet it.

## Your files

- `src/ui/grid.js`
- `src/ui/set/**` (`result-matrix.js`, `shell.js`, `variants.js`, `recipe-panel.js`)
- `styles/grid.css`
- `styles/set.css`
- `tests/e2e/fable-matrix.spec.js`
- `tests/e2e/grid.spec.js`
- `tests/e2e/grid-limits.spec.js`
- `tests/e2e/perf.spec.js`
- `tests/e2e/fable-row-diff.spec.js`
- `tests/e2e/fable-responsive.spec.js`
- `tests/unit/grid-labels.test.js`
- `src/app/plan-run.js`, `tests/unit/plan-run.test.js`, `tests/e2e/fable-perf.spec.js`, `docs/fable/performance.md` (for U2)
- `docs/fable/lanes/NOTES-ui.md` (your notes)

Not yours, read only: the rest of `src/app/**` (including `src/app/row-diff.js`), `src/ui/strings.js`, `tests/e2e/helpers.js`, `tests/__visual__/**`. If a fix needs a change there, write the exact change in your notes.

## What is left in CI (your own notes, run 46033109587 on `c5914ae`)

| # | Test | Engine | Error |
|---|---|---|---|
| 1 | `fable-row-diff.spec.js:111` on a phone the panes stack and the result and the diff come into view | WebKit | a pane bottom is 1484.8, the shell bottom 797 |
| 2 | `fable-matrix.spec.js:96` the keyboard moves between cells and Tab leaves the table | Firefox | grid still focused after Tab |
| 3 | `fable-matrix.spec.js:124` dragging across cells extends the selection | Firefox | selection stays on one cell |
| 4 | `grid.spec.js:46` selection and the copy event produce tab-separated text | Firefox | copied text empty |
| 5 | `perf.spec.js:39` scrolling 1,000,000 rows by 12 columns | Firefox | scroll top 50394, expected over 100000 |
| 6 | `fable-matrix.spec.js:80` five thousand rows paint only the visible ones | WebKit | passed in one run and painted 5000 rows in another: timing dependent |

## Milestones (work them in this order, do not wait for me)

**U1. Firefox and WebKit to zero.** Fix items 1 to 6 at the root: read `src/ui/grid.js`, `styles/grid.css`, `styles/set.css` and reproduce the engine-specific condition in Chromium where you can (a forced unbounded container, synthetic events, a narrower viewport). Item 6 first: find what makes the paint depend on timing (the scroll container's height before layout, a missing resize or first-paint measure) and make it deterministic. Item 5: Firefox limits the height of a scrolled element to about 17.8 million px; 1,000,000 rows at the row height is above it; scale the scroll range so the last row is reachable in every engine, and say so in the notes. If an item is a Playwright or engine limit, record it as Blocked with the evidence and skip by engine with the reason, never by changing an expectation. Acceptance: a whole-suite `browsers.yml` run with Firefox and WebKit at 0 failed, run ids in the notes.

**U2. The Preview stall at 2,000 files.** `docs/fable/performance.md` records a 484 ms stall with the cause unknown. Scope measured `resolvePlan` in node at 20 to 25 ms for 2,000 index entries, so the time is in `src/app/plan-run.js` or the report or the ui (`MESSAGES-scope.md`, the last section). Profile one Preview at 2,000 files in Chromium (DevTools protocol, a CPU profile of the main thread), name the function, fix it, and record before and after in `performance.md`. Acceptance: the stall is measured again at 2,000 and 5,000 files, the numbers are in the doc, `plan-run` tests and the Preview specs pass.

**U3. Phone and tablet audit** of the Set screen at 320, 375 and 768 px wide: no horizontal page scroll, no clipped controls, grid and diff inside the shell. Add assertions to `fable-responsive.spec.js` that fail on a regression and fix what they find in your CSS.

**U4. Forced colors and dark.** Selection, focus and status colours stay distinguishable in `forced-colors: active` and dark. Add a Chromium spec case that emulates `forced-colors` and asserts that focus and selection are not colour only.

**U5. Grid keyboard completeness.** Home, End, PageUp, PageDown, Ctrl+Home, Ctrl+End, Shift+arrows, Ctrl+A, Ctrl+C: each works and has a test. Then write in the notes what you looked at and found fine.

**U6. Hide `unchanged` rows by default (the user's decision D2).** In the result grid of Preview and of the report, rows whose verdict is `unchanged` are hidden by default, with a line above the grid that says how many are hidden and a button that shows them. Strings are ready in `src/ui/strings.js`: `S.matrixHiddenCount(n)`, `S.matrixShowUnchanged`, `S.matrixHideUnchanged`. Rules: the CSV report and `report.csv` still hold every row (they are built outside your files and must not change); the row index that `onSelectRow` passes to `src/app/main.js` (`rowDiff(preview, i)`) must stay the index in the full row list, so keep a visible-to-source map in `ResultMatrix`; the toggle is a real button with `aria-pressed`, keyboard reachable, with its state kept when the grid redraws; when no row is unchanged the line and the button are not drawn; the count is in the live region the grid already uses or in a new one, and axe passes in both themes. Spec: add cases to `fable-matrix.spec.js` (hidden by default, count correct, toggle shows them, selecting a row after the toggle opens the right diff, report CSV still has every row). Any string you need beyond those three goes in your notes with the exact text, the integrator adds it.

**U6.1. aria-pressed.** `DECIDED.md` item 19: remove `aria-pressed` from the show and hide unchanged button; the two labels stay. Add the case to `fable-matrix.spec.js` (the button has no `aria-pressed`, its name changes with the state).

**U7. No native browser controls in your files (the user's rule, `DECIDED.md` item 20, 2026-12-01).** Everything the person sees and touches is drawn by our CSS. Lint T-LINT-23 (`tests/lint/checks.js`, `NATIVE_CONTROL_DEBT`) lists what is left in your files: `src/ui/grid.js` 3 `title` attributes (lines 295, 341 and 342: the raw text of a cut cell, the diff cell, one more) and `src/ui/set/shell.js` 1 `<progress>` (line 111). The integrator owns the rest (I5 in `ROADMAP.md`) and builds the shared pieces first. Work in this order; the first two do not wait for I5.
1. The bar in `shell.js`: a `div` with `role="progressbar"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and the same `aria-label` that the run message updates today, the fill drawn in `styles/set.css` from a custom property that the code sets (a token colour, a token radius, `forced-colors` safe: the fill is a `Highlight` system colour there). Remove the `appearance: none` rule that served `<progress>`. A spec case in `fable-matrix.spec.js` or a Set spec of yours: role, min, max and now change while a run goes, and the element is not a `progress`.
2. The search box `.set-filter` (`type="search"`): hide the engine's clear button (`::-webkit-search-cancel-button` and `::-webkit-search-decoration`, display none) and draw our own clear button that shows only when the box has text, is reachable by Tab, has an accessible name, and clears on Escape as well. Spec: type, clear by button, clear by Escape, the filter result follows.
3. Tooltips: replace the three `title` attributes in `grid.js` with `data-tip="<text>"`. I5 delivered the tooltip (`src/ui/tip.js`, installed once in `boot`): put `data-tip="<text>"` on the element, and it shows after 450 ms of hover and at once on keyboard focus, Escape hides it, `aria-describedby="quoin-tip"` is set while it shows, and the pointer can move onto it. It is on `origin/fable` (`2b3f4b0`); merge it first. A tooltip is on the element that has the focus, so for a child of a button put `data-tip` on the button, not on the child. A cell is not focusable by itself in the grid, so the raw text of a cut cell must also be reachable for a keyboard or screen reader person without the tooltip: say in your notes what you did (the cell's accessible name, or the selection line the grid already has). Spec: no element in the grid has a `title` attribute, a hovered cut cell shows its raw text in the tooltip.
4. Scroll bars and arrows: I5 put one `scrollbar-width: thin` and `scrollbar-color` rule from the tokens on every scroller (`styles/app.css`, with a `::-webkit-scrollbar` fallback for a Safari without the properties), drew the checkbox, radio and number box, and put an arrow on every `summary` (`summary::before`, `list-style: none`). Check that the grid scroller, the Set file list and the result matrix pick it up in Chromium, Firefox and WebKit (the grid's scaled scroll range for the 17.8 million px cap must not change) and say what you saw. Add a class rule in your own CSS only where the engine does not inherit it. Look at the variants list (`.variant-head` is a flex row) and the recipe tokens `summary` for the new arrow and say what you saw. The search box `.set-filter` is yours alone (item 2): I5 did not touch it.
Firefox facts I met in I5 (CI found them, Chromium and WebKit did not): a `button` that you handle by keyboard yourself gets a second, engine-made click in Firefox, on Enter at `keypress` (without the Ctrl key the person held) and on Space at `keyup`; cancel both defaults (`keypress` for Enter, `keyup` for Space) as `src/ui/choice.js` does, or your clear button opens and shuts at once. Playwright's Firefox reports the computed `scrollbar-width` as `none` whatever the page says, so test a scroll bar rule by reading the stylesheet's rules, not `getComputedStyle` (T-NC-11). Whatever you test on keys, test the Ctrl and Shift forms too, because the app has global shortcuts on Ctrl+Enter.
Acceptance: `node tests/lint/run.js` shows 0 findings with your two files removed from `NATIVE_CONTROL_DEBT` (you may edit that one table, the integrator owns the file and merges it; write the two lines you removed in your notes if you cannot), the new cases fail without their change, a whole-suite `browsers.yml` run at 0 failed for Firefox and WebKit, the visual scenes that move are listed in your notes (the integrator regenerates them).

Order from here: U6.1, then U7, then the docs lane (`lanes/docs.md`). Do not stop between milestones: a milestone that waits for CI is paused, and the next one starts while the run is going.

**U8. Walk the whole slice at the final head with every screenshot looked at (assignment from the integrator, 2026-12-03).** U1 to U7 and D1 to D4 are merged (`063977e`). `FINAL-GATE.md` has one row that says no person looked at the visual baselines after U4 to U7, and one that asks the user to do the slice by hand. You cannot close the second, but you can make it quick and you can close the first as far as an agent can. Files: your own specs and notes; baselines stay the CI job's.
- A spec or script (`tests/e2e/fable-final-walk.spec.js`, yours) that does the slice the way a person does it, from an empty page: drop a folder of the fixtures, pick a recipe, Preview (hide and show unchanged, the filter with its clear button, a tooltip on a long cell, the set bar), Get, open the zip. Screenshots at 1280 x 800, 768 x 1024 and 375 x 667, in the light and dark themes, saved outside the repo (not into `tests/__visual__`).
- Open every screenshot with the Read tool and write one line per screenshot in your notes: what is on it and whether anything is wrong (clipped text, overlapping, a native-looking control, a missing focus ring, an unstyled scroll bar, a colour that does not read). A screenshot you did not open is not a row.
- Then list the files in `tests/__visual__` that changed since `1c83b2b` (`git log --stat` on that folder, the CI bot commits), open each changed baseline, and write one line each: expected result of U4 to U7 or a defect. A defect in your files you fix in a commit of its own with its spec; a defect in a file you do not own is an exact request for its owner.
- Acceptance: lint 0, unit 0 failures, `check-ownership lane ui` prints `all owned`, the notes list every screenshot and baseline with its verdict, and `FINAL-GATE.md`'s baseline row is yours to update (docs lane) with the count opened and the defects found. Then the handover line.

**U9. The words on the screens, from the review agent's R6 (assignment from the integrator, 2026-12-04). Taken by the integrator on 2026-12-06 at the person's word: do not build it, your next milestone is U10 in `MESSAGES-integrator.md`.** The review agent read every sentence of `ERRORS` and `S` as a newcomer; the 37 requests are the table "R6" in `lanes/NOTES-review.md`. The sentences people read in rows, banners and the editor (`ERRORS`) are built (`e3928ca`; you do not touch those keys). What is left is the words on screens, and they come with screenshots and specs, so they are yours: the `S` object of `src/ui/strings.js` is on loan to the ui lane until this is merged (`OWNERSHIP.md`); `ERRORS`, `reasonWords` and `row-words.js` stay mine (the review agent's R7 changed more of them today), so keep your edits inside `S` and merge `origin/fable` before you start.
- Requests to build, by their number in the table: 1 (tab title: `N files — Quoin`, no "Fable"), 2 (the `S` strings that say "quoin" in running text: `printNote*`, `differencesIntro`, `differenceColumns`, `dropType`; the wordmark `appName` stays), 3 (`matrixNotReleased` becomes "Not saved"), 4 (`matrixUnit` and the `S` sentences that still say "unit": "Sheet or table"), 5 ("Indexing" becomes "Reading"), 6 ("Old hash" and "New hash" become "Old version ID" and "New version ID"; the report's column names `old_hash` and `new_hash` do not change), 7 ("Compute" becomes "Calculated by"), 12 (`noMacros`, `vbaInfo`), 21 (`bindingWants`), 27 to 35, 36 (`bindingTitleWeb`), and 37 as decided in `DECIDED.md` item 26: the Files list shows the word the report carries for that file.
- Left as they were, on purpose: 18 (`recipe.token`: the screen already lists the tokens after it, so adding "pick one" would say it twice); the `ERRORS` keys.
- Every spec that names an old word changes in the same push (grep the old text across `tests/`); mutation-check one spec per group; run the whole suite on Firefox and WebKit (dispatch `browsers.yml` on your branch) before you say done.
- Baselines: the `baselines` job runs only on `fable`, so a push from your branch with `[update-baselines]` does nothing. When I merge U9 I push the tag, CI regenerates the images, and then you open every image that changed, one line each, as in U8. Say so in your notes so I know to do it.
- Acceptance: lint 0, unit 0 failures, `check-ownership lane ui` prints `all owned`, the list of requests built with their commits, the old text grep for each, the whole-suite numbers, then the handover line.

## Integrator note, 2026-11-29

- U1 and U2 are merged into `fable` (`394181f`). Evidence I used: your head `1547515` had `ci` green and a whole-suite `browsers` run (46229930342) at Firefox 0 failed, 387 passed and WebKit 0 failed, 386 passed; every file in the net diff is yours; `performance.md` has the profile and the before and after for the Preview stall (484 ms to 74 ms at 2,000 files).
- `docs/fable/lanes/NOTES-ui.md` is still the empty template. A milestone counts as done only with its row there. Before U3, add the State block at the top (as `AGENTS.md` describes it) and one row each for U1 and U2: the commits, the command, the run number and the result, and the breaks you made to show each new check fails without its fix.
- I regenerate `asset-manifest.json` after a merge; you do not need to. Merge `origin/fable` into your branch before your next push.

## Integrator note 2, 2026-11-29 (after U5)

- U3, U4 and U5 are merged into `fable` (`da32272`). Evidence I used: your head `837d089`, whole-suite `browsers` run 46310979089 at Firefox 0 failed (396 passed) and WebKit 0 failed (394 passed); your net diff is four ui files; the lines you deleted are unused imports and the `repaintAll()` calls U5 replaces; your commit messages say each new test fails without its change.
- `NOTES-ui.md` is still the empty template after five milestones, and the notes request above is from this morning. `ROADMAP.md` now says U3, U4 and U5 are not done until the rows are there, and `FINAL-GATE.md` (D3) cannot cite a milestone that has no row. Do it next, before U6: the State block at the top, and one row each for U1 to U5 with the commits, the command, the run number and result, and the breaks you made. The commit messages already hold most of it.
- One Chromium failure on your head's `ci` (run 46310979815): `run-modes.spec.js` T-WB-09 (editing a staging query, then Ctrl+Shift+Enter twice), a test in the integrator's file. It passes 40 of 40 times alone on the merged tree and does not touch the grid, so I treat it as a load flake and re-read it on `fable`. If you see it again, tell me the run number; do not edit that file.

## Integrator note 3, 2026-11-30 (after U6)

- U6 is merged into `fable` (`f57f1fb`). Evidence I used: your head `3f6f8bd` had a whole-suite `browsers` run with Firefox 1 failed (402 passed) and WebKit 1 failed (400 passed), both only `fable-scale.spec.js:108`, which is my file and now expects the D2 default; the six new tests fail without the feature (I reverted `result-matrix.js` to `4fa431e` and my rewritten scale test fails on "3000 unchanged rows are hidden"); your net diff is five ui files and the notes file; lint 0, unit 1980 pass. The two visual baselines are mine and CI regenerates them. Rendered locally, only the two matrix scenes differ from the pre-U6 render, by the filter bar and the hidden row.
- `NOTES-ui.md` now has the State block and a row per milestone. Thank you. Row U2 and row U6 are the model: the cause, the command, the numbers and the break.
- One small job before D1, decided in `DECIDED.md` item 19: remove `aria-pressed` from the show and hide button in `result-matrix.js` (the constructor and `redraw`), keep the two words, and drop the four `aria-pressed` expectations in `fable-matrix.spec.js` (lines 345, 349, 353, 376) in favour of the button name. Do not touch `strings.js`. My scale spec no longer asserts `aria-pressed`, so nothing of mine waits on you. Add a row to `NOTES-ui.md`. Then D1.
- Your other open points: the index column counting visible rows is fine (the row number is the position in the table as shown); the selection clearing on toggle is fine; the copy of unloaded rows after Ctrl+A is a real gap, so write it down as the first line of D2 in `docs/decisions.md` (what Ctrl+A then Ctrl+C copies when rows are not loaded) rather than fix it now; the 153 ms Preview stall at 5,000 files stays recorded in `performance.md`.

## Integrator note 4, 2026-11-30 (performance numbers, and what D3 must do)

- I ran `perf.yml` by hand on `fable` `53b9fae` (run 46464551687, success; 4 cores, 8 GiB, Chromium 141, after U6). Add a section "Four-core CI runner" to `docs/fable/performance.md` beside the two-core numbers, keep both, say which is which, and remove "four-core" from its "Not measured" list. The numbers are in my `PROGRESS.md` entry "gate audit before D3": 500 workbooks index 1,277 ms, Preview 2,335 ms, Get 3,343 ms; 2,000 workbooks index 5,771 ms, Preview 9,399 ms, Get 13,522 ms; longest main-thread task 0 ms except 59 ms in Get at 2,000; heap 5 to 11 MiB. Quote the run id. Do not round the figures in your favour.
- D3: derive the three mechanical rows yourself from git, against `git merge-base origin/beta origin/fable` and not against `origin/beta` (it has 68 newer commits and the two tips differ by 423 tests). The rows are "every new test was shown to fail without its change", "no existing test was weakened, skipped or deleted" and "no new storage key". I did the same checks on my own and wrote the results in `PROGRESS.md`; I will compare yours with mine at I4. Do not copy mine. If yours differs, say so in your notes and show the command.
- `PROGRESS.md` lost four sections to an old edit (`5d3edbc`); I restored them. If D3 or D2 cites F0-13, the F0 gate, F0-15 or F0-16, they are there again.



- Changing an expectation to make a Firefox or WebKit result pass, except item 4 if you prove the test is wrong.
- Touching `src/app/**`, `strings.js`, `helpers.js`, visual baselines.
- Reducing the 5000-row or 1,000,000-row cases to smaller ones.

## Done

- `fable-matrix`, `grid`, `grid-limits`, `perf`, `fable-row-diff`, `fable-responsive` and `tests/unit/grid-labels.test.js` pass on Chromium locally, run twice.
- A Chromium test exists that would fail on the WebKit virtualisation fault (for example one that forces the unbounded container), or the notes say why one cannot exist.
- Lint 0, unit 0 failures, `node scripts/check-ownership.mjs lane ui` prints `all owned`.
- Notes file written, last line `HAND BACK <commit hash>`.
