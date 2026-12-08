# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-08 at e29bf73
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5, I6, I7 handover signal, R1 to R4: done; merged: trunk through `7ca5733` (U8, RV9, U9, the 57 regenerated baselines read; merge `aef2a51`), Scope through S15 (squash `130ea69`; I built the same change at the same time, dropped my `resolve.js`, kept my matrix test; DECIDED 30), Writer through `f899759` (W9, the handover files) and W10 done by me (`78217b3`), the review lane through `be8e870` (R7, R5b), agent beta through S14 (pushed to `fable`; B4 found nothing to build; S14 287 tried, 16 more caught by 17 new tests, 9 not observable); my own: R6 error sentences `e3928ca`, the eight sentence requests `15587e6`, U9 built next to the ui lane's (`fileVerdict` in `refusal.js`, the Refused badge and count, the narrow top bar, Settings note, home hint), the released-name order (S13-2), DECIDED 25 to 29; `strings.js` is the ui lane's again (the `S` loan ended), `ERRORS` and `row-words.js` are mine
Last green commit on my branch: 85d3ce5, the code head with the S16 edge fix (`4ff9f7d`) and W11's spec (`86c574a`): `ci` run 47998084514 on `a8fde78` and run 47998187523 on `85d3ce5` success; `browsers` run 47998084511 Firefox 0 failed, 471 passed, 8 skipped, WebKit 0 failed, 468 passed, 11 skipped; `openxml` run 47998084221 success; unit 2387 tests, 2380 pass, 0 fail, 7 skipped, lint 0. The one before it, a3cb9e1, the code head with beta's S14 (`ci` run 47922250579 success; `browsers` run 47922246464 on `fa5c609` Firefox 0 failed, 468 passed, 8 skipped, WebKit 0 failed, 465 passed, 11 skipped; my merge `aef2a51` and the later docs are notes only; unit on the merged tree 2387 tests, 2380 pass, 0 fail, 7 skipped, lint 0). The one before it, d276aed, the code head with Scope's S15 (`ci` run 47813317155 success, unit 2370 tests, 2363 pass, 0 fail, 7 skipped, lint 0 findings; `browsers` run 47813317031 Firefox 0 failed, 468 passed, 8 skipped, WebKit 0 failed, 465 passed, 11 skipped; `openxml` run 47813317157 success; `45d720d` is notes and docs only, `ci` run 47813418262 success). Before it, 0d36255 carried my own S15 build: `ci` run 47807239361 success, unit 2361 tests, 2354 pass, 0 fail, 7 skipped, lint 0 findings; `browsers` run 47807239251 Firefox 0 failed, 468 passed, 8 skipped, WebKit 0 failed, 465 passed, 11 skipped; `openxml` run 47807239286 success). The run before it: 0ba31c1 (`ci` run 47706028833 success, unit 2356 tests, 2349 pass, 0 fail, 7 skipped, Chromium 551 passed; `browsers` run 47706028839 Firefox 0 failed, 468 passed, 8 skipped, WebKit 0 failed, 465 passed, 11 skipped; `openxml` run 47706028880 success; lint 0 findings). One Firefox frame-timing miss on `36eef91` (`T-PERF-3`, 33 ms median against 25 ms), green on re-run; two spec reds on `81152c3` fixed in `36eef91` (a count of the `.xls` rows and one prompt text I had not scanned for). `389e153` and `8c889da` are the CI bot's baselines (57 and 12 images); I opened three, the ui lane opens the rest; the Excel sitting is closed on the person's finding of 2026-12-05, in place and Excel computes stay held, the slice by hand is the person's one open row
Next action: build U10 myself (trunk chat is full; the five findings of U8, one commit and one failing-without-it spec each; `lanes/ui.md`, `MESSAGES-integrator.md` 12-06), merge, push the tag so the baselines regenerate, write in `MESSAGES-integrator.md` that U10 is on `fable`; meanwhile `git fetch origin` and merge what the lanes finish: the combined beta and review chat (fresh, ready at `b242bf9`; tasks S17, S16b, B8, then R1 and R3 on the final head), Writer's three-browser read of W11 (built by me, `86c574a`); read `ci` and `browsers` on each code head; when R1 and R3 are in, write the `FINAL-GATE.md` verdict in `PROGRESS.md`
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
- Push access: the user sets it up for every agent himself. The repo is attached to the session with push access; if a push fails I say so and stop.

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
