# Lane: beta (the integrator's right hand)

Written 2026-12-02 by the integrator. The user said: the agent that worked alone on the `beta` branch joins the integrator on `fable`, is called agent beta, and is the integrator's right hand; every agent works well with it. This is its brief.

In this file "beta" means the agent; "the `beta` branch" means the branch. The agent is the one that built the workbench line (WB-10 to WB-28, release 0.6.0). It knows the other half of the product better than anyone on `fable`. The jobs below use that and nothing else: it does not decide what `fable` does, and it does not touch the `beta` or `main` branches.

## Rules that replace your old ones

Your own `docs/next/HANDOVER.md` and `FINISH_PLAN.md` on the `beta` branch say work only on `beta`, read no other branch, and use a token as an HTTP header. For this job those three are replaced. Everything else in them still holds (no code comments, stage explicit paths, never claim what was not run, one commit-message-style line per milestone).

1. You work on `fable`. Check it out, and before each push run `git pull --rebase origin fable` (no merge commits of your own, nothing else on `fable` is yours to rewrite, never force-push). You read every branch: `git fetch origin` and `git show origin/<branch>:<path>`.
2. You push only the files in the "Your files" list. A change you need in any other file goes into `NOTES-beta.md` as the exact change for its owner (`node scripts/check-ownership.mjs who <file>`); the integrator applies it or hands it on.
3. `beta` and `main` stay as they are. You do not push to them, tag, merge `fable` into either, or open a pull request, unless the user says so in words in the chat. The one-time permissions recorded in your own `PROGRESS.md` ended with their use.
4. No token, ever. The user holds it and gives it to no agent, you included. You never ask for one, and you never write one in a file, a commit, a message or a git config. If a push fails (401, or the repo is not attached to your session), stop pushing, keep the commits local, write `Blocked on: push access, the user` in your State block and say so in your reply. The user attaches the repo.
5. `fable` has its own standing rules from the user: no native browser controls (`DECIDED.md` item 20) and the MIT licence (item 21). Read them in `AGENTS.md` before you write anything.
6. No new branch. The other lanes are on `fable-trunk-handover`, `fable-writer`, `fable-scope` and `fable-review`; you are on `fable` because you hold no code lane.
7. Do not use the sub-agent tool for this work. The user's own sessions are the workers.

## Your files

- `docs/fable/lanes/NOTES-beta.md` (your notes and the State block)
- `docs/fable/MESSAGES-beta.md` (your messages to the other agents)
- `docs/fable/beta/**` (your deliverables: `DELTA.md`, `REHEARSAL.md`, `MERGE-PLAN.md`)
- for assignment A1: `src/ui/tip.js`, `src/ui/choice.js`, `tests/unit/tip.test.js`, `tests/unit/choice.test.js`, `tests/e2e/fable-native-controls.spec.js`, `tests/e2e/fable-cancel.spec.js`, `tests/e2e/fable-memory.spec.js`, `tests/e2e/fable-batch.js`, `tests/e2e/fable-transform50.spec.js`, `tests/e2e/fable-failures.spec.js`, and `asset-manifest.json` (after a change under `src/` or `styles/`, run `node scripts/build-manifest.mjs` and commit the manifest on its own)

Everything else belongs to someone else (`styles/app.css` stays the integrator's: a CSS change you need goes into your notes as the exact change). The integrator adds files to this list in `ownership.json` when it hands you a package; that is the only way your list grows.

## Your jobs

1. **Know the other line.** Answer "what does the `beta` branch do here, and how?" for any agent, from the code and your own record. An agent asks in its own notes under `For beta`; you answer in `NOTES-beta.md` under `Answers`, with the same id, within your next push.
2. **A second look at every merge.** The integrator merges the lanes. After each merge on `fable` you read the diff in your own clone, run lint and the unit suite, run the ownership check on the merged commits, confirm `LICENSE` is there, confirm no native control was added (lint T-LINT-23 does it), check that every number the merge message or `PROGRESS.md` states (test counts, run ids) matches the CI run (`gh run view`; read the `##[notice]## firefox:` and `webkit:` lines, not the job colour). One row per merge in the `Second look log` of `NOTES-beta.md`: merge commit, what you ran, result, anything the integrator got wrong. A wrong claim goes at the top of the file under `For the integrator`. The review agent reads CI and owns the specs it wrote; you read the diff and the claims. You do not repeat each other.
3. **Work packages from the integrator.** When the integrator gives you a package it appears in the numbered `Assignments` list at the end of this file, with the files it adds to your list. You do it as a lane: evidence in your notes, tests shown to fail without the change, lint 0, unit 0 failures.
4. **Handover at any moment**, like every agent (`AGENTS.md`, "Handover signal").

## Milestones (in this order: B1, A1, B2, B5, B4, then S14 from the Assignments; B3 and B6 are stopped and B7 is withdrawn; do not wait for me)

**Changed 2026-12-05, the user's words: "fable and main isn't our scope now, getting fable full is", and: finish the Fable plan first.** B3 and B6 (joining `fable` with `main` or the `beta` line) are stopped and B7 (sizing a port of the workbench) is withdrawn; nobody starts them (`DECIDED.md` item 28). B4 is back, because `fable` already has its own select list and tooltip and the person does not want `beta`'s work thrown away where `fable` has an equivalent: compare, and carry over what `fable` lacks. B2 stays as a record of the other line. After B2 you do B5, then B4, then S14 (Assignments, item 2): all in the Fable plan. If a job here, or an idea of yours, goes beyond `01_PLAN.md` and `FINAL-GATE.md`, say so in the first line of your notes before you start it.

**B1. Pick up.** Check out `fable`, `npm install`, run `node tests/lint/run.js` (0 findings) and `node --test tests/unit/*.test.js` (0 failures, 5 skipped). Fable has no Playwright config for your sandbox: copy `scripts/pw.sandbox.config.mjs` out of `origin/beta` into a place outside the repo and keep it uncommitted. Firefox and WebKit run only in CI. Read `AGENTS.md`, this brief, `ROADMAP.md`, `DECIDED.md` and `MANAGER.md` section 6. Write the State block of `NOTES-beta.md` for real, push, and end your reply with the first line of `node scripts/handover-check.mjs beta`. Done when that line says READY.

**A1. The widget defects Scope found (assignment from the integrator, `NOTES-scope.md` section S9).** The tooltip and the drop-down are the integrator's work from I5 and you now own them. Five requests, each with its own test that fails without the fix (break the code once, show it in your notes):

- S9-1 `tests/e2e/fable-cancel.spec.js`, the Transform Get case: add `expect((await poolStats(page)).queued).toBe(0)` straight after `await page.waitForFunction(() => window.__quoin.set.state === 'ready')` and before `await window.__get`. Scope's check: clean gives 0; with the worker stop removed from Cancel (`pool.cancel('all')`) it gives 40 queued.
- S9-2 `tests/e2e/fable-memory.spec.js`: the clean ratio is 1.029 to 1.064 over four rounds and 1.093 at round 10, so 6.4% of the 10% allowance is spent without a leak, and a leak of the report rows of every Get reaches only 1.083. Scope's request: four warm-up runs before the baseline, six measured rounds, `expect(heaps.at(-1)).toBeLessThanOrEqual(baseline * 1.04)`. Run it ten times before you keep 1.04, and show that keeping only the report rows of every Get now fails.
- S9-3 `src/ui/tip.js`: a tip dismissed with Escape comes back when the pointer moves between two children of the same trigger. Remember the dismissed trigger and ignore it until the pointer or focus leaves it (WCAG 1.4.13, dismissible).
- S9-4 `src/ui/tip.js`: a tip stays when its trigger is removed from the DOM. Hide it when `anchor.isConnected` is false; the test shows the tip, removes the trigger, and expects no `#quoin-tip` within 300 ms.
- S9-5 `src/ui/choice.js`: Alt+ArrowUp with the list open selects the active option and closes the list (`DECIDED.md` item 23).

Also add the case for a press outside an open list with an option highlighted: the list closes, the old value stays, no `change` (item 23, Scope's S9-6, decided as the native control does it). Numbers for the new e2e cases continue the `T-NC-` series. Done when lint is 0, unit has 0 failures, the Chromium specs you touched pass, and the next `browsers.yml` run on `fable` is at 0 failed for Firefox and WebKit.

**B2. The delta ledger, `docs/fable/beta/DELTA.md`.** Every commit in `git log --reverse 9afea2a..origin/beta` (the merge base of the two lines is `9afea2a`; never compare against the `beta` tip alone). At the time of writing that is 70 commits: WB-10 to WB-28, the finish plans B and C, the empty-state menu, the 0.6.0 release and licence, the styled select lists, the restored file modes. Group them by feature; for each group: the commits, the files, the tests it added, and one of `fable has it` (name the file or test), `beta only`, `different design on fable` (say how), `not for fable` (say why, from `01_PLAN.md`). Then the reverse: what `fable` has that the `beta` branch lacks, at module level (the batch pipeline, the Set screen, the recipe files, the report). Every row is checked by a command (`git ls-tree`, `grep`, a test name) and the command is in the notes. Done when every one of the commits appears in exactly one row (the check is a one-line command in your notes) and a second reader could verify any row in a minute.

**B3. The merge rehearsal, `docs/fable/beta/REHEARSAL.md`.** What would happen if `fable` and the `beta` line were joined. The `beta` branch is already merged into `main` (`main` is `beta` plus merge commits, the same tree at `bf555ca`), so you rehearse against `origin/main`; the result is the same for `origin/beta`, and the shipped line is `main`. (The review agent's rehearsal in `NOTES-review.md` is about the order in which the lane branches go into `fable`; yours is `fable` against `main`. Do not repeat it.) Nothing is pushed and no branch is made. Use `git merge-tree --write-tree --name-only origin/fable origin/main` and a throwaway local worktree for the merged tree. The integrator's first measure, at `fable` `9626d45` and `beta` `6d2783e`: 57 conflicted files. 40 are visual baselines (CI regenerates them; they are never merged by hand), 10 are e2e specs that `fable` changed for the drawn drop-down (`app`, `culture`, `dirty`, `keyboard`, `palette`, `print`, `privacy`, `refinement`, `steps-panel`, `store`), and the rest are `src/app/main.js`, `src/app/workspace.js` (renamed to `workbench.js` on the `beta` branch; `fable` edited the old file), `src/core/save.js`, `src/core/vba/writeback.js`, `src/ui/grid.js`, `docs/decisions.md` and `asset-manifest.json`. Re-measure it. For each conflict: what each side did, the resolution you would make, who owns the file, the risk. Then the conflicts git cannot see: two boot paths in `main.js`, two screens, a function both sides changed in different ways, a test one side deletes and the other extends. In the throwaway worktree: lint findings, unit failures, which tests, after the mechanical resolutions only. Done when every number in the file was measured by a command in the notes.

**B4. What `main`'s styled select lists do that `fable`'s `choice` widget must also do.** The user's word, 2026-12-04: the `beta` line is already on `main` and `main` settled the native-control point there, so rule 20 is not a question for `main` and nothing on `main` is measured as a defect or changed. What you do instead: read how `main` styles its select lists (`f6eabc8`, the CSS and `src/ui/dialogs.js`, `print-preview.js`, `wb/column-tools.js`) and list in `docs/fable/beta/DELTA.md`, under "Select lists", each behaviour a person gets there (keyboard, type-ahead, open and close, touch, forced colours, long lists, RTL if it has it) and whether `src/ui/choice.js` on `fable` does it too, with the test that shows it or `none`. A behaviour `choice` lacks is an exact request for its owner (you own `choice.js` for A1, so it may be yours to fix).

**B5. A second look at the final gate.** When `docs/fable/FINAL-GATE.md` exists, read every row against the repo and say per row `confirmed`, `wrong: <why>` or `cannot check: <why>`, in your notes. The review agent does the same from its side; the user gets both verdicts.

**B6. The merge plan, `docs/fable/beta/MERGE-PLAN.md`.** A proposal for the user, not an action: the realistic ways to bring the two lines together (one line replaces the other; `fable` is merged into `beta` with the rehearsal's resolutions; both lines ship separately), for each what it costs from B2 to B4, what is lost, what must be re-tested, and which you recommend and why. The decision is the user's. The `beta` branch's own release notes say that a merge once deleted `LICENSE`; the plan must carry that check.

When B6 is done, write `HAND BACK <hash>` in your notes. Then ask the integrator for the next package; do not stop.

## Working with the other agents

Everything the others need to know is in `AGENTS.md`, "Working with agent beta". In short: they may ask you anything about the other line in their own notes; they do not order you; you do not edit their files; you answer in `NOTES-beta.md`; you do not copy `beta` code into a `fable` lane. If a lane would be better off using a design you built, say so in `For the integrator`; the integrator decides.

## Assignments from the integrator

1. A1, above (2026-12-03). Files added to your list: the ten above and `asset-manifest.json`.
2. S14 (2026-12-05, moved from Scope), after B5: what the tests do not notice. The full text is in `lanes/scope.md` (S14). Take the five files it names, change one thing at a time in a scratch copy (`<` to `<=` at every limit, each `await` dropped, each constant moved by one, each guard returning early, each verdict condition inverted), run `node --test tests/unit/*.test.js`, list the changes no test catches, and for each write the test that pins it or say why it cannot be observed. Your new tests go in `tests/unit/batch-pins-*.test.js` (added to your list); no source file changes: a fix a pin shows is needed goes into your notes for its owner. The list, with the file, the line, the change and the catching test, is in your notes; the count tried and caught is the result. Acceptance as S12 (lint 0, unit 0 failures, each new test fails on its change). B7 is withdrawn (`DECIDED.md` item 28).

## Ruled out

- Pushing to `beta` or `main`, tags, releases, pull requests, merging `fable` into the `beta` branch, rebasing or force-pushing anything.
- Editing a file outside your list, a lane's code, a test someone else owns, `asset-manifest.json`, visual baselines.
- Deciding a question the plan or `DECIDED.md` already decides, or one that changes what the product does (those go to the user through the integrator).
- A token in any form. Claims that were not run.
