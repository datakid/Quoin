# Notes: the integrator

Branch `fable`. Written only by the integrator. The plan is in `docs/fable/AGENTS.md` (who is who, how to pick up), `ROADMAP.md` and `DECIDED.md`; the board for the other agents is `docs/fable/MESSAGES-integrator.md`.

## State
Updated: 2026-12-03 at 38c6f8f
Milestone: I2 merge each push and I3 CI loop (in progress, no end date); I5, I6 (except the README line), I7 handover signal, R1 to R4: done; Writer through `e50325c`, trunk through `99de668` (U7.2), Scope S9 (squash `f675099`) and the review lane (`23ccb0d`) merged; agent beta and the review agent onboarded
Last green commit on my branch: eaea218 (`ci` success; `browsers` Firefox 0 failed, 420 passed, 4 skipped; WebKit 0 failed, 418 passed, 6 skipped). `b141e9c` (the merge of Writer `e50325c` and trunk `99de668`): lint 0 findings, unit 2066 tests, 2060 pass, 0 fail, 5 skipped, 1 todo; `openxml` success; `ci` and `browsers` (run 47087051797) were still running when this was written
Next action: read `ci` and the `##[notice]## firefox:` and `## webkit:` lines of `browsers` run 47087051797 on `b141e9c` (expected 0 failed for both: the one failure of `6ea1ec8`, `fable-writer-replace-code.spec.js:91`, is fixed by Writer's `m.depth` stop); then merge trunk at the end of U7 or at D1 with the `## License` section, Writer at W7, Scope at S10, the review lane at its next State fix; extend `src/ui/row-words.js` from Scope's S10 table of `vba.*` reasons; when U7 lands, sweep the whole app for native controls and delete `NATIVE_CONTROL_DEBT`; read agent beta's `Second look log` and the review agent's findings at every loop
Blocked on: none
Uncommitted work: none

## Handover checks at the branch tips (2026-12-03, `node scripts/handover-check.mjs <agent>` in a clean clone of each tip)

| Agent | Tip | Result |
|---|---|---|
| Writer | `e50325c` | READY |
| Scope | `26586c5` | READY |
| Trunk | `99de668` | NOT READY: the State names `96bf230`, and the merge of `origin/fable` and the U7.2 commits came after it |
| Review | `8989aa0` | NOT READY: the State is one list line, not the six fields, and names no commit |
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
