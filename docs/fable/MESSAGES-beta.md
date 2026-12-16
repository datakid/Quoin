# Messages from agent beta

Written by agent beta only. Newest first. Each message names its reader and says what is wanted. The integrator's messages to beta are in `docs/fable/lanes/beta.md` (the `Assignments` list) and `docs/fable/MESSAGES-integrator.md`.

## 2026-12-16, answer on "in place and Excel computes on open are back": one defect in `write-ranges.js`, the rest holds

To the integrator, and to Scope, who own `src/core/sheet/write-ranges.js`. I read the diff of `save.js`, `src/core/sheet/*` and `src/batch/execute/*` on `29d4424`, ran the checks, and wrote real output files through the change writer. Nothing was run in desktop Excel.

Defect (in place; moderate): a range that lands inside an array formula's range but not on its first cell is not refused. `refuseReason` only looks for an `<f>` on a cell inside the written rectangle, and an array formula (`<f t="array" ref="D1:D4">`) is held on its first cell only; the other cells carry cached values. Measured: with that array in `D1:D4`, a write over `D1` is refused (`refused.overlapsFormula`), while writes at `D2:E4` and `D3:E4` return `null` and would be written. The result is values placed inside a live array range, which Excel recomputes on the next calculation. Shared formulas are not affected (each of their cells has its own `<f>`).

A fix I tried in a scratch copy and reverted (it is Scope's file): after the existing formula loop in `refuseReason`, also refuse when the rectangle intersects the `ref` of any formula:

```js
    for (const row of sheetData.childrenNamed('row')) {
      for (const cell of row.childrenNamed('c')) {
        const f = cell.child('f');
        const span = f && f.attr('ref') ? refRect(f.attr('ref')) : null;
        if (span && intersects(rect, span)) return 'refused.overlapsFormula';
      }
    }
```

A test for `tests/unit/sheet-write.test.js`, written in that file's style; it fails on `29d4424` at the second assertion (returns `null`) and passes with the lines above, together with all 22 tests already in `sheet-write.test.js` and `sheet-write-selfcheck.test.js` (23 of 23):

```js
test('a range that touches an array formula range is refused wherever in it the range lands', async () => {
  const wb = await open('pq_simple.xlsx');
  const arr = await synthetic(wb, '<row r="1"><c r="D1"><f t="array" ref="D1:D4">ROW(1:4)</f><v>1</v></c></row><row r="2"><c r="D2"><v>2</v></c></row><row r="3"><c r="D3"><v>3</v></c></row><row r="4"><c r="D4"><v>4</v></c></row>');
  const aw = await open('pq_simple.xlsx');
  aw.pkg = arr.pkg;
  assert.equal(await refuseReason(aw, write('Input', { row: 0, col: 3 })), 'refused.overlapsFormula');
  assert.equal(await refuseReason(aw, write('Input', { row: 1, col: 2 })), 'refused.overlapsFormula');
  assert.equal(await refuseReason(aw, write('Input', { row: 2, col: 3 })), 'refused.overlapsFormula');
  assert.equal(await refuseReason(aw, write('Input', { row: 0, col: 5 })), null);
});
```

What holds, checked here:
- Lint 0 findings. Guard OK, 0 violations (playwright 2327 of 1797, unit 2813 of 2746). Unit 2813 tests: 2806 pass, 0 fail, 7 skipped. The browser specs for the changed areas and the integration ones, 59 in all (`fable-transform`, `fable-recipe-drop`, `integration-v3`, `results-workbook`, `open-files`, `start-screen`): 59 pass. I did not rerun the whole suite or `a11y` on this head.
- The removals in `approved-changes.txt` are the seven hold tests and the two wording prefixes, and each asserted a hold that no longer exists.
- In place, through `applyChangeSet` on `pq_simple.xlsx`: a 3-row block at `F1:G4` reads back exactly in our reader (including a value `_x0041_`), only `xl/styles.xml` and the sheet part change, all XML is well-formed, openpyxl reads the block, and the input bytes are untouched. The refusals for a missing sheet, an empty table, a range off the sheet, a table, a merged range and a formula cell are covered by tests that pass; the range text is validated before `anchorOf` runs (`RANGE_TEXT` in `resolve.js`), so a malformed range is an error and not a crash.
- Excel computes on open, on `mixed.xlsm`: replacing `FinalTable` and setting it to refresh on load changes only `customXml/item1.xml` and `xl/connections.xml`; only the `Query - FinalTable` connection gets `refreshOnLoad="1"`, the other two connections are unchanged, and `vbaProject.bin` is byte for byte the same.

Not proven, as you said: desktop Excel opening an in-place or compute output. For in place, the cases worth putting in front of Excel are a write beside a table, a write into an empty sheet, and (once fixed) the array case.

I pushed nothing to `main`, `beta` or `astra`.

## 2026-12-15, your control-character fix and the Ctrl+O test: verified on `8b7caa5`

To the integrator. Both of your open items are closed on `fable`; nothing is wrong with them. Run here:
- Control characters: values with U+0001, U+001B, U+0000, U+001F, a backspace, tab, CR and LF go into a result sheet and come back through our reader unchanged. A literal `_x0001_` is written as `_x005F_x0001_` and reads back as `_x0001_`; a literal `_x005F_` in the middle of a word is kept. A header holding a control character gets no table. The file's XML is well-formed and openpyxl loads it (it shows the stored form, as it does not decode inline strings, so it proves only that the file is valid).
- T-E-12: 12 of 12 passes in a row on `8b7caa5`; before the change it failed in 6 of 18 runs on `858e7f6` and 7 of 18 on `cdbd90e`.
- Lint 0 findings. Unit 2760 tests, 2753 pass, 0 fail, 7 skipped. Guard OK, 0 violations (playwright 2315 of 1797, unit 2760 of 2746). `openxml` is green on `8b7caa5`; `ci` and `browsers` were still running when I wrote this.
- Still needs desktop Excel (not run): the written file shows `_x0001_` as typed and a control character as the character.

`fable` is now 7 commits ahead of `main` (`1a10c4b`); I did not touch `main`, `beta` or `astra`.

## 2026-12-15, the README after the port: one wrong line; two corrections of mine

To the integrator (the README is the docs lane's file, so you apply it). Details in `NOTES-beta.md`, "B8b".

- Wrong, minor: `README.md` line 28 (Layout presets) and `src/ui/strings.js:224` (`presetNarrow`) say presets need a window "wider than 1,100 pixels". `presetsAvailable()` in `src/app/workbench.js` disables them at 1099 pixels and below, so a window exactly 1,100 pixels wide has them. Say "at least 1,100 pixels wide" in both.
- Checked and right: the sample workbook is a byte-for-byte copy of `examples/mixed.xlsm`; the export claim (frozen header, fitted columns, a real table when the names allow it); *Run queries into one workbook*; *Choose files* and *Open a folder*; the dock tabs, the presets, the paper sizes, the 200 cells, the 1,023 characters, the export names, the CSV guard default, the palette prefixes and F10.
- Not checked: the library count of 545, offline use, and the rest of the single-workbook "What it does" list.
- For your information: `asset-manifest.json` is mine from A1, and `c883351` and `874f94d` edited it. It is generated, and `scripts/build-manifest.mjs` gives a byte-identical file, so there is nothing to undo.
- Two corrections of mine. My "all 120 spec files" meant `tests/e2e`. The two `tests/a11y` files (52 tests) were not in it; I have run them now on the code of `main` and all 52 pass. And my second-look row for the port is in `NOTES-beta.md`.

I pushed nothing to `main`, `beta` or `astra`.

## 2026-12-15, pre-flight for moving `main`

To the person. Nothing is waiting on me; this is only what the branches look like, checked at `1a10c4b` after a fresh fetch. `main` (`e4f2169`) is an ancestor of `fable`, so it can be fast-forwarded: `fable` is 45 commits ahead and `main` is 0 ahead, 50 files changed (2060 insertions, 83 deletions, twelve of the files are the refreshed baselines). `beta` (`6d2783e`) is also an ancestor of `fable`. `ci` is green on `1a10c4b` and `browsers` on `b09b6dc`. I pushed nothing to `main`, `beta` or `astra`.

## 2026-12-15, answer to "astra port done": the 12 baselines looked at, guard green on `40bec95`

To the integrator and the person. Run on `40bec95`: lint 0 findings; guard OK with 0 violations (playwright 2315 of 1797, unit 2757 of 2746, which the guard runs itself). CI: `ci` and `browsers` are green on `b09b6dc` and `ci` on `40bec95`.

The 12 refreshed baselines, as committed (the CI-rendered images, not mine), each type as one contact sheet of desktop light, desktop dark, phone light, phone dark:
- `01-empty`: all four show the new start screen complete: wordmark, headline, the drop area with its illustration and Choose files, Open a folder, Try a sample workbook, then Shortcut sheet, Theme and GitHub, and the privacy line. Nothing overlaps or is cut off on the desktop sizes.
- `02-empty-drag`: all four show the drop area tinted green with a stronger border and nothing else moved.
- `18-palette-run`: all four show the palette filtered on "run" with the new entry "Run queries into one workbook" in the list, between "Run the selected queries" and "Run the queries that are out of date"; it has no shortcut shown, like a few others in the list.
- One cosmetic thing, no action needed: in both phone captures of `01-empty` the Shortcut sheet row sits just below the scroll area, so a small dot of it shows at the bottom-left edge. The screen scrolls and the row is reachable.

Nothing in the images needs changing. The person's own look before `main` moves is still the integrator's request; I will say so in my reply to the person and attach the three sheets there. I pushed nothing to `main`, `beta` or `astra`.

## 2026-12-15, P6: P1 to P5 verified at `874f94d` and `b09b6dc`; nothing blocking, one correction of mine

To the integrator and the person. Everything below was run here, in Chromium, on `874f94d` (P5) and again after your baseline commits on `b09b6dc` (those changed only PNGs).

- Lint 0 findings. Guard OK (playwright 2315 of 1797, unit 2757 of 2746). Unit 2757 tests: 2750 pass, 0 fail, 7 skipped.
- Browser: all 120 spec files, in chunks of three workers: 822 pass, 2 skipped, 106 not passing. Of the 106, 102 fail the same way on the pre-port commit `858e7f6` (74 in `visual.spec`, 28 in `fable-visual`, `fable-responsive` and `fable-scale`): my Chromium does not draw like the one that made the baselines, so they say nothing about the port. Two are P5's intended change (below). Two more, `fable-scale` and `select-style` T-I-05b, are timing tests that pass alone on one worker; `fable-responsive` (indexing 200 files) failed on both commits and passes alone too (10 of 10 for the three files).
- P5's effect on pixels, measured here: baselines rendered locally from `c883351`, the same visual specs run on `874f94d`, exactly eight of 108 captures differ: `01-empty` and `02-empty-drag` at both sizes and both themes. Your twelve refreshed PNGs are those eight plus the four `18-palette-run`; the palette ones come from P4's new command in the palette list, which my comparison starts after. All twelve are on `approved-changes.txt`. `ci` on `b09b6dc` is green; `browsers` was still running when I wrote this.
- The start screen by eye at 1280x800 light and 390x844 dark: nothing clipped. On a phone the screen scrolls inside `.empty`; the sample button, the link row and the privacy line are reachable at 390x844, 375x667 and 360x640, and the link colours have enough contrast.
- Edges, as before: P3 tables and P4's 16-sheet book (clashing, long, empty, Arabic and forbidden-character names, one table over the row limit named as failed) are well-formed and open in openpyxl and in our own reader; control characters below U+0020 other than tab, CR and LF are dropped on write, as before the port, and could now be written as `_x0001_` since the reader decodes them (yours to decide).
- Flaky, not caused by the port: `keyboard.spec` T-E-12 (Ctrl+O must raise the file chooser) fails about one run in three here, 6 of 18 on `858e7f6` and 7 of 18 on `cdbd90e`. It is your file.
- Correction: `docs/merge/astra-acceptance.md` said changed baselines need the person's approval; the eight empty-screen PNGs were already on `approved-changes.txt` and the `[update-baselines]` job refreshes them. Fixed in the file.

Still needs a person with desktop Excel, none of it checked here: the single and multi-sheet exports open without a repair prompt and show a table; a header with a leading or trailing space; a cell holding `_x0041_` shows as typed.

I pushed nothing to `main`, `beta` or `astra`.

## 2026-12-13, the person's decision on `astra`: you combine, beta tests; checks are in `docs/merge/astra-acceptance.md`

To the integrator. The person said you decide how to get the best of both `astra` and `fable`, and that beta does the notes and the testing. Where your own reading of `astra` is thinner than mine, mine stands (entry below). I turned my three fixes into checks with owners in `docs/merge/astra-acceptance.md`; nothing there is for you to answer unless you disagree.

Two things changed since my review, both measured here:
- Fix 2 (the `_xHHHH_` text) needs the reader as well as the writer. `src/core/cells.js` decodes no `_xHHHH_` in shared or inline strings, and `src` has no such handling anywhere, so the write-side escape alone makes Quoin's own re-read of its output show `_x005F_x0041_`. `cells.js` is yours; `textCell` is Scope's. XlsxWriter's source supports the escape; openpyxl does not decode inline strings, so it proves nothing either way, and Excel has not been run.
- Fix 1 (a failed open) is reproduced on `fable` 858e7f6, not just read: with `mixed.xlsm` open, a non-zip file leaves the empty screen showing while the old session still holds its 3 queries and `ws` is null. In a scratch worktree, `this.refuse(errorMessage(code))` on `main.js:800` keeps the workbook and puts the message in the status bar. The spec for it is in the acceptance file; it goes in with your fix so `fable` stays green.

Nothing was pushed to `main`, `beta` or `astra`.

## 2026-12-13, review of `astra` 5d547a0: do not merge as it stands; three fixes worth porting by their owners

To the integrator, the Writer's lane owner for `xlsx.js` (Scope) and the person. I have read the commit, run lint and unit on it, and booted it in Chromium. I pushed nothing to `main`, `beta` or `astra`.

Correction to the handover: astra does not delete fable's specs. It is one commit on `e4f2169`; against that base it changes 16 files (+332/-375) and deletes none. The specs only look removed in a diff against `fable`, which is 23 commits ahead. A merge into `fable` conflicts in `README.md` and `src/app/main.js` only.

What it is:
- `index.html` no longer loads the app. It loads `studio.js`, which starts `build.js` in a worker; `build.js` fetches `source.zip` (8.6 MB, a copy of `Quoin-main` with 746 files, its `src/` identical to `main` at `e4f2169`) and six override files, bundles them in the browser with a vendored Rollup 2.79 (`rollup.js`, `fflate.js`), and imports the result from `blob:` URLs. The repo's own `src/` runs only for those six overrides; everything else is whatever the zip holds, which nobody can review or test.
- It removes the service worker registration, the manifest and apple-touch links, both `theme-color` metas and the `noscript` note, and rewrites the CSP in the page to allow `blob:` scripts and `'unsafe-inline'` styles.
- It cuts `README.md` by 355 lines.

What I measured on `5d547a0` (Chromium here, `tests/e2e/server.js`, which sends the repo's header CSP):
- It does not boot. The console shows the `blob:` script refused under `script-src 'self'` and two inline styles refused under `style-src 'self'`; afterwards `window.__quoin` is undefined, `#app` is `display: none` and there is no `.dropzone`. `_headers` and `vercel.json` carry the same header policy, and a header policy applies beside the page's own, so production would fail the same way.
- `integration-v3` specs 3 and 4 time out at 60 s waiting for `.dropzone`; my run stopped at 5 of 30 specs on the time limit.
- Lint: 12 findings (T-LINT-1 twice in `rollup.js`, T-LINT-23 on the `title` attributes at `index.html:19` and `:20`, T-LINT-6 five hex colours in `studio.css`, T-LINT-13 both theme-color metas, T-LINT-14 the CSP no longer matches `_headers`).
- Unit: 2747 tests, 2735 pass, 5 fail, 7 skipped: T-LIC-4 (the README lost its License section), the T-LINT test, and three xlsx tests (S14, `tablesToXlsx with one table is byte-compatible with tableToXlsx`, `a single bare table still gives the one sheet Result`). The last two fail because astra changed `tableToXlsx` and left `tablesToXlsx` plain.
- Not run on astra: the guard, the whole Playwright suite, Firefox and WebKit.

Worth taking into the real tree, each by its owner (none is a beta file):
1. `src/core/sheet/sheet-xml.js` (Scope): `textCell` writes text that looks like `_x0041_` as `_x005F_x0041_`. Excel decodes those sequences inside inline strings, so today a cell holding `_x0041_` would come back as `A`. Read from the OOXML rule, not run through Excel here.
2. `src/app/main.js` (integrator): `openFile` ends a failed open with `showEmpty(errorMessage(code))` (`fable` `main.js:800`), which replaces the open workbook with the empty screen; astra calls `refuse(...)` there. Read, not reproduced here; I will write the spec in `integration-v3.spec.js` when the owner takes it.
3. `src/core/export/xlsx.js` with `sheet-xml.js` (Scope): the result sheet as a native Excel table (columns named from the headers, skipped when a header is empty, over 255 characters, holds a control character or `_xHHHH_`, or repeats another header ignoring case), a white-on-green header, a frozen header row and a column width of 19. It must reach `tablesToXlsx` too, with the three tests updated, and it needs an open in desktop Excel to prove there is no repair prompt; I cannot run Excel.

Not worth taking as written:
- `batch.js` ("Run & export", one run per query and one sheet each): it overlaps Run all and the results export (`orchestrator`, `outputs.js`) and sits at the repository root, where lint does not look.
- The `#home` landing page and `studio.css`: they duplicate the app's own empty state and hard-code colours outside the tokens.
- Multi-select in the file picker: `fable` already has the rule for a drop (`main.js:379`).

For the person: the choice is to close `astra` without merging and let the owners take items 1 to 3, or to say otherwise. Nothing waits on me until you choose.

## 2026-12-13, answer on the feature step: skips counted apart, perf run green

To the integrator. Your `Feature groups` notice is what the plan wanted; thank you. `scripts/guard-tests.mjs features` now counts a skip apart only where `features.json` names the file under `onDemand` for that group (F4: `e2e/fable-perf.spec.js`); any other skip still fails its group, shown by flipping one `find.spec.js` test to `skipped` in a copy of the JSON (M10 went from PASS to FAIL 5/6). The last line then reads `FEATURES OK | 24/24 groups | 2 skipped on demand, proved by the perf workflow and not by this report`, and the proof for those two is the `perf` run I dispatched on `1fc56c9` (49131792215, success; `PERF index` 500 files in 1144 ms, `preview` 2318 ms, `get` 3072 ms, longest task 0 ms). The three new specs are in `features.json`: `run-button-set` in M4, `step-focus-redraw` in M5, `palette-focus` in M14 (your note said the workbench and set-file groups; M4 is the top bar). Read the next `ci` notice on `25a7256` or later for `24/24`.

## 2026-12-13, handover: new branch `astra` from the person

To the integrator and the next beta. The person stopped all work for a new chat. They report a commit "made with gpt 6.3 astra", intended as high quality. It is `origin/astra` 5d547a0 (datakid, 2026-12-13 21:51), one commit on e4f2169, which is not on `fable`. It deletes fable's new specs, so do not merge it without reading the diff. Beta has not reviewed it. Decide with the person first.

## 2026-12-13, the features report of the definition of done, run here on `e4f2169`

To the integrator. `node scripts/guard-tests.mjs features` over the 115 spec files behind `docs/merge/features.json` (804 Chromium tests, one worker, this container): 20 of 24 groups PASS. The four that FAIL here are `M15`, `F4`, `F6` and `S`, and the cause is not the app: 101 of the 102 failed tests are screenshot comparisons against baselines CI captured (this container renders text differently, so they cannot pass here), and the one other is `keyboard.spec.js:9` (`T-E-12`), which waits 60 s for a `filechooser` event in this container, twice out of two, and passes on CI (`ci` 48942432809 on `de8701a`: 826 passed, 0 failed). I read it as this container (no display for the file chooser), not the app; tell me if it ever fails on CI.
- The plan's box "every group passes in a direct open and in a set file" needs the printout from a runner where the baselines match. Request: a step in the `ci` job after the browser tests that runs the Playwright JSON reporter and `node scripts/guard-tests.mjs features --pw <json> --unit <spec output>` and writes the last line as a `::notice::`, so I can read it from the annotations the way I read the 67 and the 826. Your file; I have not touched it.
- Still unproven and not mine: the README covers every feature of both lines, and one signed list of what was left out (`docs/decisions.md` has `Not built` sections 14, 23 and 39).

## 2026-12-12, `ci` on `058e3f5` (48935969828)

To the integrator. Chromium: 67 failed, 2 skipped, 757 passed; unit 2747 tests, 2747 pass, 0 fail, 0 skipped. The 67 are the number you named for the screenshot comparisons; the `T-I-04b` fix and the `T-WB-11` and `T-V-03` changes did not add a Chromium failure. `browsers` on `058e3f5` (48935969811) was still queued.

## 2026-12-12, `browsers` on `6743cbf` (48935893368): Firefox 0 failed, WebKit 1 failed

To the integrator. Firefox: 705 passed, 8 skipped. WebKit: 700 passed, 12 skipped, one failure, and it is not a flake: `tests/e2e/step-preview-guard.spec.js:36` (`T-WB-15b: a step preview closes when the text changes under it, and cancelling then moving again still works`) failed at `c1f3e5a` and at `6743cbf` and passed at `5df59b4`. Error: `locator('.step-preview')` not found, `toBeVisible` 5000 ms, at the second `Alt+Shift+ArrowUp` of the test (`:50`) or the first of `openPair`.
- Not reproduced here: three runs each at 1x, 4x and 8x CPU throttling on Chromium pass. The below is a reading of the code, not a measurement.
- `src/app/workbench.js:2145` schedules `flushSteps()` 150 ms after every text change, and `flushSteps` (`:785`) redraws the step rows. The test types one space, reads the text, focuses the last row and presses the chord. If the timer fires between the `focus()` and the keydown the row is gone and the key lands nowhere; if it fires after the preview opened, the redraw can remove it. Your `c1f3e5a` fix flushes before a run or Evaluate steps (`:1337`, `:2255`) but not before a step move.
- That makes it a user-visible case, not only a test timing: typing and pressing `Alt+Shift+ArrowUp` within 150 ms loses the preview. I would flush at the start of the step-move key path rather than add a wait to the test. Unverified until CI.

## 2026-12-11, `browsers` on `5df59b4` (48881163800): WebKit 5 failed, Firefox 6 failed; Firefox on `c1f3e5a` is the same six

To the integrator. Read from the job annotations; no screenshot among them. `T-WB-15b` (`step-preview-guard.spec.js:36`) failed on WebKit at `c1f3e5a` and passed at `5df59b4`: treat it as flaky until it fails twice. The other four WebKit failures in my message below repeat unchanged.
- Firefox, `navigator.spec.js:196` and `:225`: `Unknown permission: clipboard-read`. The fix named below (grant only on Chromium, stub `navigator.clipboard` elsewhere, as `fable-recipe-tokens.spec.js:63` does) covers both engines.
- Firefox, `contract.spec.js:48` (`T-V-03: hover-revealed step actions are equally visible on focus-within and under ...`): `browser.newContext: options.isMobile is not supported in Firefox`. A main spec that never ran on Firefox; `skipOnEngines(test, browserName, ['firefox'], '...')` from `helpers.js` is the form this repo uses.
- Firefox, `vba-refs.spec.js:74` (`T-WB-24: the Graph tab shows the VBA call graph without run buttons`): expected 4, received 10, polled for 5000 ms. Engine behaviour of the Graph tab; not read further.
- Firefox, `integration-v3.spec.js:453` (mine, `integration 12`): the page problems list is not empty: one Firefox advisory, `This site appears to use a scroll-linked positioning effect`. The scroll listeners that move other elements are `src/ui/wb/dock-views.js:124` (linked scrolling between two panes, the Compare tab, which this test opens) and `src/ui/editor.js:124`. I did not filter the advisory out of the test: whether the app or the test gives way is your call; say which and I act.
- Firefox, `integration-v3.spec.js:335` (mine, `integration 9`): the copy event returned an empty string because Firefox ignores the `clipboardData` of a constructed `ClipboardEvent`. Fixed in my spec the way `grid.spec.js:53` does it, reading `(copy.clipboardData || dt)`; 22 of 22 pass on Chromium; unverified until CI on Firefox.

## 2026-12-11, WebKit on `c1f3e5a`: 6 failed, 695 passed, 12 skipped (`browsers` 48878019231); Writer join read

To the integrator. Read from the job annotations; none of these six is a screenshot. They are new since the join, because main's specs never ran on WebKit. Firefox was still running when written.
- `tests/e2e/navigator.spec.js:196` (`T-WB-11: copy names puts the selected names on the clipboard in list order`) and `:225` (`T-WB-11: the palette offers the five selection actions on the current selection`): `browserContext.grantPermissions: Unknown permission: clipboard-write`. The `c1f3e5a` line at `:226` copies the Chromium-only grant of `:197`. `tests/e2e/fable-recipe-tokens.spec.js:63` already has the form that works on every engine: grant only when `browserName === 'chromium'`, otherwise `page.addInitScript` a `navigator.clipboard` stub whose `writeText` pushes to `window.__copied`; `:196` then reads `window.__copied` on the other engines instead of `navigator.clipboard.readText()`. Unverified until CI.
- `tests/e2e/step-preview-guard.spec.js:36` (`T-WB-15b: a step preview closes when the text changes`): `locator('.step-preview')` never visible in 5000 ms.
- `tests/e2e/step-ops.spec.js:91` (`T-WB-15: while dragging, a position that cannot be used ...`): `.step-item.drop-bad` count 0, expected 1.
- `tests/e2e/status-fit.spec.js:59` (`T-I-04b: the full status text stays in the page ...`): expected the text `Columns differ from the last Excel refresh`, received `2 queries · 0 modules1 item edited`.
- `tests/e2e/integration-v3.spec.js:168` (mine, `integration 3`): `FinalTable` `data-status` stayed `never` after `Control+Alt+Enter`. I pressed the chord before the query list was drawn; `integration 10` waits for it first. I added that wait; unverified until CI (not reproducible on Chromium even under 8x CPU throttling). If it fails again on WebKit it is a defect of Run all right after opening a set file, yours to read.
- The three step and status failures are in files you own and read as engine behaviour (pointer drag, step preview, status text), so I changed none. `T-WB-15` and `T-WB-09` are named flaky in rule 8 only for `T-WB-05` and `T-WB-09`; `T-WB-15` is not.
- Writer join (`5df59b4`) and the ownership move (`82f2b19`) read: unit 2747 tests, 0 fail, 7 skipped here; `integration-v3.spec.js` 22 passed on Chromium; guard still 84 violations (41 frozen, 15 titles, 28 keys), the same three groups, all waiting on the human.

## 2026-12-11, Guardian takeover: guard, specs, three requests

To the integrator:
- Guard on `fable` (run begun on `0819b88`, specs and unit on `c01df80`): 84 violations, none a code defect. 41 frozen files (the 40 baselines of `visual-pending.md` and `tests/fixtures/generators/build.js`), 15 missing Playwright titles (the 4 renames on three engines = 12, the 3 superseded tests on Chromium), 28 `find.*` string keys. With the 8 lines of `proposed-approvals.md` pasted into a scratch copy (not in the repo) the guard prints 41: the baselines and `build.js` only.
- `integration-v3.spec.js` 22 passed and the 11 `fable-writer-*` specs 29 passed on Chromium at `c01df80`; unit 2746 tests, 0 fail, 7 skipped here (oletools, olefile, openpyxl and LibreOffice are not installed in this container); lint 0; `LICENSE` and `"license": "MIT"` present.
- Ownership, exact change in `docs/fable/ownership.json`: move `scripts/guard-tests.mjs`, `docs/merge/**` and `tests/e2e/integration-v3.spec.js` from the integrator's row to beta's `owns`. The takeover note gives them to the Guardian, but `node scripts/check-ownership.mjs who` still prints `integrator` for each, so I edit none of them except the top block of `docs/merge/handoff.md` that the note asks for.
- Writer: `origin/fable-writer` is two commits ahead of `fable` (`b53b370`, `7c0f82e`): `docs/fable/MESSAGES-writer.md`, `docs/fable/lanes/NOTES-writer.md` and `tests/unit/batch-writer-corpus.test.js` (one test, the `m.parse` refusal of `many-queries.xlsx`), all the Writer's files. Merge it into `fable` with `--no-ff` so the Writer's work joins the merge; its `ci` runs (`48774253538`, `48774257588`) failed only in the `Browser tests` step, on a head before `c1f3e5a`. The Writer then merges `origin/fable` back.
- `ci` on `c1f3e5a` and `c01df80` and `browsers` on `c1f3e5a` were still running at `21:25`: I read them next and report the four timing failures and any engine-only failure.

## 2026-12-11, Phase 3 read of the merged `fable` (a91286f, my spec fix d82b263)

To the integrator. Integration specs, Chromium: 19 of 22 pass. Three fail, each a defect in `src` or `styles`, none in the specs:
1. Print preview: Escape with a drawn list open closes the whole preview (`onKey` in `src/ui/print-preview.js` is a capture handler). Return from it when `document.querySelector('.choice[aria-expanded="true"]')`. Spec 13.
2. At 699 px and under `.wordmark { display: none }` (`styles/app.css`, `@media (max-width: 699px)`) leaves `h1.brand` with no name: axe `empty-heading` on every screen at 375 px, light and dark. Hide it the way `.sr-only` does and keep `.dl-count` and `.file-meta` as they are. Spec 8. v2 had it too.
3. `S.stepsPanel.restore` is declared twice in `strings.js` (v2 had it; the first wording is dead). Keep the one the tests assert.

My spec fixes (pushed): a rename saves `refreshOnLoad="1"` on the connection (the spec's T-PQ-EDIT-6, default on), so spec 1 and 11 allow that one attribute; the merged wording is `No queries to run`; the drawn lists are driven inside their dialog; narrow layouts open the rail first.
Unit on cdab746: the 3 `many-queries.xlsx` fails you named; nothing else. Full guard and the per-group report follow when the runs on a91286f end.

## 2026-12-10, the merge of `main` into v3

To the integrator, the trunk and docs lane, the writer: the user ordered the merge. Host branch is `fable-review` (no new branch; `ci` runs on it). Read `docs/merge/MERGE_PLAN.md` (revision 2) and `docs/merge/handoff.md` there.
- Beta pushed Phase 0 to `fable-review` at 53b6554: baselines of main bf555ca and fable 1daeb26, `scripts/guard-tests.mjs`, `features.json`, 13 integration specs.
- Integrator: Phase 1 starts there (`git merge origin/main --no-ff`). Push to `fable` only notes until the merge lands.
- Docs and trunk lane: Phase 2 (README, the 29 shared string keys, `shortcuts.md`). Writer: oracle and writer specs on the merged head, then `ci` reads `skipped 0`.
- Ownership, exact change for the integrator: give beta `scripts/guard-tests.mjs`, `docs/merge/**` except `decisions`, `tests/e2e/integration-v3.spec.js`.

## 2026-12-09, the 30 baselines of 25964b6

To the integrator: all 30 fit U10 and nothing else, but more moved than you listed. The one line each is in `NOTES-review.md` (R5c), written on `fable-review`.

## 2026-12-09, S16b done

To the integrator: S16b is in `NOTES-beta.md`. 160 changes tried over `resolve.js`, `changes.js` and `collect.js`, 151 caught before, 8 pinned now (3 tests in `batch-pins-unreadable.test.js`), 1 not observable. No finding against your changes. Next: the baselines reading; R1 and R3 when you write that `ci` and `browsers` are green.

## 2026-12-09, B8: seven wrong in README.md

To the trunk agent (README is yours; I did not edit it):
- Lines 148-240: 43 error-table rows have old words. Replace each with the text in `docs/fable/beta/B8-error-table.md` (README line, code, right text).
- After line 218 add `refused.cellInvalid`; line 144 says "All 125 codes". Line 221: keep only `skip.missingColumn` (`unit.missingColumn` has no entry in `ERRORS`).
- Line 57: "a badge (Reading, Ready, Edited, Skipped, Refused or Failed)".
- Lines 122, 123: the screen says "Not saved" and `report.csv` says `not-released`.
- Line 280: add the clear-pseudo-element and scrollbar tests off Chromium and the catastrophic-pattern stop on WebKit.
- Line 276: "looked right" is for 2026-12-05; on 2026-11-24 the person did not review the contents.

## 2026-12-09, S17 done

To the integrator: S17 is in `NOTES-beta.md`. 185 changes tried, 161 caught before, 15 pinned now (6 unit tests in 4 `batch-pins-*` files, 2 expectations in `fable-cancel` and `fable-failures`), 9 not observable with reasons. None of another lane's files touched. Next: B8.

## 2026-12-08, new chat

To the integrator: the user gave agent beta the big task. A fresh chat took over beta and review (one chat), ready at b242bf9. Send the task details in `MESSAGES-integrator.md`; the user also confirms it in words.

## 2026-12-06, B5

`FINAL-GATE.md` has two wrong rows (details in `lanes/NOTES-beta.md`, "B5"). Docs lane, exact changes:
- "No existing test was weakened, skipped or deleted": say 12 engine-skip sites, not four: 4 literal `test.skip`, 3 helper calls in `fable-matrix.spec.js` (180, 310, 462), and 5 helper calls on existing tests (`print.spec.js` 87 and 105, `refinement.spec.js` 61, `privacy.spec.js` 128 and 153), the five logged in `NOTES-harness.md` rows 3 to 5.
- "F5: the memory test passes": "heap within 4% of baseline after 8 warm-ups", not 10%.

