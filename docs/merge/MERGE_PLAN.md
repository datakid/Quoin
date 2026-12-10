# Quoin: plan to merge v2 (`main`) into v3 (`fable`), revision 2

Revision 2 re-measures every fact and closes the gaps found against both code lines. Changes from revision 1 are marked **(new)** or **(changed)**.

## Facts, measured 2026-12-10

- `main` @ `bf555ca` is v2 (the `beta` tree plus 4 merge commits). `fable` @ `340c2d3` is v3 **(changed: was `c254d50`; 6 commits since: the writer's oracle step in `ci.yml`, Excel pack case 24, DECIDED 32, notes)**. fable is **755 ahead**, **74 behind**. Merge base `9afea2a`.
- Trial merge (`git merge-tree`): **60 files conflict**. 40 are visual baselines (`tests/__visual__`, binary, both sides changed). 20 are text: `asset-manifest.json`, `docs/decisions.md`, `src/app/main.js`, `src/app/workspace.js`, `src/core/save.js`, `src/core/vba/writeback.js`, `src/ui/grid.js`, `src/ui/strings.js`, `styles/app.css`, and 11 e2e specs (`app`, `culture`, `dirty`, `grid`, `keyboard`, `palette`, `print`, `privacy`, `refinement`, `steps-panel`, `store`).
- Other branches: `beta` is inside `main`. `fable-writer` equals `fable` (the writer's work is already in). `fable-review` and `fable-scope` add nothing to fable's tree. **`fable-trunk-handover` has 6 commits fable lacks** (U10.1 run bar edge in `styles/set.css`, `fable-final-walk.spec.js`, notes). The integrator merges it into fable before the cut, or the human lists it as left out.
- Test baselines: main **445 browser (Chromium) + 1185 unit**; fable **1556 browser (3 engines) + 2489 unit**. Union: **1797 browser + 2746 unit** (241 and 257 only on main). Main-only: 37 e2e files, 38 source/style files, `scripts/build-names.mjs`.
- Equal on both lines (checked): CSP in `_headers`, `sw.js`, `vercel.json`, manifest, the M library (545 entries: 511 full, 2 partial, 32 unsupported), `LICENSE`.

Decision: **merge main into fable, no rebase** (749+ commits would be rewritten and every conflict repeated). Switch to Option 2 (two apps) only if a kill criterion in Phase 1 fires.

## Who does what **(new)**

| Plan role | Agent | Owns |
|---|---|---|
| A, Integrator | integrator | the merge commits; `src/app/**`, `styles/app.css`, 7 of the 11 specs |
| B, Guardian | beta (and the review agent reads CI) | `scripts/guard-tests.mjs`, `docs/merge/**` except `decisions`, `asset-manifest.json`, integration specs |
| C, Finisher | trunk and docs agents | `README.md`, `docs/**`, `src/ui/strings*`, `src/ui/grid.js`, `styles/**`, `tests/a11y` (adding only) |
| Reviewers of conflict hunks | scope: `src/core/save.js`. writer: `src/core/vba/writeback.js`, and the oracle step. harness: `print`, `privacy`, `refinement` specs | second look before the merge commit is pushed |

Other lanes push only notes while Phase 1 and 2 run. If one needs a file another owns, it writes to `docs/merge/handoff.md`.

## Work branch **(changed)**

No new branch. The merge is committed on an existing branch that `ci.yml` watches (`fable` or `fable-*`): `ci.yml` runs on those only, `browsers.yml`, `openxml.yml` and `perf.yml` on `fable` only, and the baseline job on `fable` only. The human names the branch. On any other branch there is no CI and the definition of done cannot be proved.

## The contract: every feature of both lines **(new)**

Each row must be present in the result **and** work in a single workbook opened directly **and** in one opened from a set row. Proof is the named specs from the union baseline, unchanged except by Rules X2 and X3. `docs/merge/features.json` maps each group to its test titles; the Phase 3 report prints pass or fail per group.

**From main (v2):**

| # | Group | Proof (main specs) |
|---|---|---|
| 1 | Queue and run modes (Ctrl+Enter, Ctrl+Alt+Enter, Ctrl+Shift+Enter, selection and downstream), stale marking, *Run stale* | `run-modes`, `budgets` |
| 2 | Navigator: group, sort, filter chips, fuzzy search, error bead, bypass count | `navigator`, `nav-bypass`, `view-sort`, `group-cleanup` |
| 3 | Tabs and split editor | `tabs` |
| 4 | Layout, rails, top bar, presets, status line, empty-state menu | `layout`, `layout-presets`, `status-fit`, `empty-menu` |
| 5 | Steps panel: rename, duplicate, bypass, delete, move with rewiring preview, F10 stepping, cursor, history and undo | `steps-panel`, `step-cursor`, `step-delta`, `step-history`, `step-ops`, `step-preview-guard`, `step-body-reads` |
| 6 | Result dock: tabs, pin, compare, column menu, column tools, Get per result, grid views saved as steps, result head | `dock`, `dock-reveal`, `column-tools`, `result-head` |
| 7 | Dependency lists and graph | `graph` |
| 8 | Problems list and tab; Sources inventory and dialog | `problems`, `sources` |
| 9 | M completion, signature help, references | `completion`, `completion-cross` |
| 10 | Find and replace across queries and macros | `find` |
| 11 | Macro outline, VBA structure checks, call graph, definitions | `outline`, `structure`, `vba-refs` |
| 12 | Macro to query links with *Run these queries*, run plan, change summary, step diff, Changes tab | `macro-links`, `change-summary`, `changes-tab` |
| 13 | Styled select lists (different design on fable, see X2) | `select-menu`, `select-style` |
| 14 | Print preview, settings, export and download dialogs, command palette, culture | `print`, `palette`, `culture`, `privacy`, `store` |
| 15 | Acceptance story, 18 workbench baselines, performance budgets | `acceptance`, `visual`, `budgets` |

**From fable (v3):** multi-workbook sets (drop a folder, worker pool, set screen, Files list, filter, Edited marker, revert); recipes (collect, inject, replace, align, transform); Preview, Get, Export everything; `report.csv` with 17 columns; 124 reason codes; `src/batch/**`; sheet and table writers (`src/core/sheet`); writer hardening (`changes.js`, `save.js` self-check, locked and signed macro projects); drawn controls `choice.js` and `tip.js`; saved recipes and recent files; Excel kit and pack scripts; the four CI workflows; responsive layouts; MIT licence. Proof: all fable specs and units, on Chromium, Firefox and WebKit.

## Conflicts between the two lines, and the rule for each **(new)**

- **X1 Native controls.** fable's lint T-LINT-23 flags **32 sites in main's code** (13 files): 19 `title` tooltips, 13 `<select>`. main's lint flags 0 findings on fable. T-LINT-23 and its rules stay as they are: no allowance, no exception. The 32 sites are ported mechanically: `title` becomes `data-tip` with the same string; `<select>` becomes `choice.js` with the same values and callbacks. Nothing new is added.
- **X2 Select lists.** `src/ui/select-menu.js` (main's popup for the native control) goes away with the `<select>`s. `select-menu.spec.js` and `select-style.spec.js` are ported to `choice`: only the way the control is driven changes; every `expect` stays. `choice` lacks four things main's list has: F4 to open, Alt+ArrowDown picking with the list open, the `input` event, closing when the control is removed (Firefox and WebKit unmeasured). Main uses no disabled options or groups (checked). The human decides each of the four: build it, or list it as reduced.
- **X3 Specs that drive `<select>`.** 14 main spec files (33 `selectOption` calls). Only the call is replaced, with `choose(page, trigger, value)` from `helpers.js`. No expectation changes; the guard checks the assertion counts. The diff of these files goes to the human in the PR.
- **X4 Strings.** main 916 keys, fable 505, shared 359, union 1062. **29 shared keys carry different text** (for example `emptyPrompt`, `emptyFoot`, `noMacros`, `vbaInfo`, the `print*` notes). Agent C lists them with the tests that assert each wording. Where both lines' tests assert different words, the human picks the wording.
- **X5 Storage.** Three keys: `quoin.theme` (both lines), `quoin.recipes` and `quoin.recent` (fable). The README Privacy section lists exactly these. No other key, no IndexedDB, no network after load.
- **X6 Build.** main's `npm run build` runs `build-names.mjs` then the manifest; fable's runs the manifest only. The merged build runs both; `build:names` stays. `asset-manifest.json` and the names file are regenerated, never edited.
- **X7 `package.json`.** Scripts are the union (`test:browser` Chromium, `test:browsers` Firefox and WebKit, `build:names`, `docs:coverage`). `"license": "MIT"`. Same devDependencies as before.
- **X8 `Workspace` and `Workbench`.** fable's `workspace.js` (980 lines) is replaced by main's `workbench.js` (2754 lines). Same constructor `(host, session, settings, status, opts)`. fable's shell calls 11 members (`runner`, `root`, `settings`, `selectFirst`, `revertAll`, `renderRail`, `onEdit`, `item`, `grid`, `focusRail`, `applyCulture`); all 11 exist on `Workbench` (checked). So the set shell hosts `Workbench` directly. `workspace.js` is deleted only when nothing imports it. `main.js` becomes one app: fable's boot and set shell, main's top bar (Changes, Problems, run slot) and `Workbench` callbacks (`onSave`, `readoutEl`, `onProblems`).
- **X9 Dirty and download.** main has Changes and a Download dialog; fable has the Edited marker, revert, the *All files* guard and Get. They coexist in a set file: Changes lists the open file's edits, the set keeps the marker. Specs 5 and 6 prove it.
- **X10 Keyboard.** Agent C generates `docs/merge/shortcuts.md` from both lines (editor, grid, navigator, steps panel, graph, autocomplete, commands, `main.js`, set shell). Every key bound on both sides gets a `decisions.md` entry. Spec 9 covers each context pair.
- **X11 Tests that must not be "fixed".** `T-WB-01` and `T-WB-05` are timing budgets; they failed on a 1-CPU sandbox on both lines and must pass on CI at their original limits.
- **X12 Engines.** main's workbench specs ran on Chromium only. On Firefox and WebKit they are new. Each failure there is a finding for `src`, or a human decision; `testIgnore` is not widened.

## Ground rules for every agent (paste into each prompt)

**DO**
1. Work only on the work branch (above). One agent writes at a time, except in Phase 2 where agents own separate paths.
2. Use `git merge origin/main --no-ff`. Keep both histories.
3. On a conflict, **keep both features**: take the code that already exists on main or fable. Writing new code is allowed only for X1 (the port) and X8 (the join in `main.js`), and each is a `decisions.md` entry.
4. Run `npm test` and `node scripts/guard-tests.mjs` before every push. Paste their summary lines into the commit body.
5. Keep the repo's rules: no comments in code (lint checks), no remote imports, CSS from tokens only, every user-facing string in `src/ui/strings`, no native controls (T-LINT-23), no runtime dependencies, no network requests after load.
6. Record each judgement call in `docs/decisions.md`, one dated entry each.
7. Before Phase 3 merge `origin/fable` and every lane branch again; record the SHAs in `docs/merge/branches.md`.
8. Conflict hunks in a file get a second look from its owner (table above) before the push.

**DO NOT**
1. Force-push, rebase or squash. Do not delete any branch. Do not push to `main`.
2. Delete, skip or weaken a test: `.skip`, `.only`, `test.fixme`, `todo`, lower thresholds, longer timeouts, changed expectations, caught errors, removed `expect` or `assert` lines. X2 and X3 change how a control is driven, never what is expected.
3. Run `--update-snapshots`, or change files in `tests/__visual__` or `tests/fixtures/**`, without written approval from the human. If a visual test fails, stop and report it.
4. Change `src/core/limits.js` values, the CSP in `_headers` or `index.html`, or the privacy behaviour.
5. Drop a feature from either line to make a conflict go away. No "simplifying", refactoring or renaming beyond what the merge needs.
6. Add npm packages, a bundler, a framework, analytics or network calls.
7. Edit `docs/QUOIN_SPEC.md`.
8. Say something is done without pasting the passing output.
9. Delete or reword `LICENSE`, or the README `## License` section **(new: a past merge on the beta line deleted `LICENSE`)**.

## Phases (run in order)

### Phase 0: Agent B, "Guardian" (writes no `src/`)
1. Branch report to `docs/merge/branches.md` (done). Merge none of the other branches.
2. Freeze baselines **(changed)**: `playwright test --list` and the unit test names (`node --test --test-reporter=spec tests/unit/*.test.js`; the directory form fails on Node 22) on both lines into `baseline-main.txt` and `baseline-fable.txt`; assertion counts per test file; SHA-256 of every file in `tests/__visual__` and `tests/fixtures` into `frozen.json`; allowed marker lines into `markers.json`; Playwright config and lint-check counts into `config.json`. Done.
3. `scripts/guard-tests.mjs` exits non-zero on: a missing test name from the union; a new `.only`, `.skip`, `test.fixme`, `it.todo`, `{ skip`; fewer assertions in any test file than the larger baseline; a frozen file changed, removed, added, or different between the lines and not in `approved-changes.txt` (only the human edits it); a raised timeout, a removed project, wider `testIgnore`, a lost `testMatch`, fewer lint checks. Verified by negative controls. **(new) It also fails when:** a main-only or fable-only `src` file is missing or not reachable from `index.html`, `main.js` or a worker entry (an orphaned feature); a string key from either line is missing; `LICENSE` differs from main's; a storage key other than the three in X5 appears; the manifest lacks an imported file.
4. **(new)** Write `docs/merge/features.json` (group to test titles, from the contract table above).
5. Write the integration specs below in `tests/e2e/integration-v3.spec.js`. They are expected to fail until the merge is done.
6. Commit and hand over.

### Phase 1: Agent A, "Integrator"
1. `git merge origin/main --no-ff`. Resolve file by file in this order: `src/core` → `src/workers` → `src/app` → `src/ui` → `styles` → `index.html`, `sw.js`, manifest → `tests` (union only) → `docs` last. Commit after each directory group so `git bisect` works.
2. **(changed)** Hot spots: `src/app/main.js` (X8), `src/app/workspace.js`, `src/core/save.js`, `src/core/vba/writeback.js`, `src/ui/grid.js`, `src/ui/strings.js` (X4), `styles/app.css`, `docs/decisions.md` (renumber, keep every entry), `package.json` (X7), the 11 specs, the keyboard map (X10), `asset-manifest.json` (`npm run build`, never by hand).
3. **(new)** The 40 conflicting baselines and `tests/fixtures/generators/build.js`: take fable's file to finish the merge commit, and list the 40 in `docs/merge/visual-pending.md`. Keep both sets of fixture generators; fixture files stay as they are.
4. Then the X1 port. After it: `node tests/lint/run.js` must read 0 findings.
5. A single workbook opened from a set uses the full workbench: navigator, tabs, steps, dock, graph, Problems, Sources, find, completion, queue.
6. **Kill criterion (to Option 2):** stop and report if, after a full working day, **either** is true: more than 40 **text** files are still in conflict (20 at the start; the 40 baselines are resolved by the rule above), **or** `src/app` cannot host both the set shell and `Workbench` without rewriting one of them.

### Phase 2: in parallel, on separate paths
- **Agent A:** fix failing unit and e2e tests by changing `src/**` only.
- **Agent C:** `README.md`, `docs/**` (not the spec), `src/ui/strings*`, `styles/**`, `tests/a11y` (adding only). One README: main's Read and Run sections, fable's "Working with several workbooks", the license section, the three storage keys. Regenerate `docs/m-coverage.md`; the library stays at 545 entries or more. List the 29 string conflicts and `shortcuts.md`.
- **Writer:** run the oracle tests and the writer specs on the merged head; the `ci.yml` oracle step stays; CI reads `skipped 0`.
- If one agent needs a file the other owns, it files a note in `docs/merge/handoff.md`.

### Phase 3: Agent B verifies (read-only on `src/`)
1. Re-merge per rule 7. Clean checkout: `rm -rf node_modules && npm ci`.
2. Run lint, unit, Chromium, then `browsers.yml` for Firefox and WebKit **(new)**. Run the visual specs; for each failing baseline attach expected, actual and diff to `docs/merge/visual-report.md`. The human approves per file; regeneration only by the `[update-baselines]` CI job, never by an agent.
3. Fill the definition of done with pasted output and print the per-group result from `features.json`.
4. Open the PR into the host branch **(changed: or the host branch itself carries the proof)**. The human merges.

## Integration specs (Phase 0, cannot be loosened)
Use `examples/mixed.xlsm` and the existing fixtures. Every spec counts network requests after load and asserts **0**.
1. **Round-trip byte check:** open, rename a step in the steps panel, download on the fallback path, re-read. Every part except the DataMashup is byte-identical; the query text has the new name.
2. **Set to full workspace:** drop a folder of 3 fixtures; 3 Ready rows; open one. Navigator, steps panel, Problems tab, dependency graph and queue are visible and work (Ctrl+Enter shows rows). *All files* returns to the set with state kept.
3. **Run stale inside a set file:** move a step; the query and its downstream show stale; *Run stale* runs exactly those.
4. **Macro links in a set file:** the outline lists the procedures; *Run these queries* runs the resolvable refreshes in order.
5. **Recipe after single edit:** edit a query, go back, Preview an `inject` recipe; the file shows Edited; Get gives a zip whose `report.csv` has the 17 columns in order and every released workbook passes the read-back.
6. **Unsaved guard:** with edits in a set file, dropping a new set warns first.
7. **Offline:** after `npm run build`, every imported file under `src/` and `styles/` is in `asset-manifest.json`; with the network off a reload opens the app.
8. **axe:** no violations on the set screen, Result table, steps panel, Problems tab, graph, dock, find dialog, in light and dark, at 375, 768 and 1280 px **(changed: more screens and sizes)**.
9. **Keyboard:** run-mode shortcuts, Result-table shortcuts (Ctrl+A, Ctrl+C, arrows), editor completion keys and the Files list keys do not intercept each other **(changed)**.
10. **(new) Acceptance twin:** the story of main's `acceptance.spec.js` is replayed after opening the same workbook from a set row, with the same expectations.
11. **(new) Every step operation reaches the writer:** rename, duplicate, bypass, delete, move and a column-tools view step in a set file; save; re-read with the app's reader and the oracle reader; only the DataMashup differs; every query text re-parses.
12. **(new) Tabs, split editor, dock pin and compare, find and replace, Sources and completion** each run once inside a set file, then a recipe Preview on the same set still works.
13. **(new) Drawn lists:** each of the 13 former `<select>` sites opens, picks by keyboard and by pointer, and gives the value and callback main's select gave.

## Definition of done (every box needs pasted proof)
- [ ] The work branch contains every commit of `main` @ `bf555ca` and `fable` @ `340c2d3` (and later pushes). Proof: `git merge-base --is-ancestor` passes for both.
- [ ] `npm ci && npm test` is green on a clean checkout; lint reads **0 findings** including T-LINT-23; CI and `browsers.yml` are green with 0 failed on Chromium, Firefox and WebKit.
- [ ] `node scripts/guard-tests.mjs` exits 0. Browser tests ≥ 1797 + the new specs; unit tests ≥ 2746. CI unit run reads `skipped 0`.
- [ ] All 13 integration specs pass. Nothing skipped.
- [ ] `features.json`: every group of the contract table passes, in a direct open and in a set file.
- [ ] Visual baselines unchanged, or every change is in `approved-changes.txt` by the human.
- [ ] 0 network requests after load. The CSP is unchanged. The only storage keys are `quoin.theme`, `quoin.recipes`, `quoin.recent`, written into the README Privacy section.
- [ ] One README covering every feature of both lines, with the License section. `LICENSE` byte-identical to main's. `docs/decisions.md` lists every judgement call. `docs/merge/branches.md` reports the other branches.
- [ ] No new dependencies. `package.json` scripts are the union.
- [ ] The PR body lists any feature reduced in any way (including the X2 items the human chose not to build). The list must be empty to merge, or each line is signed by the human.

## Only the human can do these
1. Name the work branch (no new branch).
2. Decide `fable-trunk-handover` (6 commits): merge before the cut, or list as left out.
3. Decide the four select behaviours `choice` lacks (X2).
4. Pick the wording where both lines' tests assert different text (X4).
5. Approve baselines per file (`approved-changes.txt`).
6. Tag `main` as `v2-final` and `fable` as `v3-pre-merge`; after the PR, fast-forward `main` to the result or make it the default branch.
7. Run the Excel pack (`docs/fable/excel-pack`) and the `docs/observations.md` checks in real Excel on the merged build: an edited `.xlsm`, a set output after inject, a step moved in the workbench then refreshed, a macro-link refresh.
8. Deploy to a preview URL, try `examples/mixed.xlsm` and a folder, then promote.
