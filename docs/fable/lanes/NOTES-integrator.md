# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-04 at 9ef65ae
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5, I6, I7 handover signal, R1 to R4: done; merged: trunk through `063977e` (the whole queue: U7, D1 to D4, `FINAL-GATE.md`), Scope through S10 (squash `bd08ab2`), Writer through `54ed243` (W7 and oracles), the review lane through `ddd3471` (R3: no `done` row wrong); row words for every macro refusal in `row-words.js`; new packages out: U8 (trunk), S11 (Scope), R5 (review), W8 (Writer); agent beta onboarded and not yet started
Last green commit on my branch: 0fd395c (`ci` success, `openxml` success, `browsers` run 47211407653 Firefox 0 failed, 444 passed, 8 skipped, WebKit 0 failed, 441 passed, 11 skipped; lint 0 findings, unit 2101 tests, 0 fail). Pushed after it, not yet read: `24eae38` (row words, the U8, S11, R5 assignments, manifest); lint 0 findings, unit 2104 tests, 2096 pass, 0 fail, 7 skipped (two are Writer's Python oracle tests, skipped where Python tools are missing), 1 todo
Next action: read `ci` and `browsers` on `24eae38` (expect 0 failed); `git fetch origin` and merge what the lanes finished: Writer W8, Scope S11, trunk U8, the review lane R5 and its State in the six-field form, agent beta's first push; when B5 is in, write the `FINAL-GATE.md` verdict in `PROGRESS.md`; the person's rows stay open (Excel sitting, the slice by hand)
Blocked on: none
Uncommitted work: none

## Handover checks at the branch tips (2026-12-03 21:30 UTC, `node scripts/handover-check.mjs <agent>` in a clean clone of each tip)

| Agent | Tip | Result |
|---|---|---|
| Writer | `54ed243` | NOT READY: the State names `ccc5ab5`; files changed after it |
| Scope | `b9937ea` | READY |
| Trunk | `063977e` | READY |
| Review | `ddd3471` | NOT READY: the State is a list, not the six fields, and names no commit |
| Beta | not started | the seed State names `6ea1ec8` |

## Open items

- The review agent's claim that the user told it to write to the other agents itself is confirmed by the user (2026-12-04). He guesses the review agent may be the same agent as agent beta; if so, one chat carries both lanes (`fable-review` for review work, `fable` for beta's own files). Its work is still checked on its evidence like everyone's.
- `src/ui/row-words.js` fills only `vba.encoding`; `vba.codepage`, `vba.nul`, `vba.surrogate`, `vba.lineLength`, `vba.attribute` and `vba.tooLarge` still show placeholders until Scope's S10 table gives their text.
- `docs/fable/DECIDED.md` item 23 (a press outside an open list keeps the old value) is built in assignment A1 by agent beta; the unit and e2e tests for it are beta's.
- `beta` and `main` are untouched. The `beta` branch is already merged into `main` (`main` is `beta` plus merge commits, the same tree at `bf555ca`), and the user says `main` settled the native-control point there (styled select lists, `f6eabc8`), so rule 20 is no question for that line. Beta's B3 rehearses `fable` against `main`; B4 reads `main`'s select lists against `choice.js`.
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
