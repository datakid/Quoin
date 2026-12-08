# Agents: who is who, where each plan is, how to pick up

Written 2026-11-28 by the integrator. This is the first file a new chat reads. It is kept current at every merge. If it disagrees with an older handover file, this file wins.

Repo: `datakid/Quoin` (renamed from `power-query-manager`; GitHub redirects the old name). Trunk is branch `fable`. `beta` and `main` are touched by no one except agent beta, and only when the user says so in words. No new branches (the review agent's `fable-review` is the last one). Push access is set up by the user alone, for every agent; if a push fails, stop pushing and say so (standing rule 4).

## Standing rules from the user

These are the user's own words turned into rules. They bind every agent and every milestone. Details and the tests are in `DECIDED.md`.

1. **No native browser controls (item 20, 2026-12-01).** Everything the person sees and touches is drawn by our own CSS. No `<select>`, `<progress>`, `<meter>`, `<datalist>`, date, time, colour or range inputs, `showPicker`, `alert`, `confirm`, `prompt`, and no `title` attribute as a tooltip (use `data-tip`, shown by our tooltip from I5). Buttons, text, search, number, checkbox and radio inputs, `textarea`, `details` and `dialog` may stay as elements for keyboard and screen reader behaviour only when `appearance: none` and every state is drawn from `styles/tokens.css`; scroll bars use `scrollbar-width` and `scrollbar-color`. A replacement widget follows the WAI-ARIA Authoring Practices pattern. Only what the browser or the OS owns stays: the file chooser behind `type="file"`, `beforeunload`, download and permission prompts, the print dialog. Lint T-LINT-23 fails on any such site in `src` or `index.html`; the 15 old sites reached zero on 2026-12-03 (U7.3) and the allowance table is deleted, so there is no debt left to hide a new one in.
2. **MIT licence like the main version (item 21, 2026-12-01).** `LICENSE` (copied byte for byte from `beta`) and `"license": "MIT"` in `package.json` stay in the tree; the README ends with a `## License` section (D1). Never delete or reword the file. Fonts keep their own licences in `public/fonts/`.
3. **The earlier rules:** no code comments, no new branches, `beta` and `main` untouched, quality over speed.
4. **Push access (2026-12-07).** The user sets up access to the repo for every agent himself, and fixes it when it stops working. An agent never asks for it and never handles it. A push that fails, or a session without the repo attached, means: keep the commits local, write `Blocked on: push access, the user` in the State block, say so in the reply, stop pushing. Until the commits are pushed the agent is NOT READY for handover.
5. **Handover at any moment (2026-12-02).** The user wants every agent able to hand over at any time and to be told when it can. See "Handover signal" below.

## The six agents

| Agent | Branch | Lanes | The plan (brief) | State (notes) | History only |
|---|---|---|---|---|---|
| Integrator (Claude on `fable`) | `fable` | everything not listed for a lane | `docs/fable/ROADMAP.md`, `docs/fable/DECIDED.md`, `docs/fable/MANAGER.md` section 6, `docs/fable/OWNERSHIP.md`, the message board `docs/fable/MESSAGES-integrator.md` | `docs/fable/lanes/NOTES-integrator.md`, the status table below, `docs/fable/PROGRESS.md` | `docs/fable/HANDOVER.md` |
| Trunk agent | harness lane; U1 to U7; D1 to D4 (README, decisions, `FINAL-GATE.md`, Excel outcome text). Merged through `063977e` | U8 (walk the slice, open every screenshot and changed baseline) and RV9 (the `StudentResults` wrap in the Recipe preview, with an `[update-baselines]` push) | READY at `063977e` |
| Writer | W1 to W7 (locked and signed macro projects, oracles), the second pack, the `m.depth` stop. Merged through `54ed243` | W8 (query and module path against the F2 gate, table of the writer's reason codes); remove the `todo` of `batch-writer-corpus.test.js` (S10 landed) | NOT READY at `54ed243`: State names `ccc5ab5` |
| Scope | S1 to S11 (S11: every reason code from throw to words, the `[object Object]` reason fixed). Merged through `0fe7c72` | S12 (every fixture through six recipes), S13 (200 generated workbooks), S14 (changes no test catches) | READY at `0fe7c72` |
| Review agent | R1 to R5 (RV1 to RV9; R5: 39 baselines read, RV9 open). Merged through `19350a1` | R6 (read every sentence in `ERRORS` and `S` as a stranger; see DECIDED 25 in the browser), R1 on the head | READY at `19350a1` |
| Agent beta (the integrator's right hand) | `fable`, its own files only | `beta` | `docs/fable/lanes/beta.md` (B1 to B6 and assignment A1) | `docs/fable/lanes/NOTES-beta.md`, `MESSAGES-beta.md`, deliverables in `docs/fable/beta/` | the `beta` branch's own `docs/next/HANDOVER.md` and `FINISH_PLAN.md` (its old rules, replaced in `beta.md`) |

Who owns which file: `docs/fable/ownership.json`. Check with `node scripts/check-ownership.mjs who <files>`, and before handing back with `node scripts/check-ownership.mjs lane <lane> origin/fable`. A file has one owner. A change to a file you do not own is written in your notes with the exact change; the owner applies it.

## Picking up in a new chat

The user says "continue quoin" and names the agent. The new chat then does exactly this and nothing else first:

1. Read this file, then the agent's brief, then the `## State` block at the top of the agent's notes file, then the sections of `docs/fable/MESSAGES-integrator.md` addressed to the agent and to everyone.
2. `git fetch origin`, check out the agent's own branch, `git merge origin/fable` (never rebase, never force-push). Agent beta works on `fable` itself: `git checkout fable`, `git pull --rebase origin fable` before each push, and it pushes only its own files.
3. Run `node tests/lint/run.js` and `node --test tests/unit/*.test.js` to see the baseline (lint 0 findings, unit 0 failures, 5 skipped).
4. Continue at the first milestone in the brief that is not marked done in the notes. Push to the agent's own branch after every milestone. Do not wait for the integrator.
5. End every reply with the first line of `node scripts/handover-check.mjs <agent>` ("Handover signal").

Paste-ready lines:

- Trunk agent: `Continue quoin as the trunk agent (branch fable-trunk-handover). Read docs/fable/AGENTS.md, docs/fable/lanes/ui.md and the State block of docs/fable/lanes/NOTES-ui.md. Merge origin/fable, continue at the first milestone not done (U1 to U7, then docs.md D1 to D4; U7 and every change obey the two standing rules in AGENTS.md), push after each milestone, end every reply with the first line of `node scripts/handover-check.mjs trunk`, do not wait for me.`
- Writer: `Continue quoin as Writer (branch fable-writer). Read docs/fable/AGENTS.md, docs/fable/lanes/writer.md and the State block of docs/fable/lanes/NOTES-writer.md. Merge origin/fable, continue at the first milestone not done (W1 to W7), push after each milestone, end every reply with the first line of `node scripts/handover-check.mjs writer`, do not wait for me.`
- Scope: `Continue quoin as Scope (branch fable-scope). Read docs/fable/AGENTS.md, docs/fable/lanes/scope.md and the State block of docs/fable/lanes/NOTES-scope.md. Merge origin/fable, continue at the first milestone not done (S1 to S10), push after each milestone, end every reply with the first line of `node scripts/handover-check.mjs scope`, do not wait for me.`
- Review agent: `Continue quoin as the review agent (branch fable-review). Read docs/fable/AGENTS.md and docs/fable/lanes/NOTES-review.md, and the sections of docs/fable/MESSAGES-integrator.md addressed to you. Merge origin/fable, continue at the first thing in your notes not done (R1 CI loop, R3 the final check when FINAL-GATE.md exists), push after each result, end every reply with the first line of node scripts/handover-check.mjs review, do not wait for me.`
- Agent beta: `Continue quoin as agent beta, the integrator's right hand (you are the agent that built the beta branch; you now work on fable with the others). Read docs/fable/AGENTS.md, docs/fable/lanes/beta.md and the State block of docs/fable/lanes/NOTES-beta.md, and the sections of docs/fable/MESSAGES-integrator.md addressed to you. Your old beta rules about other branches and pushing are replaced by the section "Rules that replace your old ones" in beta.md. Check out fable, continue at the first milestone not done (B1, then A1, then B2 to B6), run git pull --rebase origin fable before each push, push only your own files, end every reply with the first line of node scripts/handover-check.mjs beta. If a push fails, say so and stop.`
- Integrator: `Continue quoin as the integrator. Read docs/fable/AGENTS.md, docs/fable/lanes/NOTES-integrator.md, ROADMAP.md, DECIDED.md and MANAGER.md section 6. Fetch all branches, merge what finished by the ownership rules, run lint and unit tests, regenerate the manifest, push fable, read CI, route each failure to its owner, read agent beta's second look, end every reply with the first line of node scripts/handover-check.mjs integrator.`

## Handover signal

Nothing lives only in a chat. The user wants every agent able to hand over at any moment and to say so. Three parts.

1. **The State block.** Every agent keeps a `## State` block at the top of its notes file and rewrites it at every push:

```
## State
Updated: <date> at <commit on my branch>
Milestone: <id and name> (in progress | done | blocked)
Last green commit on my branch: <hash>
Next action: <one line, specific enough to start without asking>
Blocked on: <none | what, and which owner>
Uncommitted work: <none | none (WIP: <hash> what is unfinished)>
```

`Updated` names a commit of the agent's own branch (7 or more hex characters). The State is current only while nothing outside the agent's own notes and messages files has changed after that commit, so it is rewritten after every merge of `origin/fable` too. Milestones done are marked in the brief's own table in the notes (id, commit, how it was checked). A session that must end in the middle of a task pushes the unfinished work as a commit whose subject starts `WIP:`, and `Uncommitted work` reads `none (WIP: <hash> ...)`.

2. **The check.** In the agent's own clone: `node scripts/handover-check.mjs <trunk|writer|scope|review|beta|integrator>`. It fetches (`--no-fetch` skips that) and checks: the clone is on the agent's own branch; the working tree is clean; nothing is unpushed; the State has all six fields and a real `Next action`; `Uncommitted work` starts with `none`; `Updated` names a commit in this clone and no file outside the agent's own notes and messages files changed after it (agent beta shares `fable` with the integrator, so only files beta owns count for it); every file the agent changed against `origin/fable` is in its lane (not checked for beta and the integrator, who commit to `fable`: run `check-ownership who` on your files). `--run` also runs lint and the unit tests. The first line of the output is the signal:

```
HANDOVER READY | <agent> | <branch> @ <sha> | <milestone> | next: <next action> | blocked: <blocked on> | state: <notes file>
HANDOVER NOT READY | <agent> | <branch> @ <sha> | <n> problems
```

Problems follow, one `  problem:` line each. The exit code is 0 when ready, 1 when not, 2 for an unknown agent.

3. **The report.** Every reply of every agent ends with that first line, so the user sees at a glance whether a chat can be closed. READY means a new chat given only the agent's paste-ready line (above) can continue from `origin` without asking anything. NOT READY means the agent fixes what is listed, pushes, runs the check again, and says in the reply what it cannot fix itself (a refused push, a file outside its lane that the owner must take). When the user says "hand over", the agent runs the check with `--run`, fixes what it lists, pushes, and answers with the line and one sentence: paste the start line for this agent from `docs/fable/AGENTS.md` into a new chat.

## Working with agent beta and the review agent

Agent beta built the `beta` branch alone and knows what a finished Quoin looks like, so it is the integrator's right hand: it reads, compares and rehearses, and the integrator decides. The review agent reads CI and checks the work of the others. Neither owns product code in the lanes, and neither orders anyone.

- **Questions.** To ask beta or the review agent something, write it in your own notes file under `For beta` (or `For review`) with an id such as `W-B1`, and add one line to your messages file. They answer in their own notes (beta: `NOTES-beta.md`, section `Answers`, by id; review: `NOTES-review.md`), from evidence (file and line, run id), not from memory. Nobody gives beta a task except through the integrator's `MESSAGES-integrator.md` and `lanes/beta.md`.
- **Their files.** Beta and the review agent edit no other lane's files. A change they find is written as exact text in their own notes for the owner (or the integrator) to apply. Beta never copies code from the `beta` branch into a `fable` lane: it describes the difference in `docs/fable/beta/DELTA.md` and the owner decides what to take (`DECIDED.md` has the rules for what carries over).
- **Pushing.** Beta works on `fable` itself and pushes only its own files: `docs/fable/lanes/NOTES-beta.md`, `docs/fable/MESSAGES-beta.md`, `docs/fable/beta/**`, and for assignment A1 the files listed in its row of `ownership.json`. It runs `git fetch origin` and `git pull --rebase origin fable` before each push (beta commits no merges, so the rebase is safe). The review agent pushes to `fable-review`, as the lanes do.
- **No overlap.** The review agent reads CI (R1), owns the specs it wrote and does the final check (R3, `FINAL-GATE.md`). Beta reads the diff of each merge after it lands (`Second look log` in `NOTES-beta.md`), keeps the delta ledger (B2), rehearses `fable` against `main` (B3; the `beta` branch is already merged into `main`, same tree), looks a second time at `FINAL-GATE.md` (B5) and writes the merge plan (B6). The review agent's rehearsal is the order of the lane branches into `fable`; beta's is `fable` against `beta`.
- **The integrator** reads beta's second look and the review agent's findings at the start of every loop, fixes or routes each item, and answers in `MESSAGES-integrator.md`.
- `beta` and `main` are changed by no one. Only agent beta may touch the `beta` branch, and only when the user says so in words.

## Status of each agent

Updated by the integrator at each merge. As of `fable` `0ba31c1` (2026-12-06). Last whole-suite run read, on `0ba31c1`: `ci` success (unit 2356 tests, 2349 pass, 0 fail, 7 skipped; Chromium 551 passed), `browsers` Firefox 0 failed, 468 passed, 8 skipped, WebKit 0 failed, 465 passed, 11 skipped; `openxml` success on the same head (it does not run on a push that changes no workbook code). "Handover" is the check of `scripts/handover-check.mjs` on each branch tip at the last merge; a State goes stale when its agent merges `origin/fable`, so rewrite it in the same push.

| Agent | Done and merged | In progress or next | Handover |
|---|---|---|---|
| Integrator | merges: Writer through `30f4c2f` (W9, the handover files), trunk through `7ca5733` (U8, RV9, U9, the baselines read; merge `aef2a51`), Scope through S13 (squash `1956e89`), review through `be8e870` (R7, R5b), agent beta through S14 (pushed to `fable`); `DECIDED.md` items 1 to 29; U9 built next to the ui lane's (`fileVerdict`, the Refused badge); the released-name order (S13-2) | I2 merge and I3 CI loop; the FINAL-GATE verdict in `PROGRESS.md` when the review agent's R1 on the head is in | READY |
| Trunk agent | harness lane; U1 to U9 (the ui lane built U9 before the integrator did; both are merged); D1 to D4. Merged through `7ca5733` (the 57 regenerated baselines read, one line each) | U10 (the layout and colour findings of U8) | State refreshed on 12-07; READY is checked in its own clone |
| Writer | W1 to W9 (locked and signed macro projects, oracles, rows that name their query or module), the handover files. Merged through `30f4c2f`; the later pushes through `8eab6db` are merged. W10 is done: the integrator did it (`78217b3`, rows follow Scope's names in `130ea69`) | nothing in its brief; read `MESSAGES-integrator.md` and fix the two lines of `HANDOVER-writer.md` that still say `done 10` is held | see its State block |
| Scope | S1 to S13 (S12: every fixture through six recipes; S13: 200 generated workbooks, two defects fixed). Merged through S13 (squash `1956e89`) | S15 is on `fable` (squash `130ea69`; the integrator built the same at the same time, `DECIDED.md` 30); next S16 (the integrator's matrix test against yours, the one edge, the generated workbooks) | READY at `7ce03be` |
| Review agent | R1 to R7 (RV1 to RV10; R6: every sentence read as a stranger; R7: the eight sentence requests). Merged through `be8e870` | R1 on the head, the final read | READY at `be8e870` |
| Agent beta | B1, A1, B2, B5 (two wrong rows of `FINAL-GATE.md` fixed), B4 (the select lists and tooltip compared with `main`: nothing to build), S14 (287 changes tried, 16 more caught by 17 new tests, 9 not observable) | nothing in its brief; B3 and B6 are stopped | waiting for the integrator, on `fable` |

Needs a person, and blocks no agent: case X03 of Writer's kit, only if in place is ever to be released (`DECIDED.md` items 5 and 6); the rest of the Excel sitting is closed on the finding of 2026-12-05. Everything else the user used to be asked is decided in `DECIDED.md`.

## The quality bar for every agent

The plan sets it, and nothing here lowers it. The integrator holds each lane to it at merge time and sends work back that does not meet it.

- A milestone is done only with evidence in the notes: the command or spec, its result, the commit. "Looks right" is not evidence.
- Every new test is shown to fail without the change it covers (break the code once in a scratch copy, run the test, restore). The notes say how.
- No existing test is weakened, skipped, deleted or given a looser expectation unless the brief names it or the notes record why the expectation was wrong.
- Firefox and WebKit are fixed only when a `browsers.yml` run on the branch is green for them. Until then the notes say "unverified until CI".
- No native browser controls and the MIT licence stay in the tree (standing rules above; lint T-LINT-23, `tests/unit/licence.test.js`). No code comments anywhere (lint T-LINT-1). Lint 0 findings and unit 0 failures before every push. Ownership check clean before every hand back.
- Section 10 of the plan (the definition of done) and `docs/fable/FINAL-GATE.md` are the standard for the whole project. A claim in a doc is checked against code or a test.
- Nothing about real Excel is written as true except what `docs/observations.md` records.
- Held work stays out of the tree: F3-08 (in place) and F3-09 (Excel computes) until the in-place Excel case passes in desktop Excel.
- The three section 9 style decisions are not reopened (`DECIDED.md`); a new question that the plan does not answer is written in the notes and the integrator decides from the plan.

## Integrator: how to resume

The State block is in `docs/fable/lanes/NOTES-integrator.md`, and only there. The message board for everyone is `docs/fable/MESSAGES-integrator.md`.

Next, in order:

1. Fetch. Merge the trunk agent (`fable-trunk-handover`, last merged `413fa56`, U7 complete; next D1 with the `## License` section, D2, D3, D4) at each milestone its notes mark done, and only with a whole-suite `browsers.yml` run on its head at 0 failed for Firefox and WebKit: `gh run list --branch fable-trunk-handover`, then the `##[notice]## firefox: ...` lines of the run log (job colour is not enough; the notice counts every failed spec). A docs-only diff needs `ci` and the ownership check, not a whole-suite browsers run. Merge with `--no-ff`; trunk merges `origin/fable` into its branch itself. Trunk does not regenerate `asset-manifest.json`; run `node scripts/build-manifest.mjs` after the merge and commit it. When D1 carries the License section, add the README assertion to `tests/unit/licence.test.js`.
2. Merge Writer (`fable-writer`, last merged `e50325c`; next W7). `--no-ff`.
3. Merge Scope (`fable-scope`, last squash `f675099`; next S10). `git merge --squash origin/fable-scope`, so the F3-08 and F3-09 commits stay out of `fable` history. After the squash, `git status` shows only the new files; that is the check. The squash has conflicted in `MESSAGES-scope.md`, `NOTES-scope.md` and any test file I changed on `fable` since: take Scope's `NOTES-scope.md`, keep both sections of the messages file, keep my version of a test file Scope did not touch since its last merge.
4. Merge the review lane (`fable-review`, last merged `23ccb0d`; later commits up to `8989aa0` are notes and messages). `--no-ff`; ownership is `docs/fable/lanes/NOTES-review*` and `MESSAGES-review.md` only.
5. For each merge, before committing: the ownership check on the files it changes (`git diff --cached --name-only | xargs node scripts/check-ownership.mjs who`); a file outside the lane goes back to its owner. Then lint, unit tests, `node scripts/build-manifest.mjs` when anything under `src/` or `styles/` changed, commit the manifest separately, `git fetch origin`, and `git push origin fable`. If `origin/fable` moved (the CI bot pushes visual baselines), run `git merge --no-edit origin/fable`, never `git pull --rebase` while my unpushed commits include a merge: the rebase flattens the merge and conflicts (it did on 2026-12-03).
6. Apply what the notes ask of the integrator: `src/app/**` calls, `src/batch/execute/index.js` lines, strings (`src/ui/strings.js`, `src/ui/row-words.js`). Open: the reason text of each `vba.*` code from Scope's S10 table goes into `row-words.js`.
7. CI loop: `gh run list --branch fable`; read the `browsers` summary (`##[notice]## firefox: ...`), route each failing test to the lane that owns its file (`check-ownership who`). A browsers run can be started on any branch with `workflow_dispatch` and the `spec` input; a push to `fable` that changes `src/**`, `styles/**`, `index.html` or `tests/**` starts the whole suite by itself, so do not dispatch a second one.
8. Read agent beta's `Second look log` and the review agent's findings, fix or route each, answer in `MESSAGES-integrator.md`. When D3 (`FINAL-GATE.md`) is on `fable`: R3 (review) and B5 (beta) check every row against the repo, then I write the verdict in `PROGRESS.md`.
9. The Excel sitting with Writer's kit is closed on the person's finding of 2026-12-05 (`PROGRESS.md`); only case X03 stays open. If a `RESULTS.csv` comes back, run `node scripts/read-excel-results.mjs <file>` and apply the text it prints to `docs/observations.md`, the README line and `FINAL-GATE.md`.

Persistent rules for the integrator:

- No code comments. No new branches. `beta` and `main` are not touched. Short commit-message style summaries. Commit trailers as in `OWNERSHIP.md` rule 5. End every reply with the first line of `node scripts/handover-check.mjs integrator`.
- The sub-agent tool is not used for lane work: the user's own sessions (trunk, Writer, Scope, review, beta) are the real workers, and extra agents drain the shared usage limit and fail with HTTP 429.
- Push access is the user's alone to set up (standing rule 4). If the session has no access to the repo, `add_repo` with push access and clone from there. With the repo attached, `git fetch`, `git push origin fable` and `gh` work as they are. If a push fails, I tell the user and stop pushing.
- The user's two standing rules (no native browser controls, the MIT licence) are in the section above; hold every merge to them: a diff that adds a `title`, a `<select>`, a native input type or a `confirm` fails lint, and `LICENSE` must still be there after every merge (`git ls-files LICENSE`).
- Do not decide what the plan or `DECIDED.md` already decides; decide what the plan answers, record it in `DECIDED.md`, and tell the user in one line. Questions the plan does not answer and that change what the product does go to the user.
- Keep every agent busy: when a lane's list runs out, give it the next package from `ROADMAP.md` (a bigger job with real milestones), not a wait.

Running things in a fresh container:

- Clone and install: the repo is `datakid/Quoin`; run `npm install` in the clone. Lint `node tests/lint/run.js`; unit `node --test tests/unit/*.test.js`. Baseline: 2066 tests, 2060 pass, 0 fail, 5 skipped, 1 todo. `T-WB-05` and `T-WB-09` are flaky timing tests and are not chased.
- Visual baselines (`tests/__visual__`) are made only in CI: push a commit whose message contains `[update-baselines]` to `fable`, and the `baselines` job in `ci.yml` regenerates `visual.spec.js` and `fable-visual.spec.js` and pushes "Update visual baselines from CI". That push starts no run, so the next push is the first to test them. Before pushing, find which scenes a change should move: render the scenes locally before and after the change with `--update-snapshots=all`, copy each set aside, `git checkout -- tests/__visual__`, and compare the two sets pixel by pixel (this container's fonts differ from CI's, so never compare to the committed images). Regeneration also moves a few scenes by 1 to 44 pixels of rendering noise; compare the old and new images and expect only that.
- Chromium specs: a Playwright config with `testDir` `tests`, `testMatch` `e2e/**/*.spec.js` and `a11y/**/*.spec.js`, `workers: 1`, `timeout: 60000`, `snapshotPathTemplate: '{testDir}/__visual__/{arg}{ext}'`, `baseURL` `http://localhost:<port>`, the pre-installed Chromium as `executablePath` with `--no-sandbox`, and `webServer` `node tests/e2e/server.js` with `PORT=<port>`. Keep it outside the repo. A spec that hardcodes port 5173 (`privacy.spec.js` T-PRIV-1) fails on any other port; that is not a defect.
- Firefox and WebKit run only in CI (`.github/workflows/browsers.yml`).
