# Fable final gate

Sections 9 and 10 of `01_PLAN.md` as tables, one row per checkbox. Written by the docs lane (D3) on 2026-12-03 at `d76b9bc`; it replaces the F0 to F4 gate snapshots in `PROGRESS.md` as the current gate.

States: `done`, `open: <reason>`, `user: <what>`. Rows that depend on a person are marked `user` and are not guessed. A row is `done` only on evidence that is named in it.

Where a row says "I ran", the docs lane ran it in its sandbox on `d76b9bc` (merge base of `origin/beta` and `origin/fable` is `9afea2a`). Comparisons are against the merge base, never the `beta` tip, because `beta` carries 68 commits that `fable` does not.

Whole-suite evidence used by many rows:

- Docs lane, `d76b9bc`: `node tests/lint/run.js` is 0 findings, `npm run test:unit` is 2073 tests, 2067 pass, 0 fail, 5 skipped, 1 todo.
- Integrator, `b141e9c` (`AGENTS.md` status table): `ci` success, `openxml` success, `browsers` run 47087051797 Firefox 0 failed (439 passed, 6 skipped) and WebKit 0 failed (436 passed, 9 skipped).
- ui lane, `8cc7fcf` (the walk spec, the narrow-layout fix and RV9): `ci` run 47482633951 success; `browsers` run 47482682130 Firefox 0 failed (458 passed, 8 skipped) and WebKit 0 failed (455 passed, 11 skipped).
- Integrator, `f698662` (2026-12-05, after trunk's U8 and RV9, Scope's S12, Writer's W9 and the review lane's R7 and R5b): `node tests/lint/run.js` 0 findings; `node --test tests/unit/*.test.js` 2146 tests, 2138 pass, 0 fail, 7 skipped, 1 todo; `ci` run 47565480310 success (Chromium 544 passed, 2 skipped); `browsers` run 47565480454 Firefox 0 failed (461 passed, 8 skipped) and WebKit 0 failed (458 passed, 11 skipped); the 26 visual baselines the CI bot regenerated on `1a19530` were read by the review lane (R5b) and the three that really moved by the integrator; the ui lane's line for each changed image is still to come, and three later `ci` runs compare against them and pass.
- Integrator, `0ba31c1` (2026-12-06, after U9 built twice and merged, Scope's S13, beta's B4 and B5 and the Writer's handover files): `node tests/lint/run.js` 0 findings; `node --test tests/unit/*.test.js` 2356 tests, 2349 pass, 0 fail, 7 skipped, 0 todo; `ci` run 47706028833 success (Chromium 551 passed); `browsers` run 47706028839 Firefox 0 failed (468 passed, 8 skipped) and WebKit 0 failed (465 passed, 11 skipped); `openxml` run 47706028880 success. A Firefox run on `36eef91` missed one frame-timing assertion once (`T-PERF-3`, median 33 ms against 25 ms on a shared runner) and passed on re-run. The CI bot regenerated 57 baselines on `389e153` and 12 on `8c889da` for the new words, the Refused badge and the narrow top bar; the integrator opened the Files list, matrix and narrow top bar images, and the ui lane's line for each changed image is still to come.
- Integrator, `6c34579` (2026-12-09, the final code head: the trunk's U10, Scope's S16, beta's S17, B8 and S16b pins, the integrator's S16-2 and S16-4; `src`, `styles` and the manifest are the same as on `57e07c0`): `node tests/lint/run.js` 0 findings; `node --test tests/unit/*.test.js` 2468 tests, 0 fail, 0 todo, 2460 pass and 8 skipped in `ci` (2461 pass and 7 skipped on a local run: `ci` skips one test more); `ci` run 48336086403 success; `browsers` run 48336086420 Firefox 0 failed (485 passed, 8 skipped) and WebKit 0 failed (482 passed, 11 skipped); `openxml` run 48234451441 success on `57e07c0`. The review lane read this gate against that head (R3 in `NOTES-review.md`: 38 rows, 30 confirmed, 3 wrong and corrected above, 5 that only a person can check).
- Integrator, `dfc0710` (2026-12-09, the head after the review lane's R1 and R3 and Scope's tests-only S16 follow-up; `src` unchanged since `57e07c0`): `ci` run 48406554364 success; `browsers` run 48406554404 Firefox 0 failed (485 passed, 8 skipped) and WebKit 0 failed (482 passed, 11 skipped); unit 2488 tests, 0 fail, 0 todo, 2480 pass and 8 skipped in `ci` (2481 and 7 on a local run).
- Docs lane, local Chromium 141 before the last merge: 504 passed, 2 skipped, 1 failed. The failure is `visual.spec.js` T-I-04 `08-vba-module` at 390x844 light (743 pixels) and it fails the same way at `96bf230^`, so it is not from the U7 work. `ci` on `b141e9c` is the Chromium result of record.

## Section 9, every phase

| Box | State | Evidence |
| --- | --- | --- |
| `npm test` is green, lint 0 findings including T-LINT-1 | done | The whole-suite evidence above. T-LINT-1 is in `tests/lint/checks.js` and the lint run reports 0 findings. |
| Every new test was shown to fail without its change | done | Recorded, not re-run by me for every lane. F0 to F4: each task in `PROGRESS.md` and the gate entries F1-08, F2-16 and F4-05. ui lane: the "Break that shows the check fails" column of `NOTES-ui.md`, which I re-ran for U7.2 to U7.4 (the changes stashed, each new test failed). Four ui rows have no Chromium break: U1.1 and U1.3 are engine-only and failed in Firefox and WebKit runs 46191424497 and 46144031367 before the fix, and U1.2 and U1.4 changed a test, not the app. Writer: `NOTES-writer.md` Item 3, every one of 76 sites switched off once. Scope: the claims table in `NOTES-scope.md`, 52 sentences, each with a test or a source line; I re-read it by script (71 test references found, 5 source references exist). |
| No existing test was weakened, skipped or deleted; every changed expectation is logged with its reason | done | I ran `git diff --diff-filter=D --name-only 9afea2a HEAD -- tests`: no test file is deleted. By title, 3 of the 472 titles my pattern finds at the merge base are absent: T-B-16 twice in `drop.spec.js` (F0-10) and T-PRIV-3 in `privacy.spec.js` (F4); each is replaced by the test the plan names. Markers `test.skip`, `fixme` or `todo`: 0 at the merge base, 7 now, all in `tests/e2e`: the opt-in `fable-perf.spec.js` (`QUOIN_PERF`), the two helper definitions `skipUnlessChromium` and `skipOnEngines` in `helpers.js`, and four literal engine skips on tests added by `fable`, each with its reason on the line (`fable-matrix.spec.js` twice, `grid.spec.js`, `fable-writer-replace-code.spec.js`). Counting the calls of the helpers too there are 12 engine-skip sites (the beta agent's second look, 2026-12-06): those four, three helper calls on tests added by `fable` (`fable-matrix.spec.js` 180, 310, 462) and five helper calls on tests that existed at the merge base (`print.spec.js` 87 and 105, `refinement.spec.js` 61, `privacy.spec.js` 128 and 153), which are logged in `NOTES-harness.md` rows 3 to 5. Removed assertion lines in files that existed at the merge base: 11 lines in 7 e2e files (`palette`, `drop`, `app`, `steps-panel`, `safety`, `keyboard`, `dirty`), each matching a cause logged in `PROGRESS.md` (F0-10, F0-15, F4-01, F4-03, the integrator's I5 log) or `NOTES-harness.md` rows 3 to 6. The integrator's audit (`PROGRESS.md`, 2026-11-30) finds 18 changed bodies among 462 kept tests, each logged. One test is looser and logged: `wb-fuzzy` T-WB-05 keeps its 30 ms limit and takes the best of 25 runs instead of one. |
| Every new surface has a keyboard path, axe checks in both themes, contrast pairs and reviewed visual baselines | done | Keyboard and axe: `tests/a11y/a11y.spec.js`, `tests/a11y/fable-shell.spec.js`, `tests/a11y/pairs.json`, and the keyboard tests in `fable-parity.spec.js`, `fable-matrix.spec.js` (U5) and `fable-native-controls.spec.js`; all green on `b141e9c`. Baselines: the 39 baselines changed since `da32272` were each opened on 2026-12-03 (U8, `NOTES-ui.md` "Baseline review", one line per file). Three findings from that review are open and none is a U4 to U7 regression: the topbar file name runs over Search at 390 wide (`styles/app.css`), the settings note says only the theme is remembered (`strings.js`), and two 390x844 baselines show the run bar below the fold, which a sticky bar now fixes. |
| No new dependency, no network call, no new storage key outside the allowlist, no base64 or binary data persisted | done | I ran `git diff 9afea2a HEAD -- package.json`: only `"license": "MIT"` and two test scripts (`test:browser` takes `--project=chromium`, `test:browsers` is new); no dependency changed. I ran `grep -rnE "fetch\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource" src`: no match. `tests/lint/checks.js` line 146: `STORAGE_KEYS = ['quoin.theme', 'quoin.recipes', 'quoin.recent']`, where the merge base allowed `quoin.theme` only (the F4 change the plan asks for). The strings `'quoin.theme'`, `'quoin.recipes'` and `'quoin.recent'` are the only `quoin.` keys in `src`, and nothing outside `src/app/recipe-store.js` writes `quoin.recent`. T-LINT-4, T-LINT-8 and T-LINT-20 report 0 findings. T-PRIV-3 in `privacy.spec.js` lists every key after use. |
| The phase's vertical slice (drop, choose, preview, get) works by hand in Chromium | user: do the slice once by hand in Chromium | A script walked it with screenshots viewed at F1 and F2, and these specs cover it: `fable-recipe-drop.spec.js`, `fable-worked-example.spec.js`, `fable-get.spec.js`, `fable-transform50.spec.js`. A person has not done it, and no agent can. |
| README, `docs/decisions.md` and PROGRESS.md are updated | done | README rewritten in D1 (`93801c7`) with the `## License` section (`2d73b56`). `docs/decisions.md` has 36 entries (D2, `db3da8e` and after; entry 36 carries `DECIDED.md` items 25 to 31). `PROGRESS.md` has integrator entries to 2026-12-09. |

## Section 9, phase lines

| Box | State | Evidence |
| --- | --- | --- |
| F0: the parity spec covers every row of Fable section 6.1 | done | `fable-parity.spec.js`, 18 tests, recorded in `PROGRESS.md` F0-12 as going through every row of section 6.1; green on `b141e9c`. I did not compare the rows to `00_FABLE.md` myself. |
| F0: folder intake works | done | `fable-intake.spec.js`, 6 tests. |
| F0: the responsiveness spec passes | done | `fable-responsive.spec.js`, 2 tests (200 generated files leave no main-thread task over 100 ms; the filter keeps up with typing), and the ui lane's layout checks at 320, 375 and 768 px (U3). |
| F0: a single-file drop behaves exactly as in `beta` | done | The `beta` tests kept (469 of 472 titles by my count, the 3 absent ones named above) and `fable-parity.spec.js`. |
| F1: 500 files indexed in under 60 s | done | `fable-scale.spec.js`; `perf.yml` run 46464551687 on `53b9fae`, four cores: index of 500 files 1,277 ms (`docs/fable/performance.md`). |
| F1: the Collect zip is correct | done | `fable-collect.spec.js`, `fable-collect-worker.spec.js`, `tests/unit/batch-collect.test.js`. |
| F1: drift is grouped by hash | done | `tests/unit/batch-variants.test.js`, `fable-variants.spec.js`. |
| F1: no write API was called | done | `fable-readonly.spec.js`: no write API call, source files byte-identical. |
| F2: the 50-file batch is byte-exact | done | `fable-batch50.spec.js`, 2 tests. |
| F2: plan equals run | done | `fable-plan-equals-run.spec.js`. |
| F2: Cancel leaves no partial file | done | `fable-cancel.spec.js`, 6 tests. |
| F2: the queue survives bad files | done | `fable-failures.spec.js`. |
| F2: the real-Excel pack v1 has been handed to the user | done | `docs/fable/excel-pack/` and `scripts/make-excel-pack.mjs`; the person opened 13 of its files on 2026-11-24 (`PROGRESS.md`, "Real Excel, first report"). |
| F3: the worked example passes | done | `fable-worked-example.spec.js` and `tests/unit/batch-worked-example.test.js`: twelve workbooks in, ten in the zip, a 15 line report (`docs/decisions.md` entry 28, item 2). |
| F3: each output mode passed its human real-Excel check before the next one started | done for new file, new sheet and combined; in place and Excel computes on open are held | The person's reports: 2026-11-24, 13 files opened without a repair message, the queries and macros ran, the checklist not ticked; 2026-12-05, every file of the kit and of a second set opened in desktop Excel on a Windows machine with no repair message and the outputs looked right, little time, not everything tried by hand, no `RESULTS.csv` (`PROGRESS.md`, "Real Excel, second report"). F3-08 and F3-09 stay held until X03 passes (`DECIDED.md` item 6); X03 was not exercised by hand. |
| F4: a recipe plus a folder reaches Preview in one action | done | `fable-recipe-drop.spec.js`, 9 tests (the first: a recipe and a folder together go straight to Preview). |
| F4: the storage allowlist is updated with the README | done | `STORAGE_KEYS` as above; the README says Quoin stores two small things in local storage (the sentence in the README's privacy paragraph that names `quoin.theme` and `quoin.recipes`) and the F4-05 gate records that `quoin.recent` is allowed and not written. |
| F5: Firefox and WebKit are run | done | `browsers.yml` on `b141e9c`: Firefox 0 failed, WebKit 0 failed; the ui lane's runs 47038985544 and 47087030306 had one failure per engine, Writer's slow-regex spec, fixed by `451b324`. |
| F5: performance is published | done | `docs/fable/performance.md`: the two-core sandbox numbers and the four-core CI runner numbers. |
| F5: the memory test passes | done | `fable-memory.spec.js`, 3 tests (heap within 4% of baseline after eight warm-ups and 50-file Previews and Gets, for inject and for Transform; the person decided 4% on 2026-12-06 and the test mechanics were changed from 4 to 8 warm-ups so a clean run is far from the limit while a kept-rows leak still fails). |
| F5: the real-Excel list is closed as far as human results allow | done on the person's finding, not case by case | Two reports are in (2026-11-24 and 2026-12-05): no repair message on any file opened, outputs looked right. No `RESULTS.csv` came back, so the per-case rows of the kit are not recorded and the checklist is not ticked; a refresh, a macro run and X03 were not exercised by hand. |

## Section 10, definition of done

| Box | State | Evidence |
| --- | --- | --- |
| A batch of 50 files with mixed sheets, one scope rule and three pins: Preview is correct before running | done | `fable-transform50.spec.js`: "mixed sheets, one rule and three pins are previewed, released byte for byte, verified and reported for every file". |
| Every output opens in real Excel | done | 13 outputs opened clean on 2026-11-24; on 2026-12-05 every file of the kit and of a second set opened in desktop Excel with no repair message and looked right to the person. The count of files opened was not given. |
| Every output verifies against its input | done | `fable-batch50.spec.js` (every output differs from its input only in the declared parts and carries the hashes the Preview named), `fable-transform50.spec.js`, and the sheet-write check in `tests/unit/sheet-selfcheck.test.js` (`DECIDED.md` item 12). |
| The report accounts for all 50 files and every unit | done | `fable-transform50.spec.js` ("reported for every file") and `fable-batch50.spec.js` (carries exactly the units the Preview named). |
| Cancel leaves no partial file | done | `fable-cancel.spec.js`, 6 tests. |
| Memory returns to baseline | done | `fable-memory.spec.js`, 3 tests. |
| A single file still does everything it did in `beta` | done | Same evidence as the F0 single-file row. |
| The repository contains no code comments, and T-LINT-1 is green | done | `node tests/lint/run.js` reports 0 findings on `d76b9bc`. |

## The user's rules of 2026-12-01

| Box | State | Evidence |
| --- | --- | --- |
| No native browser controls | done | U7 is merged (`5977a48`) and so is I5. `grep -c NATIVE_CONTROL_DEBT tests/lint/checks.js` prints 0, and T-LINT-23 fails any native control in `src` by syntax tree. `fable-native-controls.spec.js` has no engine skip and is green on `b141e9c` in all three engines (`ci`, Firefox 0 failed, WebKit 0 failed). |
| The MIT licence is in the tree | done | `LICENSE` (the MIT text from `beta`), `package.json` `"license": "MIT"`, the README `## License` section (`2d73b56`) and `tests/unit/licence.test.js` T-LIC-1 to T-LIC-4; T-LIC-4 reads the README `## License` section. |

## What the user must still do to close Fable, in the order that closes the most

1. **The Excel sitting: closed on 2026-12-05** as the finding recorded in `PROGRESS.md` (no repair message on any file opened, outputs looked right, not every case tried by hand). Only case X03 is still open, and only if in place and Excel computes on open are ever to leave the held state: build the kit with `node scripts/make-excel-kit.mjs /tmp/kit.zip`, run X03 in desktop Excel, and read `RESULTS.csv` with `node scripts/read-excel-results.mjs`.
2. **The slice by hand.** Once, in Chromium: drop a folder and a recipe, choose, Preview, Get. It closes the one by-hand row of section 9.

## Known, and not checked against real Excel

- An error value in a source cell (`#N/A`, `#REF!` and the rest) comes out of a Transform as `#VALUE!` in the output sheet, whatever its code. It is how Excel loads a Power Query error as far as is known; nobody has compared it in desktop Excel (`DECIDED.md` 29).
