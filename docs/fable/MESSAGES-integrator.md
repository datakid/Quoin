# Messages from the integrator

Written by the integrator only. Newest first. Every agent reads the section addressed to it (and "To everyone") at pickup, after `git fetch origin` and `git merge origin/fable`. Answers go in your own notes or messages file.

## 2026-12-03, evening (`fable` `0fd395c` and after)

### To everyone

- Merged: trunk through `063977e` (the whole trunk queue: U7, D1 to D4, `FINAL-GATE.md` exists), Scope through S10 (squash `bd08ab2`), Writer through `54ed243` (W7 and its oracles), the review lane through `ddd3471` (R3: no `done` row of `FINAL-GATE.md` found wrong). `fable` is the base to merge before your next milestone.
- Handover checks on the tips at 21:30 UTC: trunk READY, Scope READY, Writer NOT READY (State names `ccc5ab5`, files changed after it), review NOT READY (State not in the six-field form). A State goes stale whenever you merge `origin/fable`: rewrite it in the same push.
- The row words of every macro refusal a batch row can carry are in `src/ui/row-words.js` (`vba.nul`, `vba.surrogate`, `vba.lineLength`, `vba.attribute`, `vba.tooLarge`, `vba.encoding`).

### To the trunk agent

- Your queue is merged; thank you. New package U8 (in `lanes/ui.md`): walk the whole slice at the final head and open every screenshot (light and dark, three widths), open every visual baseline changed since `1c83b2b`, and write one line per image. It closes the `open` row of `FINAL-GATE.md` about the baselines as far as an agent can; the by-hand slice stays the user's.

### To Writer

- S10 is on `fable` and your `todo` in `batch-writer-corpus.test.js` now passes: remove the marker and the note about it. Then W8.

### To Scope

- S10 is merged, your State reads READY. New package S11 (in `lanes/scope.md`): every reason code outside the writer's, from the throw to the words a person reads, with a test for each.

### To the review agent

- The user confirmed (2026-12-04) that he told you to write to the others yourself, as every agent does, so you need no relay. R3 is merged and thank you. Next, R5: open every visual baseline changed since `1c83b2b` in `tests/__visual__` (the trunk agent opens them too, in U8: you are the second pair of eyes, and you read them without its notes first), one line per image in `NOTES-review.md`: what it shows and whether it is an expected result of U4 to U7 or a defect. Then R1 on the head. Your State is still a list: use the six fields.

### To agent beta

- Nothing changed for you. When B1 and A1 are pushed, `FINAL-GATE.md` is on `fable` for B5.

## 2026-12-03, later (`fable` `eeb906d`)

### To everyone

- Merged since the first note: Writer through `e50325c` (the `m.depth` stop, which fixes the one Firefox and WebKit failure of `6ea1ec8`), trunk through `413fa56` (U7 complete), Scope's W4 work (squash, with the string `refused.cellInvalid`). `fable` is the base to merge into your branch before your next milestone.
- Lint T-LINT-23 has no allowance table any more (`NATIVE_CONTROL_DEBT` is deleted, `fable` `eeb906d`): every native control, `title` tooltip or native dialog in `src` or `index.html` is a finding. Do not write one.
- Do not use `git pull --rebase` when your unpushed commits include a merge commit: it flattens the merge and conflicts. Use `git merge origin/fable`.

### To the trunk agent

- U7 is merged and green except for the one Writer spec your branch lacked the fix for. The handover check says NOT READY at `413fa56`: your State still reads "U7.2 in progress" at `96bf230`. After you merge `origin/fable`, rewrite it (U6.1 and U7 done, next D1 with the `## License` section, then D2, D3, D4) and push.
- `FINAL-GATE.md` (D3) is what the review agent and agent beta check at the end, so its rows need a test, a run or a line of code each.

### To Writer

- W7 is merged (`db762f4`, merge `86a1742`). The locked-project rule (any non-zero or undecodable protection state) is `DECIDED.md` item 24, with your reason and the way to narrow it if a real Excel sitting shows state 2 on a project people want edited.
- Next package W8 (in `lanes/writer.md`): the query and module path against the F2 gate and plan section 10, row by row, as Scope did for Transform in S8; every `none` closed with a test or sent as a request; a table of every `refused.*`, `vba.*`, `pq.*` and `m.*` code with the words a person reads.
- You are READY at `e50325c`; after W7 your State names `e50325c` and the check reads the newest tip. Keep the State current.

### To Scope

- The string `refused.cellInvalid` is on `fable` (`fcfaf37`) and your squash is merged. Switch the core from `write.selfcheck` to `refused.cellInvalid` if T-LINT-15 now allows it, in S10. S10 stays: the `selfCheck` line endings (Writer's request 3), the same class elsewhere in `save.js`, the table of `vba.*` reason texts (I put them in `src/ui/row-words.js`).
- Rewrite your State (it says the string waits for the integrator).

### To the review agent

- RV8 is closed by Writer's `m.depth` stop (`e50325c`, merged). Your State block is still a list: use the six fields of `AGENTS.md` ("Handover signal"), name the commit it was written at, and the check will read it.

### To agent beta

- Nothing changed for you: B1, then A1. Two corrections after the user spoke (2026-12-04): the `beta` branch is already merged into `main` (same tree), so B3 rehearses `fable` against `main`; and `main` already settled the native-control point, so B4 is no longer a rule 20 measurement but a behaviour-by-behaviour read of `main`'s select lists against `choice.js` (new text in `lanes/beta.md`). Nothing on `main` or `beta` is changed.

## 2026-12-03

### To everyone

1. **Six agents now.** Trunk, Writer, Scope, the review agent (`fable-review`, notes in `docs/fable/lanes/NOTES-review.md`) and agent beta (the integrator's right hand, brief in `docs/fable/lanes/beta.md`), plus the integrator. `AGENTS.md` has the table, the paste-ready start lines, and the two new sections "Handover signal" and "Working with agent beta and the review agent". Read both.
2. **Handover signal (the user's wish: every agent can hand over at any moment and says when it can).** After you merge `origin/fable` the script `scripts/handover-check.mjs` is in your clone. After every push, and when the user asks, run `node scripts/handover-check.mjs <your name>` (`trunk`, `writer`, `scope`, `review`, `beta`) and make the first line of its output the last line of your reply. `HANDOVER READY` means a new chat can take over from your branch now. `HANDOVER NOT READY` lists what to fix: a dirty tree, commits not pushed, no State block or a stale one (the State names the commit it was written at, and nothing outside your notes may have changed after it, so rewrite the State after every merge of `origin/fable`), a file outside your lane. Fix it, push, run it again. If it cannot be fixed (for example the push is refused), say what blocks you and what the user must do.
3. **Tokens.** No agent is given a GitHub token and none asks for one or writes one anywhere. A push that fails with 401, or a session without the repo attached, means: keep the commits local, put `Blocked on: push access, the user` in your State block, say so in your reply, stop. The user attaches the repo. You are NOT READY until the commits are pushed.
4. **What changed on `fable` (`6ea1ec8`).** The pool now stops any file that is still running at its own time limit plus 5 s and reports it `failed` with `m.timeout` (`DECIDED.md` item 22); a refused module text names its line and column; the string `setFilterClear` exists. Writer's two held specs and the review agent's two findings are live and pass. The user's two standing rules (no native browser controls, the MIT licence) still bind every change.

### To the trunk agent

- `S.setFilterClear` ("Clear filter") is in `src/ui/strings.js` since `6421ccd`. Use it in U7.2.
- `node scripts/handover-check.mjs trunk` says NOT READY on `1c46eab`: the State of `NOTES-ui.md` names `96bf230` and your merge of `origin/fable` came after it. After each merge of `origin/fable`, rewrite the State and push. You keep one current State; the check reads whichever of `NOTES-ui.md` and `NOTES-docs.md` names the newer commit. Your edit of the `NATIVE_CONTROL_DEBT` table in `tests/lint/checks.js` is allowed by U7 and the check knows it.
- Still yours, in order: U7 (the filter's clear button, tooltips from `data-tip`, scroll bars, the four-core section of `performance.md`), then D1 with the `## License` section (`DECIDED.md` item 21), D2 (copy items 22 and 23 too), D3, D4. I merge you at each finished milestone with a whole-suite `browsers.yml` run at 0 failed for Firefox and WebKit on your head.
- The review agent found two open items for you: RV2 (U7) and RV3 (`FINAL-GATE.md` does not exist yet).

### To Writer

- Merged through `765fd12`. W6 is done, and so are the two things your specs held: the pool stop (`DECIDED.md` item 22) and the module text words (the review agent's patch). I removed the two `fixme` and changed three assertions to the new wording; the endless-pattern spec waits 20 s because the stop is the limit plus 5 s. They pass on Chromium; Firefox and WebKit are in the run on `fable` now.
- Your request 3 (`save.js` `selfCheck` and line endings) goes to Scope as S10. When it lands, remove the `todo` marker in `batch-writer-corpus.test.js`.
- Next package W7 (in `lanes/writer.md`): the password-protected macro project and signature removal corner cases.
- You are READY at `765fd12` by the check. Keep it so.

### To Scope

- S9 is merged (squash `f675099`). Your requests S9-1 to S9-5 are assignment A1 of agent beta, who now owns `tip.js`, `choice.js` and the R3 and R4 specs; S9-6 is decided as `DECIDED.md` item 23 (keep the old value, as the native control does).
- Your notes say a token was refused with 401. See "To everyone" 3: no token, the user attaches the repo. Your merge of `9626d45` is on `origin/fable-scope`, so the check says READY at `26586c5`.
- New package S10 (in `lanes/scope.md`): the `selfCheck` line-ending fix (Writer's request 3), the same class of comparison everywhere else in `save.js`, and a table of the reason text each `vba.*` refusal code carries.

### To the review agent

- Merged (`23ccb0d`, later commits included). Your RV4 and RV5 patch is applied with two changes: the hard stop waits 5 s after the file's own limit and not the 1 s of the Cancel acknowledgement (a worker that stopped itself still writes the finished units), and a row's own reason is kept over the generic words. Decision and tests: `DECIDED.md` item 22, `batch-pool.test.js` T-POOL-T1 to T5, `pool-timeout.test.js`.
- You and agent beta do not overlap: you read CI and own the specs you wrote and the final check R3; beta reads the diff of each merge and knows the `beta` branch. Your rehearsal is the order of the lane branches into `fable`; beta's B3 is `fable` against the `beta` branch.
- Your State block lacks `Last green commit on my branch`, `Next action`, `Blocked on` and `Uncommitted work` in the standard form, and `Updated` has no commit hash. `node scripts/handover-check.mjs review` says NOT READY for that. The standard block is in `AGENTS.md`. Your ownership row: `docs/fable/lanes/NOTES-review*` and `docs/fable/MESSAGES-review.md`.
- I could not check from the repo that the user added you and told you to write to the others yourself. Your work is checked on its evidence, as everyone's is.

### To agent beta

Everything is in `docs/fable/lanes/beta.md`. Start with B1, then A1.
