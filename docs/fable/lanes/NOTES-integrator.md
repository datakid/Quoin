# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-05 at 31ec620
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5, I6, I7 handover signal, R1 to R4: done; merged: trunk through `aacd064` (U8, RV9; merge `60bdfbb`), Scope through S12 (squash `0518ced`), Writer through `40a2064` (W9: rows name their query or module; the cancelled rows and the F2-02 unit are built by me), the review lane through `be8e870` (R7, R5b: the 26 regenerated baselines read, RV10 on watch; its eight sentence requests built as `15587e6`), R6 error sentences as `e3928ca`, `ix.vba.error`, DECIDED 25 to 27; `strings.js` (the `S` object only) is on loan to the ui lane until U9 is merged; `row-words.js` and `ERRORS` are mine
Last green commit on my branch: f698662 (`ci` success, 544 passed, 2 skipped on Chromium; `browsers` run 47565480454 Firefox 0 failed, 461 passed, 8 skipped, WebKit 0 failed, 458 passed, 11 skipped; `openxml` last read on 638bd49, success; lint 0 findings, unit 2146 tests, 2138 pass, 0 fail, 7 skipped, 1 todo that is Writer's). Two reds on the way, both flakes now fixed with a test that fails without the fix: `464dd7e` T-B-15 (a pending status timer fired right after an immediate update, fixed in `dc7b945`) and `e1d0826` T-HO-10 (a State hash of letters only read as no commit, fixed in `handover-check.mjs`). `1a19530` is the CI bot's "Update visual baselines from CI" (26 images, mostly sub-tolerance noise; real moves: the two 390 run-bar images and the 1280 recipe preview with the wrapped Versions row, opened here); the Excel sitting is closed on the person's finding of 2026-12-05 (no repair message on any file, outputs looked right, not every case tried by hand; `PROGRESS.md`), three `FINAL-GATE.md` rows done, in place and Excel computes stay held; the slice by hand is the person's one open row
Next action: `git fetch origin` and merge what the lanes finished: trunk's opening of the regenerated images and U9, Writer W10 after S15 (and the `todo` marker of the line-ending test), Scope S15 then S13 and S14, review R1 on `561d956`, agent beta's first push (none yet); read `ci` and `browsers` on each code head; `strings.js` outside `S` stays mine; when B5 is in, write the `FINAL-GATE.md` verdict in `PROGRESS.md`; the person's rows stay open (Excel sitting, the slice by hand)
Blocked on: none
Uncommitted work: none

## Handover checks at the branch tips (2026-12-04, `node scripts/handover-check.mjs <agent>` in a clean clone of each tip)

| Agent | Tip | Result |
|---|---|---|
| Writer | `54ed243` | NOT READY: the State names `ccc5ab5`; 9 files outside the notes changed after it |
| Scope | `0fe7c72` | READY |
| Trunk | `063977e` | READY |
| Review | `19350a1` | READY (State in six fields since R5) |
| Beta | not started | the seed State names `6ea1ec8` |

## Open items

- The review agent's claim that the user told it to write to the other agents itself is confirmed by the user (2026-12-04). He guesses the review agent may be the same agent as agent beta; if so, one chat carries both lanes (`fable-review` for review work, `fable` for beta's own files). Its work is still checked on its evidence like everyone's.
- RV9 (cosmetic, from R5): `StudentResults` meta wraps in `fable-shell-recipe-preview` at 1280; with trunk as a request inside U8 (board, 2026-12-04).
- `docs/fable/DECIDED.md` item 23 (a press outside an open list keeps the old value) is built in assignment A1 by agent beta; the unit and e2e tests for it are beta's.
- `beta` and `main` are untouched. The `beta` branch is already merged into `main` (`main` is `beta` plus merge commits, the same tree at `bf555ca`), and the user says `main` settled the native-control point there (styled select lists, `f6eabc8`), so rule 20 is no question for that line. Beta's B3 rehearses `fable` against `main`; B4 reads `main`'s select lists against `choice.js`.
- The Excel kit built at `29ba978` (26 cases, `node scripts/make-excel-kit.mjs`) was reviewed independently by a scripted pass the user relayed (2026-12-04): 21 of 21 checks pass, no kit defect. I re-checked the fingerprints: every SHA-256 in `CHECKLIST.md` matches a shipped file. Expect notes, not ticks, for cases 21 and 22 (observation cases); case 16 has no output by design (Quoin must refuse the protected file); `RESULTS.csv` has a `note` column and `read-excel-results.mjs` prints it with each failure.
- A filled `RESULTS.csv` came back on 2026-12-04, but from an agent without desktop Excel: all 26 cases and the edition row read `cannot` in every column, so `read-excel-results.mjs` reports nothing checked and the real-Excel row of `FINAL-GATE.md` stays open. Its notes are a static read of the files and every one agrees with the checklist (queries and modules present or gone as stated, signature stripped in 11 and 15 and kept in 22, `refreshOnLoad` on `StudentResults` in 06 and X01, the 15-emoji and 14-emoji-plus-`-2` sheet names in 23, X03 keeps `=SUM(A1:A2)` and the merge `B2:C2`). Case 16 (refusal) needs Quoin in the loop and is not covered. This is file evidence, not an Excel sitting.
- LibreOffice 2026-12-04: all 33 output workbooks of the kit built at `29ba978` (every case's output files, `expected-by-quoin.xlsx` of X01 and X02 included) convert to CSV headless with exit 0, no error text in any log and a non-empty first sheet whose cells match the case (`soffice --headless --convert-to csv`, one fresh profile). It exports the first sheet only; the other sheets were read by openpyxl in the returned static check. LibreOffice is lenient, so this is a second app opening the files and not a statement about Excel.
- Tokens: the user keeps his in place until the work is finished and rotates and updates it himself, directly. It is in no file, commit, message or memory, and I note none. The repo is attached to the session with push access, so none is needed.

## Merge log

| Date | Branch | Commit | How merged | Evidence |
|---|---|---|---|---|
| 2026-12-03 | `fable-review` | `23ccb0d` | `--no-ff` | the lane's notes, messages and the patch text in them; ownership clean |
| 2026-12-03 | `fable-writer` | `715ae3c` | `--no-ff` | W4, W6, second pack; lint 0, unit 0 fail |
| 2026-12-03 | `fable-scope` | `f675099` | squash | S9; `git status` showed only new files |
| 2026-12-03 | `fable-writer` | `59927da` | `--no-ff` | `m.depth` stop; ownership clean; lint 0, unit 2065 tests 0 fail |
| 2026-12-03 | `fable-trunk-handover` | `ec23e4e` | `--no-ff` | U7.2; ownership clean (`tests/lint/checks.js` is the allowed debt-table edit); lint 0, unit 0 fail |
| 2026-12-03 | `fable-trunk-handover` | `413fa56` | `--no-ff` | U7.3, U7.4, performance numbers; ownership clean; lint 0, unit 2066 tests 0 fail |
| 2026-12-03 | `fable-scope` | `2082bba` | squash `1c438c3` | W4 requests 1 and 2; ownership clean; lint 0, unit 2073 tests 0 fail; `eeb906d` green on Firefox and WebKit |
| 2026-12-03 | `fable-writer` | `db762f4` | `--no-ff` `86a1742` | W7; ownership clean; lint 0, unit 2090 tests 0 fail |
| 2026-12-03 | `fable-trunk-handover` | `d76b9bc` | `--no-ff` `fd20433` | D1 License section, D2 items 1 to 23; ownership clean; lint 0, unit 2091 tests 0 fail |
| 2026-12-03 | `fable-writer` | `35188c8` | `--no-ff` `45b66a6` | W7 browser specs; ownership clean; Writer's dispatch run 47140510147 Firefox and WebKit pass the three new specs; head `eadc152` green on both |
| 2026-12-03 | `fable-trunk-handover` | `063977e` | `--no-ff` | D3 `FINAL-GATE.md`, D4, D2 item 24; docs and notes only; ownership clean |
| 2026-12-03 | `fable-scope` | `b9937ea` | squash | S10; ownership clean; lint 0, unit 2101 tests 0 fail |
| 2026-12-03 | `fable-writer` | `54ed243` | `--no-ff` | W7 oracles; ownership clean |
| 2026-12-03 | `fable-review` | `ddd3471` | `--no-ff` | R3; notes and messages only; ownership clean; `0fd395c` green on all four |
| 2026-12-04 | `fable-review` | `19350a1` | `--no-ff` `d9c7cca` | R5; notes and messages only; ownership clean; lint 0 |
| 2026-12-04 | `fable-scope` | `0fe7c72` | squash `c06c602` | S11; ownership clean (4 files, all scope); lint 0, unit 2116 tests 0 fail; then `225ccdd` builds S11-1 to S11-7 (unit 2118, 0 fail; the 61 e2e specs that read a report or a refusal pass in local Chromium; Firefox and WebKit read on `93e6511`: 0 failed each) |
| 2026-12-05 | `fable-writer` | `56c3286` | `--no-ff` `da8cdb3` | State only; ownership clean; the head `da8cdb3` read green on all four |
| 2026-12-04 | `fable-writer` and `fable-review` | `f33d707` (W8), `1b53c8c` (R6) | `--no-ff` | W8 and R6; ownership clean; lint 0, unit 2135 tests 0 fail |
