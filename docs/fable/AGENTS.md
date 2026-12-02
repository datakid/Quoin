# Agents: who is who, where each plan is, how to pick up

Written 2026-11-28 by the integrator. This is the first file a new chat reads. It is kept current at every merge. If it disagrees with an older handover file, this file wins.

Repo: `datakid/Quoin` (renamed from `power-query-manager`; GitHub redirects the old name). Trunk is branch `fable`. `beta` and `main` are never touched. No new branches. A token is never written into a file, a commit or memory; if a push needs access, ask the user to attach the repo to the session.

## Standing rules from the user

These are the user's own words turned into rules. They bind every agent and every milestone. Details and the tests are in `DECIDED.md`.

1. **No native browser controls (item 20, 2026-12-01).** Everything the person sees and touches is drawn by our own CSS. No `<select>`, `<progress>`, `<meter>`, `<datalist>`, date, time, colour or range inputs, `showPicker`, `alert`, `confirm`, `prompt`, and no `title` attribute as a tooltip (use `data-tip`, shown by our tooltip from I5). Buttons, text, search, number, checkbox and radio inputs, `textarea`, `details` and `dialog` may stay as elements for keyboard and screen reader behaviour only when `appearance: none` and every state is drawn from `styles/tokens.css`; scroll bars use `scrollbar-width` and `scrollbar-color`. A replacement widget follows the WAI-ARIA Authoring Practices pattern. Only what the browser or the OS owns stays: the file chooser behind `type="file"`, `beforeunload`, download and permission prompts, the print dialog. Lint T-LINT-23 fails on a new site, so do not add one; the 15 old sites are listed in `NATIVE_CONTROL_DEBT` and go to zero in U7 and I5.
2. **MIT licence like the main version (item 21, 2026-12-01).** `LICENSE` (copied byte for byte from `beta`) and `"license": "MIT"` in `package.json` stay in the tree; the README ends with a `## License` section (D1). Never delete or reword the file. Fonts keep their own licences in `public/fonts/`.
3. **The earlier rules:** no code comments, no new branches, `beta` and `main` untouched, a GitHub token never written anywhere, quality over speed.

## The four agents

| Agent | Branch | Lanes | The plan (brief) | State (notes) | History only |
|---|---|---|---|---|---|
| Integrator (Claude on `fable`) | `fable` | everything not listed for a lane | `docs/fable/ROADMAP.md`, `docs/fable/DECIDED.md`, `docs/fable/MANAGER.md` section 6, `docs/fable/OWNERSHIP.md` | the status table below, `docs/fable/PROGRESS.md` | `docs/fable/HANDOVER.md` |
| Trunk agent | `fable-trunk-handover` | `harness` (finished), `ui`, `docs` | `docs/fable/lanes/ui.md` (U1 to U7), then `docs/fable/lanes/docs.md` (D1 to D4) | `docs/fable/lanes/NOTES-ui.md`, `NOTES-docs.md`, `NOTES-harness.md` | `docs/fable/handover/HANDOVER.md`, `MESSAGES-trunk.md` |
| Writer | `fable-writer` | `writer` | `docs/fable/lanes/writer.md` (W1 to W6) | `docs/fable/lanes/NOTES-writer.md`, `PROGRESS-writer.md`, `MESSAGES-writer.md` | `docs/fable/HANDOVER-writer.md` |
| Scope | `fable-scope` | `scope` | `docs/fable/lanes/scope.md` (S1 to S8) | `docs/fable/lanes/NOTES-scope.md`, `PROGRESS-scope.md`, `MESSAGES-scope.md` | `docs/fable/HANDOVER-scope.md`, `REMAINING-WORK-scope.md` |

Who owns which file: `docs/fable/ownership.json`. Check with `node scripts/check-ownership.mjs who <files>`, and before handing back with `node scripts/check-ownership.mjs lane <lane> origin/fable`. A file has one owner. A change to a file you do not own is written in your notes with the exact change; the owner applies it.

## Picking up in a new chat

The user says "continue quoin" and names the agent. The new chat then does exactly this and nothing else first:

1. Read this file, then the agent's brief, then the `## State` block at the top of the agent's notes file.
2. `git fetch origin`, check out the agent's own branch, `git merge origin/fable` (never rebase, never force-push).
3. Run `node tests/lint/run.js` and `node --test tests/unit/*.test.js` to see the baseline (lint 0 findings, unit 0 failures, 5 skipped).
4. Continue at the first milestone in the brief that is not marked done in the notes. Push to the agent's own branch after every milestone. Do not wait for the integrator.

Paste-ready lines:

- Trunk agent: `Continue quoin as the trunk agent (branch fable-trunk-handover). Read docs/fable/AGENTS.md, docs/fable/lanes/ui.md and the State block of docs/fable/lanes/NOTES-ui.md. Merge origin/fable, continue at the first milestone not done (U1 to U7, then docs.md D1 to D4; U7 and every change obey the two standing rules in AGENTS.md), push after each milestone, do not wait for me.`
- Writer: `Continue quoin as Writer (branch fable-writer). Read docs/fable/AGENTS.md, docs/fable/lanes/writer.md and the State block of docs/fable/lanes/NOTES-writer.md. Merge origin/fable, continue at the first milestone not done (W1 to W6), push after each milestone, do not wait for me.`
- Scope: `Continue quoin as Scope (branch fable-scope). Read docs/fable/AGENTS.md, docs/fable/lanes/scope.md and the State block of docs/fable/lanes/NOTES-scope.md. Merge origin/fable, continue at the first milestone not done (S1 to S8), push after each milestone, do not wait for me.`
- Integrator: `Continue quoin as the integrator. Read docs/fable/AGENTS.md, ROADMAP.md, DECIDED.md and MANAGER.md section 6. Fetch all branches, merge what finished by the ownership rules, run lint and unit tests, regenerate the manifest, push fable, read CI, route each failure to its owner.`

## Handover at any moment

Nothing lives only in a chat. Every agent keeps a `## State` block at the top of its notes file and rewrites it at every push:

```
## State
Updated: <date> at <commit on my branch>
Milestone: <id and name> (in progress | done | blocked)
Last green commit on my branch: <hash>
Next action: <one line, specific enough to start without asking>
Blocked on: <none | what, and which owner>
Uncommitted work: <none | path of the saved patch>
```

Milestones done are marked in the brief's own table in the notes (id, commit, how it was checked). If a session ends in the middle of a task, the unfinished work is committed to the agent's branch as a commit whose subject starts `WIP:`, so the next chat finds it in `git log` and in `Uncommitted work`.

## Status of each agent

Updated by the integrator at each merge. As of `fable` `7816865` (2026-12-01); this file is in the commit after it.

| Agent | Done and merged | In progress or next | Waiting on |
|---|---|---|---|
| Integrator | merges of Writer through W3 (`6885f90`), Scope through S8 (`376db4e`, squashed), trunk through U6 (`d65e9e6`, merged `f57f1fb`), earlier Writer `8dc0644`, Scope `1ab7281`; strings for every code in Scope's table (detail placeholders, `reasonWords`); one `cancelled` row per unit; file-name length fixes; the `loadMashup` guard; the scale spec for the D2 default; `DECIDED.md` items 1 to 21; lint T-LINT-23 and the licence (`7816865`, `61786ff`); R1 and R2 written (50-file Transform and its failures, not yet committed); ownership, roadmap, this file | I5 (the native-control pieces I own: tooltip, select replacement, restyled inputs, `fable-native-controls.spec.js`), R3 and R4 (my two Scope-requested specs), trunk's U6.1, U7 and D1 to D4, Writer W4 to W6 as they land; CI loop; the I4 check of `FINAL-GATE.md` once D3 exists | none; D3 (`FINAL-GATE.md`) is the next thing I check |
| Trunk agent | harness lane; U1 and U2 (`1547515`); U3, U4, U5 (`da32272`); U6 and the `NOTES-ui.md` State block and rows for U1 to U6 (`f57f1fb`, from `d65e9e6`: `ci` only the two integrator-owned visual and scale items, `browsers` Firefox and WebKit 0 failed once the scale spec was fixed) | U6.1 (`DECIDED.md` item 19), U7 (no native controls, item 20), then D1 to D4 (D3 `FINAL-GATE.md` unblocks my I4 check) | nothing (last push 2026-11-30 04:27) |
| Writer | queue items 1 to 5; W1 kit and results reader (`9be5a03`); W2 seeded writer sequences (`f8c3d19`); W3 hostile inputs (`caade0f`); all merged | the second pack's zip (`DECIDED.md` item 13), W4 (S1 is on `fable`), W5, W6; two Excel cases from Scope for the packs; tighten `pq-hostile.test.js` after item 18 (see `lanes/writer.md`) | nothing |
| Scope | S1 to S8, all merged (S8 squash `376db4e`); a notes-only commit `e6af337` (the beta golden also holds for `v0.6.0-beta`) is still to squash | nothing in the brief; the integrator owns R1 to R4, the four specs S8 asked for | nothing |

Needs a person, and blocks no agent: the Excel sitting with Writer's kit (`DECIDED.md` item 5). Everything else the user used to be asked is decided in `DECIDED.md`.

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

## Integrator: how to resume (state as of `fable` `e6e618d`, 2026-11-30)

State block:

```
Updated: 2026-12-02 at eaea218, plus the notes commit that follows it
Milestone: I2 merge each push, I3 CI loop (in progress, no end date); I5 no native browser controls, my part: done and green on eaea218; I6 licence done except D1 (the README section); R1 to R4 done and green (R1 and R2 `e5673b5`, R3 and R4 `c639259`); Scope's squash `407931d`; S9 sent to Scope
Last green commit on my branch: eaea218 (`ci` success, `browsers`: Firefox 0 failed, 420 passed, 4 skipped; WebKit 0 failed, 418 passed, 6 skipped). The visual baselines regenerated by CI in `be2baa8` passed on it. `openxml` was not triggered (no engine file changed); its last run, on `5a5ec57`, was a success. Locally: lint 0 findings, unit 2023 tests, 2017 pass, 0 fail, 5 skipped, 1 todo
Next action: merge trunk when it pushes (D1 `93801c7` is on its branch with the README rewritten, claims spot-checked by me, but without the `## License` section: merge it together with the push that adds the section, then add the README line to `tests/unit/licence.test.js`; then U6.1, U7, D2 to D4); merge Writer when it pushes (W4 to W6); merge Scope's S9 notes; extend `fable-native-controls.spec.js` with the whole-app sweep (no `title` on a loaded grid, no `progress`) when U7 lands and delete `NATIVE_CONTROL_DEBT`. Trunk's last push 2026-12-01 21:05 (76af3e8), Writer's 2026-11-29 05:17 (6885f90), Scope's 2026-12-02 05:25 (63bc472). `beta` has moved on without `fable` (68 commits at 2026-11-30 12:03); leave it alone
Blocked on: none
Uncommitted work: none
```


Next, in order:

1. Fetch. Merge the trunk agent (`fable-trunk-handover`, last merged `d65e9e6`, U1 to U6; next U6.1, U7, D1 to D4) at each milestone its notes mark done, and only with a whole-suite `browsers.yml` run on its head at 0 failed for Firefox and WebKit: `gh run list --branch fable-trunk-handover`, then the `##[notice]## firefox: ...` lines of the run log. U1 was proven that way (run 46229930342: Firefox 0 failed, 387 passed; WebKit 0 failed, 386 passed). Next from trunk: the aria-pressed job (item 19), then D1 to D4 (merge at each of D1, D2, D3, D4 once its row is in `NOTES-docs.md`; a docs-only diff needs `ci` and the ownership check, not a whole-suite browsers run). Merge with `--no-ff`; trunk merges `origin/fable` into its branch itself, so the merge is clean. Trunk does not regenerate `asset-manifest.json`; run `node scripts/build-manifest.mjs` after the merge and commit it.
2. Merge Writer (`fable-writer`, last merged `6885f90`): the second pack's zip, W4 to W6. Merge with `--no-ff`.
3. Merge Scope (`fable-scope`, last merged `5eee963` as the S8 squash `376db4e`; the notes-only `e6af337` is next). Merge with `git merge --squash origin/fable-scope`, so the F3-08 and F3-09 commits (everything up to `a73dd99` on that branch) stay out of `fable` history. After the squash, `git status` shows only the new files; that is the check. The squash has conflicted in `MESSAGES-scope.md`, `NOTES-scope.md` and any test file I changed on `fable` since: take Scope's `NOTES-scope.md`, keep both sections of the messages file, keep my version of a test file Scope did not touch since its last merge.
4. For each merge, before committing: ownership check on the commits (`node scripts/check-ownership.mjs who $(git log --no-merges --name-only --format= fable..origin/<branch> | sort -u)`); a file outside the lane goes back to its owner. Then lint, unit tests, `node scripts/build-manifest.mjs` when anything under `src/` or `styles/` changed, commit the manifest, `git fetch`, `git push origin fable`. Never rebase over a merge commit.
5. Apply what the notes ask of the integrator: `src/app/**` calls, `src/batch/execute/index.js` lines, strings (`src/ui/strings.js`). Writer's W5 and Scope's S6 and S7 carry the final lists. Done: every string in Scope's S5 table. Open: nothing for the integrator until S6 lands (then the report shows `output.nameTaken` on a `changed` row and the string is already there).
6. CI loop: `gh run list --branch fable`; read the `browsers` summary (`##[notice]## firefox: ...`), route each failing test to the lane that owns its file (`check-ownership who`). A browsers run can be started on any branch with `workflow_dispatch` and the `spec` input.
7. When D3 (`FINAL-GATE.md`) is on `fable`, check every row against the repo and write the verdict in `PROGRESS.md`. The check is better done by something that did not write the code.
8. The only item that needs a person: the Excel sitting with Writer's kit. When `RESULTS.csv` comes back, run `node scripts/read-excel-results.mjs <file>` and apply the text it prints to `docs/observations.md`, the README line and `FINAL-GATE.md`.

Persistent rules for the integrator:

- No code comments. No new branches. `beta` and `main` are not touched. Short commit-message style summaries. Commit trailers as in `OWNERSHIP.md` rule 5.
- The sub-agent tool is not used for lane work: the user's own three sessions are the real workers, and extra agents drain the shared usage limit and fail with HTTP 429.
- A GitHub token is never written anywhere. If the session has no access to the repo, ask for it to be attached (`add_repo`, push access) and clone from there. With the repo attached, `git fetch`, `git push origin fable` and `gh` work with no token in the command.
- The user's two standing rules (no native browser controls, the MIT licence) are in the section above; hold every merge to them: a diff that adds a `title`, a `<select>`, a native input type or a `confirm` fails lint, and `LICENSE` must still be there after every merge (`git ls-files LICENSE`).
- Do not decide what the plan or `DECIDED.md` already decides; decide what the plan answers, record it in `DECIDED.md`, and tell the user in one line. Questions the plan does not answer and that change what the product does go to the user.
- Keep every agent busy: when a lane's list runs out, give it the next package from `ROADMAP.md` (a bigger job with real milestones), not a wait.

Running things in a fresh container:

- Clone and install: the repo is `datakid/Quoin`; run `npm install` in the clone. Lint `node tests/lint/run.js`; unit `node --test tests/unit/*.test.js`. Baseline: 1986 tests, 1980 pass, 0 fail, 5 skipped, 1 todo. `T-WB-05` and `T-WB-09` are flaky timing tests and are not chased.
- Visual baselines (`tests/__visual__`) are made only in CI: push a commit whose message contains `[update-baselines]` to `fable`, and the `baselines` job in `ci.yml` regenerates `visual.spec.js` and `fable-visual.spec.js` and pushes "Update visual baselines from CI". That push starts no run, so the next push is the first to test them. Before pushing, find which scenes a change should move: render the scenes locally before and after the change with `--update-snapshots=all`, copy each set aside, `git checkout -- tests/__visual__`, and compare the two sets pixel by pixel (this container's fonts differ from CI's, so never compare to the committed images). Regeneration also moves a few scenes by 1 to 44 pixels of rendering noise; compare the old and new images and expect only that.
- Chromium specs: a Playwright config with `testDir` `tests`, `testMatch` `e2e/**/*.spec.js` and `a11y/**/*.spec.js`, `workers: 1`, `timeout: 60000`, `snapshotPathTemplate: '{testDir}/__visual__/{arg}{ext}'`, `baseURL` `http://localhost:<port>`, the pre-installed Chromium as `executablePath` with `--no-sandbox`, and `webServer` `node tests/e2e/server.js` with `PORT=<port>`. Keep it outside the repo. A spec that hardcodes port 5173 (`privacy.spec.js` T-PRIV-1) fails on any other port; that is not a defect.
- Firefox and WebKit run only in CI (`.github/workflows/browsers.yml`).
