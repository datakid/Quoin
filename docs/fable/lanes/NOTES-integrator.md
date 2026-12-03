# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-03 at 672f19d
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5 (native controls: U7 complete, `NATIVE_CONTROL_DEBT` deleted), I6 (except the README line), I7 handover signal, R1 to R4: done; merged: Writer through `db762f4` (W7, DECIDED 24), trunk through `413fa56` (U7 complete), Scope W4 requests 1 and 2 (squash `1c438c3`), the review lane (`23ccb0d`); agent beta and the review agent onboarded; W8 given to Writer
Last green commit on my branch: eeb906d (`ci` success, `openxml` success, `browsers` run 47090587686 Firefox 0 failed, 441 passed, 8 skipped, WebKit 0 failed, 438 passed, 11 skipped; the 2 new skips per browser are trunk's Chromium-only scroll bar specs, each with its reason, T-NC-11 reads the rules on the others). Pushed after it, not yet read: the Writer W7 merge `86a1742`, DECIDED 24, the W8 package, the status docs (lint 0 findings, unit 2090 tests, 2084 pass, 0 fail, 5 skipped, 1 todo)
Next action: read `ci` and the `##[notice]## firefox:` and `## webkit:` lines of `browsers` on the pushed head (expect 0 failed for both); then `git fetch origin` and merge what the lanes finished: trunk (`fable-trunk-handover` is past `413fa56`), Writer (`fable-writer` is past `db762f4`), Scope S10, the review lane when its State is in the six-field form; extend `src/ui/row-words.js` from Scope's S10 table of `vba.*` reasons; read agent beta's `Second look log` and the review agent's findings
Blocked on: none
Uncommitted work: none

## Handover checks at the branch tips (2026-12-03, `node scripts/handover-check.mjs <agent>` in a clean clone of each tip)

| Agent | Tip | Result |
|---|---|---|
| Writer | `db762f4` | NOT READY: the State names `e50325c`; W7 and the merge of `origin/fable` came after it |
| Scope | `2082bba` | NOT READY: the State names `9626d45`; later commits and the merge of `origin/fable` came after it |
| Trunk | `413fa56` | NOT READY: the State still reads U7.2 in progress at `96bf230`; U7.2 to U7.4 and the merge of `origin/fable` came after it |
| Review | `e9c0771` | NOT READY: the State is a list, not the six fields, and names no commit |
| Beta | not started | the seed State names `6ea1ec8` |

## Open items

- The review agent's notes say the user told it to write to the other agents itself. The repo cannot show that. Its findings are checked on their evidence (run id, file and line) before anything is merged or fixed.
- `src/ui/row-words.js` fills only `vba.encoding`; `vba.codepage`, `vba.nul`, `vba.surrogate`, `vba.lineLength`, `vba.attribute` and `vba.tooLarge` still show placeholders until Scope's S10 table gives their text.
- `docs/fable/DECIDED.md` item 23 (a press outside an open list keeps the old value) is built in assignment A1 by agent beta; the unit and e2e tests for it are beta's.
- Trunk's README has no `## License` section yet (D1); `tests/unit/licence.test.js` gets the README assertion when it lands.
- `beta` and `main` are untouched. Whether rule 20 (no native controls) also applies to the `beta` line, which keeps a native `<select>` in its styled lists (`f6eabc8`), is the user's decision; agent beta measures it in B4.
- The user pasted a GitHub token in chat on 2026-12-01 and 2026-12-02. It is in no file, commit, message or memory and has never been used here. The user should rotate it; the repo is attached to the session with push access, so none is needed.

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
| 2026-12-03 | `fable-writer` | `db762f4` | `--no-ff` `86a1742` | W7; ownership clean; lint 0, unit 2090 tests 0 fail; CI of the merged head pending |
