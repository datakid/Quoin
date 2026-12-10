# Roadmap: what is left, who does it, in what order

Written 2026-11-27 by the integrator. One owner per milestone. A milestone is blocked only by what its row says; everything else runs now. When a lane finishes its milestones it writes `HAND BACK <hash>` in its notes and the integrator gives it the next package from the end of this file or says there is none and why.

## Left to do, from the plan

| Plan item | State | Milestones that close it |
|---|---|---|
| F5-01 Firefox and WebKit | done: Firefox 0 failed (468 passed) and WebKit 0 failed (465 passed) on `0ba31c1` | U1 |
| F3 gate (F3-11) | done for new file, new sheet and combined; in place and Excel computes on open stay held (`DECIDED.md` item 6) | S1, the user's findings |
| F5-04 real Excel closure | closed on the person's finding of 2026-12-05 (no repair message on any file, outputs looked right, not every case tried by hand); case X03 stays open for in place; case 24 (the `connect` element, added 2026-12-10, `DECIDED.md` 32) has not been reported | W1, the user |
| F5-05 README and decisions | partly done | S5, W5, D1, D2 |
| F5-06 final gate | `FINAL-GATE.md` exists (D3), 37 of 38 rows done (the one left is the by-hand slice, the person's), the review agent's R3 found no `done` row wrong; open: the review agent's R1 on the head, the by-hand slice (the person), then my verdict in `PROGRESS.md` | D3, I4 |
| The user's rules of 2026-12-01: no native browser controls, the MIT licence (`DECIDED.md` items 20 and 21) | done in the code: lint T-LINT-23 is 0 findings, `LICENSE` is there, the tooltip and drop-down are drawn by our CSS (I5), the ui lane's screens are done (U7); open: the five widget defects of S9 (agent beta's A1) | U7, I5, A1 |
| Not in the plan, found on the way | sheet names cut by code points, undeclared parts in sheet writes, hostile-input behaviour of the readers, writer behaviour over random sequences | S1, S3, W2, W3 |

## Lanes and milestones

| Owner | Milestone | Deliverable | Needs |
|---|---|---|---|
| scope | S1 | sheet-write trust gate: declared insertions, `<numFmts>` fix, UTF-16 sheet names, nine probes as tests | nothing |
| scope | S2 | Transform outputs over the whole fixture corpus, three modes | nothing |
| scope | S3 | resolve properties, 500 seeded recipes | nothing |
| scope | S4 | 300 workbooks, 1,200 units, stop in the middle | nothing |
| scope | S5 | decisions text, strings table, requests to other owners: done (`6f84630`) | done |
| scope | S6 | a deadline between the units of a Transform file, the `.xlsx` rule, the name-taken flag on the report row (`DECIDED.md` items 14 to 16): done (`d9f1e73`, merged `228ca30`) | done |
| scope | S7 | every behavioural sentence of the decisions text mapped to a test or a `src` line: done (52 sentences, 85 references, all found; merged `c6cd446`) | done |
| scope | S8 | the Transform path against plan sections 9 and 10 row by row, each row a test or a CI run or `none`, every `none` closed or sent to its owner: done (squash `376db4e`) | done |
| scope | S9 | independent check of R1 to R4 with six requests (S9-1 to S9-5 went to agent beta as A1, S9-6 is `DECIDED.md` item 23): done (squash `f675099`) | done |
| scope | S10 | `save.js` `selfCheck` line endings (Writer's request 3), the same class of comparison elsewhere, a table of the reason text of each `vba.*` refusal: done (squash `bd08ab2`, merged in `0fd395c`; the words are in `row-words.js`) | done |
| scope | S11 | every reason code outside the writer's, from throw to words, a test for each, dead codes named: done (squash `c06c602`; the `[object Object]` reason fixed; requests S11-1 to S11-7 built in `225ccdd`, `DECIDED.md` item 25) | done |
| scope | S15 | a file whose queries or macros cannot be read is planned as refused for that half, using `ix.pq` and `ix.vba.error`; every case against every recipe kind: done: Scope's build is on `fable` (squash `130ea69`); the integrator built the same change at the same time at the person's word and kept only its matrix test (`DECIDED.md` item 30) | done |
| scope | S16 | first half done (integrator, `4ff9f7d`: the matrix test, the one edge decided); the generated-workbook half moved to agent beta as S16b on 2026-12-08 (Scope is out of context) | nothing |
| scope | S12 | every fixture through six kinds of recipe in three output modes, each non-`changed` result judged; the check after a write now watches the style lists: done (squash `0518ced`; the test file is `batch-transform-sweep.test.js`) | done |
| scope | S13 | 200 seeded generated workbooks: one verdict per unit, determinism, plan equals run, no throw, no placeholder in any words; 2,000 once | nothing |
| writer | W1 | Excel sitting kit: one zip, one checklist, `RESULTS.csv`, a reader that drafts the observations text | nothing |
| writer | W2 | writer sequences, randomized, 300 cases | nothing |
| writer | W3 | hostile inputs for the compound-file and query readers | nothing |
| writer | W4 | review of Scope's S1 against the nine probes | S1 on `fable` |
| writer | W5 | table of checks and tests, requests to other owners | W1 to W4 |
| writer | W6 | browser specs for query remove and rename, module replace, replace in code with a pathological regex, align (plan F2-04 to F2-09): done (merged `715ae3c`; the two held specs went live with the pool stop of `DECIDED.md` item 22; Firefox 15 passed, WebKit 14 passed and 1 skipped, `m.depth` in `59927da`) | done |
| writer | W7 | the password-protected macro project and signature removal corner cases, each a test: done (`3201734`, `5a02f85`, merged `86a1742`; `DECIDED.md` 24) | done |
| writer | W8 | the query and module path against the F2 gate and plan section 10, row by row, and a table of every reason code with its words, in `lanes/writer.md` | S10 for the line-ending `todo`: done (merged `39f55d6`) |
| writer | W9 | report rows name their query or module (`DECIDED.md` 27); the damaged-after-index spec in the real pool; the `todo` of codes 2b removed: done (merged after `2ae5476`; the cancelled rows and the F2-02 unit built by the integrator; the `ci.yml` oracle step it asked for was added on 2026-12-10, `DECIDED.md` 32) | done |
| writer | W10 | the `EXPECTED` rows of `batch-writer-done.test.js` that Scope's S15 changes: done with S15 (`78217b3`, `done 10` is active, no `todo`) | done |
| writer | W11 | the unreadable half in the real screens: `fable-writer-unreadable.spec.js`, shown to fail without S15: done by the integrator on 2026-12-08 at the person's word (`86c574a`); the Writer reads it and runs it on three browsers | done |
| trunk agent | harness lane | done: CI summary, flake audit, skip helper, test-side fixes (merged `00c322c`) | done |
| trunk agent | U1 | Firefox and WebKit to zero failures in a whole-suite `browsers.yml` run: done (run 46229930342, merged `1547515`) | done |
| trunk agent | U2 | the Preview stall at 2,000 files profiled, fixed, before and after in `performance.md`: done (484 ms to 74 ms, merged `1547515`) | done |
| trunk agent | U3 | phone and tablet audit at 320, 375 and 768 px with assertions: done (`da32272`; Firefox 0 failed and WebKit 0 failed on its head; row in `NOTES-ui.md`) | done |
| trunk agent | U4 | forced colours and dark, with a spec case: done (`da32272`; Firefox 0 failed and WebKit 0 failed on its head; row in `NOTES-ui.md`) | done |
| trunk agent | U5 | grid keyboard completeness with tests: done (`da32272`; Firefox 0 failed and WebKit 0 failed on its head; row in `NOTES-ui.md`) | done |
| trunk agent | U6 | hide `unchanged` rows by default with a count and a toggle (user decision D2): done (merged `f57f1fb`; `fable` `807f1d1`: Firefox 0 failed, WebKit 0 failed, `ci` only the two matrix scenes that CI regenerated in `b478983`) | done |
| trunk agent | U6.1 | remove `aria-pressed` from the show and hide unchanged button (`DECIDED.md` item 19), a note row, before D1: done (`f42654c`, merged `ec23e4e`) | done |
| trunk agent | U7 | no native browser controls in `grid.js` and `set/shell.js` (`DECIDED.md` item 20): done and merged: the progress bar (U7.1, `a7f7da2`), the search clear button (U7.2, `99de668`), `data-tip` for the grid titles with an accessible description (U7.3, `f973e6f`), the scroll bar guard (U7.4, `1521f5a`), the four-core numbers in `performance.md` (`413fa56`); `NATIVE_CONTROL_DEBT` is deleted | done |
| trunk agent | D1 | README checked claim by claim against code and tests: done (`93801c7`, the `## License` section `2d73b56`, merged `fd20433`; the README line is `tests/unit/licence.test.js` T-LIC-4) | done |
| trunk agent | D2 | `docs/decisions.md`: every deviation, decision and Blocked item: covers items 1 to 24 (merged `fd20433`, `925175b`) and, by the integrator on 2026-12-09, items 25 to 31 (entry 36); nothing left | S5, W5 for their text; starts without them |
| trunk agent | D3 | `FINAL-GATE.md`: sections 9 and 10 row by row with evidence | nothing |
| trunk agent | D3 | `FINAL-GATE.md`: done (`c474e11`, merged `0fd395c`); the review agent's R3 found no `done` row wrong |  done |
| trunk agent | D4 | prepared replacement text for the Excel sitting outcomes: done (`50e64f4`, in `NOTES-docs.md`) | done |
| trunk agent | U8 | the whole slice walked at the final head with every screenshot opened, every changed visual baseline opened, one line each: done (merged `60bdfbb`; RV9 fixed with a check; the images regenerate on `561d956`, then trunk opens the changed ones) | done |
| integrator | U9 | the screen words of R6 (tab title, matrix headers, Reading, option labels, the Files list word of `DECIDED.md` 26), the top bar file name at 390 wide, the Settings note and the home hint, specs in the same push: built (the person gave it to the integrator on 2026-12-06); the changed baseline images are regenerated and opened next | done once the images are read |
| integrator | U10 | the layout and colour findings of U8 (disabled primary button in dark, verdict column off screen at 375, grid column widths when unchanged rows show, faint dark run-bar track, dark tooltip edge): done by the integrator on 2026-12-08 because the trunk chat is full (`e98124e`, `20872a9`; eight specs in `tests/e2e/fable-u10.spec.js`; baselines regenerated `25964b6`, merged `a2bd433`); the 30 changed images are opened by the combined beta and review chat | the lines for the regenerated images |
| review agent | R5 | every visual baseline changed since `1c83b2b` opened by the second pair of eyes, one line each: done (39 images, one cosmetic defect RV9) | done |
| review agent | R6 | every sentence in `ERRORS` and `S` read as someone who has never seen Quoin, and the damaged-file change of `DECIDED.md` item 25 seen in the browser: done (37 requests; error sentences built `e3928ca`; screen words are U9) | done |
| review agent | R7 | the sentences changed by `e3928ca` read again as a newcomer, the 13 macro and query codes of W8 row 10 in words in the real screens: done (merged `ecaea3b`; the 8 sentence requests built `15587e6`); R1 on the head is next | R6 done |
| integrator | I1 | strings for Scope's codes, the closing run message, strings for D2: done (`9c964a3` and after); the D2 grid work moved to the trunk agent as U6 | done |
| integrator | I3 | CI loop: push, read the `browsers` run, send each failure to its owner | lanes pushing |
| integrator | I2 | merge each push, regenerate the manifest, strings for new codes from the notes | lanes pushing |
| integrator | I5 | no native browser controls, the integrator's part (`DECIDED.md` item 20): done and green on `eaea218` (ci, openxml, Firefox 0 failed, WebKit 0 failed): the `data-tip` tooltip (`src/ui/tip.js`, `styles/app.css`), the `choice` drop-down that replaced the four `<select>` (`src/ui/choice.js`, WAI-ARIA select-only combobox), `title` to `data-tip` in `main.js`, `workspace.js` and `steps-panel.js`, drawn checkbox, radio, number, summary arrow and scroll bars, `tests/e2e/fable-native-controls.spec.js` (T-NC-1 to T-NC-11). Left: the print preview radio and the search clear button are U7's or covered by the CSS only, `NATIVE_CONTROL_DEBT` is deleted when U7 lands | U7 (two files, 4 sites) |
| integrator | I6 | the MIT licence (`DECIDED.md` item 21): `LICENSE` and `package.json` done (`61786ff`), `tests/unit/licence.test.js` done; the README line is trunk's D1 | done except D1 |
| integrator | I4 | check `FINAL-GATE.md` rows against the repo; the check is read by someone who did not write the code: now R3 (review agent) and B5 (agent beta), then my verdict in `PROGRESS.md` (written 2026-12-09: every box `done` except the two that only a person can close) | D3 and everything above |
| integrator | I7 | the handover signal: `scripts/handover-check.mjs`, T-HO-1 to T-HO-14, the State block in `AGENTS.md`, every agent ends its reply with the first line: done (`6ea1ec8`, `3f6d6ea`) | done |
| review agent | R1 | read CI of every branch, say what is red and whose file it is; findings RV1 to RV8 in `lanes/NOTES-review.md` | lanes pushing; run again on the final head `6c34579` by the combined beta and review chat on 2026-12-09: nothing red on any branch |
| review agent | R3 | the final check of `FINAL-GATE.md` against the repo, row by row | D3; run again on `6c34579` by the combined beta and review chat on 2026-12-09: 38 rows, 30 confirmed, 3 wrong and corrected, 5 for a person |
| agent beta | B1 | pick up: read `lanes/beta.md`, the `beta` line and the `fable` notes, write the State | nothing |
| agent beta | A1 | the widget defects S9-1 to S9-5 and the press-outside case (`DECIDED.md` item 23) in `src/ui/tip.js` and `src/ui/choice.js`, with specs | B1 |
| agent beta | B2 | the delta ledger `docs/fable/beta/DELTA.md`: what `beta` has that `fable` lacks and the reverse | B1 |
| agent beta | B3 | a merge rehearsal of `fable` against `main` | deferred by the user on 2026-12-05 (`DECIDED.md` item 28); nobody starts it |
| agent beta | B4 | `main`'s styled select lists and tooltip read behaviour by behaviour against `fable`'s `choice` and `tip` widgets, in `DELTA.md` "Select lists"; what `fable`'s version lacks is built into `src/ui/choice.js` or `src/ui/tip.js` with a test that fails without it; nothing on `beta` or `main` changes: done, no gap that `DECIDED.md` 23 or the plan asks for, so nothing was built | done |
| agent beta | B5 | a second look at `FINAL-GATE.md` once D3 exists: done (two wrong rows found and fixed on 2026-12-06: 12 engine-skip sites, and the heap limit is 4% after eight warm-ups) | done |
| agent beta | B6 | the merge plan `MERGE-PLAN.md` | deferred by the user on 2026-12-05 (`DECIDED.md` item 28) |
| agent beta | S14 | moved from Scope on 2026-12-05: the changes the tests do not notice in five files, each pinned by a new test in `tests/unit/batch-pins-*.test.js` or explained: done, 287 changes tried, 262 caught by the existing tests, 16 more by 17 new tests, 9 not observable and explained (`a3cb9e1`) | done |
| agent beta | B7 | sizing a port of the workbench | withdrawn by the user on 2026-12-05 (`DECIDED.md` item 28): finish the Fable plan first, a port would need a full plan |
| agent beta | S17 | the S14 pass over the one-word rule (`refusal.js`, `outputs.js`, `set-session.js`, `shell.js`) and S15's unreadable-half code, each missed change pinned or explained; done on 2026-12-09 (185 changes tried, 161 caught, 15 pinned, 9 not observable) | S14 |
| agent beta | B8 | `README.md` read against the repo, `confirmed` / `wrong` / `cannot check` per claim, the wrong ones to the trunk agent; paths, commands, the limits table and the library count are already checked by the integrator (all confirmed); done on 2026-12-09 (seven wrong; the README rows applied by the integrator `25d187e`) | S17 |
| agent beta | S16b | mutation pass over the unreadable-half code after S16-2, S16-4 and the unit names (`resolve.js`, `changes.js`, `collect.js`) against Scope's two files, the matrix test, the done test and the Writer's two e2e specs; pins in `tests/unit/batch-pins-unreadable.test.js` (changed on 2026-12-09: Scope had already done the generated half) | S17 |

## Decided, and what still needs a person

All four questions that were listed here as waiting on the user are decided in `DECIDED.md` from the plan and the user's earlier answers: the 15-line report is right, the three F3-10 differences are closed, there is no recipe editor in Fable, and F3-08 and F3-09 stay held until the in-place Excel case passes.

Needs a person and blocks no agent: case X03 of the kit from W1, only if in place is ever to be released. The rest of the Excel sitting is closed on the finding of 2026-12-05 (`PROGRESS.md`); its rows in `FINAL-GATE.md` are done.

## Next packages, ready when a lane finishes

- scope: after S8, ask the integrator for the next package; keep the Scope lane's tests mutation-checked as the code changes.
- writer: password-protected macro project fixture and its refusal path; signature removal corner cases.
- trunk agent: the visual baselines for each new surface in Firefox and WebKit, once the whole-suite browsers run is green (CI regenerates them; the agent reviews the images).
