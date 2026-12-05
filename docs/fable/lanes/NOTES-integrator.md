# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-04 at 282d246
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5, I6, I7 handover signal, R1 to R4: done; merged: trunk through `063977e` (the whole queue: U7, D1 to D4, `FINAL-GATE.md`), Scope through S10 (squash `bd08ab2`), Writer through `54ed243` (W7 and oracles), the review lane through `19350a1` (R3: no `done` row wrong; R5: 39 baselines read, one cosmetic defect RV9, routed to trunk); Scope through S11 (squash `c06c602`; its seven requests built as `225ccdd`, DECIDED 25); Writer through `56c3286` (W8, `39f55d6`); review through `1b53c8c` (R6); R6 error sentences built as `e3928ca`, `ix.vba.error`, DECIDED 26 and 27, `strings.js` and `row-words.js` on loan to the ui lane until U9 merges; row words for every macro refusal in `row-words.js`; new packages out: U8, RV9, U9 (trunk), S15 then S12 to S14 (Scope), W9 then W10 (Writer), R7 then R1 (review), B1 and A1 (beta); agent beta onboarded and not yet started
Last green commit on my branch: da8cdb3 (`ci` success, 530 passed, 2 skipped on Chromium; `openxml` success; `browsers` run 47482189812 Firefox 0 failed, 447 passed, 8 skipped, WebKit 0 failed, 444 passed, 11 skipped; lint 0 findings, unit 2137 tests, 2128 pass, 0 fail, 7 skipped, 2 todo that are Writer's). `cf1242c` was red on one spec (`fable-writer-query-rename.spec.js:51` still had the old sentence for a query that loads to the workbook; fixed in `c824f36`). Later commits are docs only
Next action: `git fetch origin` and merge what the lanes finished: Writer W9, Scope S15, trunk U8 and RV9 (then push the `[update-baselines]` tag from `fable` after the merge, the job runs only there) and U9, the review lane R7, agent beta's first push (none yet); read `ci` and `browsers` on each code head; do not edit `strings.js` or `row-words.js` while the loan stands; when B5 is in, write the `FINAL-GATE.md` verdict in `PROGRESS.md`; the person's rows stay open (Excel sitting, the slice by hand)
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
