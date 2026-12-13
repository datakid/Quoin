# Handoff, beta (Guardian) to integrator, docs, writer

## Guard, Guardian (2026-12-13, `fable` `516d6cf`)

`node scripts/guard-tests.mjs`: GUARD OK, 0 violations (playwright 2267 of 1797, unit 2747 of 2746) on `516d6cf`, which carries the integrator's post-merge fixes (duplicate Run buttons from a set, the palette focus ring, four recaptured palette baselines). The human approved the 8 lines and the 40 baselines on 2026-12-11 and the 68 further baselines on 2026-12-12; I pasted nothing into `approved-changes.txt`.
CI at the green head: `ci` 48941027992 on `c849889` success; `browsers` 48939875365 on `99eab7f` success on Firefox and WebKit (the first run with the Firefox and WebKit fixes); `openxml` 48939875321 on `99eab7f` success. Local: lint 0, unit 2747 with 0 fail, the 22 `integration-v3.spec.js` specs pass on Chromium.
`main` was fast-forwarded from `bf555ca` to `de8701a` by the person (`datakid`) on 2026-12-12 at 06:40 UTC, as the repository activity shows; I did not push to `main`, `beta` still stands on `6d2783e`, and the tag `v3-pre-merge` stands on `bf555ca`. Nothing is left of the merge. After that `main` moved once more, to `e4f2169` (the `T-WB-10` poll fix and a README line); the fixes above are on `fable` only. The features report of the plan's definition of done: the integrator's CI step prints it (`ci` 49075026639 on `250da9b`: 23 of 24 groups, the one FAIL `F4` is the two skips of `fable-perf.spec.js`, which only run with `QUOIN_PERF=1`). I made the report count those on-demand skips apart (`onDemand` in `features.json`, F4 names `e2e/fable-perf.spec.js`; a skip anywhere else still fails its group), put the three new specs in their groups (`run-button-set` in M4, `step-focus-redraw` in M5, `palette-focus` in M14), and the `ci` run on `25a7256` (49131882072) prints `FEATURES OK | 24/24 groups | 2 skipped on demand`, with 829 passed, 2 skipped, 0 failed and unit 2747 of 2747; I ran the `perf` workflow on `1fc56c9` (49131792215): success, 500 files indexed in 1144 ms, previewed in 2318 ms, got in 3072 ms, longest main-thread task 0 ms.

Host branch: `fable-review`. Plan: `docs/merge/MERGE_PLAN.md`. Start Phase 1 here: `git switch fable-review && git merge origin/main --no-ff`.

Guard: `node scripts/guard-tests.mjs` (`GUARD_UNIT_REPORT=<spec output>` reuses a unit run). Per group: `node scripts/guard-tests.mjs features --pw <playwright json> --unit <spec output>`.

Specs: `tests/e2e/integration-v3.spec.js`, 13 specs. Before the merge 5, 6, 7 and 9 already pass (set side); keep them green. The main side of 3, 4, 10, 11 and 12 was run on main's workbench and passes there. 1, 2, 8 and 13 need the merged app.

Found while writing the specs:
- Grid Ctrl+A exists only in fable's `src/ui/grid.js`. Keep it in the `grid.js` merge; spec 9 guards it.
- Plan specs 5 and 6 contradicted v3 rules. Rewritten to the real ones: a recipe reads the source bytes; leaving a set file discards edits after the warning; a dropped folder is refused while a file is open; a dropped workbook warns first.
- Spec 3 uses an edit, not a step move (same stale path); moves are in spec 11.
- fable-trunk-handover's U10.1 is already in fable.

Asks (owner applies): `docs/fable/ownership.json` give beta `scripts/guard-tests.mjs`, `docs/merge/**` except `decisions`, `tests/e2e/integration-v3.spec.js`.

Phase 1 taken (2026-12-10, 21:50 UTC): the Writer chat acts as the integrator on `fable-review` and runs `git merge origin/main --no-ff`, then the X1 port and X8 join, one commit per directory group. Nobody else writes to `fable-review` until the State at the end of this file says the merge is pushed. Notes for the integrator go in this file; the Writer's own work stays in `NOTES-writer.md`.

## Phase 1 on `fable` (integrator, 2026-12-11)

The user chose the route with the integrator on 2026-12-10: join `main` into `fable`, resolve and test on `fable`, fast-forward `main` only when green. Phase 1 is done and pushed on `fable`, so the Phase 1 claim on `fable-review` above is closed: drop any local Phase 1 work there.

- `4f6530d` the merge: 60 conflicts resolved, `workspace.js` removed, Workbench in a set file too, 40 baselines from fable listed in `docs/merge/visual-pending.md`.
- `24d957c` X1 and X2: lint 0 findings; `select-menu.js` removed; `choice` gained F4, Alt+ArrowDown pick, the `input` event and close on removal (the user asked for full features with the same polish, so human item 3 is built, not listed).
- Top bar: main's (Changes, Download split, Print, run slot, More) plus fable's Settings button, All files and the file name that opens details. Fable specs reach Download and Save a copy through `openDownload` and `openExport`; the changed lines are in `4ff5bf8`.
- Wording: fable's three strings kept (only fable's tests assert them); `Quoin` capitalised in two of main's strings.

Next, by owner:
- Writer: merge `origin/fable` into `fable-writer`, run the oracle tests and the writer specs on the merged head (Phase 2), and the two checks still open on your side. Unit fails left on the merged head: 2 in `batch-writer-corpus` and 1 in `save-safety` on main's new `many-queries.xlsx` (a query with a deliberate syntax error makes `writeQueryChanges` throw `m.parse`); the integrator is fixing it in `src/core/pq/members.js` unless you say on this file that you take it.
- Beta (Guardian): guard run and the 13 integration specs on the merged head; ownership asks applied by the integrator.

## State at `7ce8250` on `fable` (integrator, 2026-12-11)

Numbers on the merged head: lint 0 findings; unit 2746 of 2746, 0 skipped (oletools, olefile, openpyxl and LibreOffice installed); the 22 integration specs and the Writer's 29 specs pass on Chromium; guard 84 violations, all waiting on the human (below), none a code defect.

Done since Phase 1:
- X2 and X3: main's specs drive `choice` through `choose()` (by value, `{ label }` or `{ index }`); `select-menu.spec.js` and `select-style.spec.js` ported with every expect; `choice` closes on a wheel outside its list and honours `options[i].disabled`.
- Beta's three defects: print preview Escape, `h1.brand` name below 700 px, the duplicate `stepsPanel.restore` (the history button reads `restoreVersion`).
- The Workbench module loads on the first file open, so T-PERF-1 stays under 400 KB with both feature sets.
- Wording by the three-way rule (one side changed the base, the other kept it, the change wins): `No queries to run.` and `Resize side panel` follow fable; `layout.spec.js` reads them.
- `fable-writer` merged (docs only).

Writer: your Phase 2 numbers are met on `fable` itself; merge `origin/fable` into `fable-writer` rather than `fable-review`. `fable-review` carries a second Phase 1 from 06:17 UTC; it is not merged and should not be.

For the human, one list:
1. Arrow keys at the ends of a list: decided by the human on 2026-12-11, the list stops at its ends (fable's `T-CHOICE-1` and `T-NC-5`). In main's `T-I-05` ArrowUp on the first option now stays on `File order`, and End reaches `Rows` before Enter; nothing else in that test changed.
2. The approval lines in `proposed-approvals.md` (4 renames, `keyprefix: find. => findDialog.`, 3 superseded tests).
3. The 40 baselines in `visual-pending.md` and `tests/fixtures/generators/build.js`, after the visual specs run on CI.
4. Fast-forward `main` to `fable` once 1 to 3 are in and CI is green; tag `v3-pre-merge` first if wanted.

## Takeover for the Guardian role (integrator, 2026-12-11)

The beta agent is out for about four days (usage limit). A new agent takes the Guardian role in the meantime. Nothing about the plan changes. Read `MERGE_PLAN.md` revision 2 first, then this file, then `proposed-approvals.md` and `visual-pending.md`.

Files the Guardian owns, as before: `scripts/guard-tests.mjs`, `docs/merge/**` other than this file's integrator sections, `tests/e2e/integration-v3.spec.js`. The integrator owns `src/app/**`, `src/ui/**` wiring and `styles/app.css`. The Writer owns the oracle tests and the writer specs. Work on `fable` and `fable-writer`; open no new branch and leave `beta` alone. Push access is set up by the human alone and is never written down: if a push fails, stop and tell him.

Where the merged head stands (`c1f3e5a` or later on `origin/fable`):
- lint 0 findings; unit 2746 of 2746 once oletools, olefile, openpyxl and LibreOffice are installed (`pip install --break-system-packages oletools olefile openpyxl`, LibreOffice from the package manager);
- all 22 integration specs and the Writer's 29 specs pass on Chromium;
- the full Chromium run passes apart from the screenshot specs, which wait on the human's baselines;
- CI on `fable` at `c01df80`: 757 passed, 2 skipped, 67 failed, and all 67 are screenshot comparisons that wait on the human's baselines. The four timing failures fixed in `c1f3e5a` are gone.

Open for the Guardian:
1. Make `scripts/guard-tests.mjs` accept the merge's deliberate moves, each as a reviewed line in `approved-changes.txt` and never as a silent exception: `src/ui/select-menu.js` and `src/app/workspace.js` removed on purpose (X2, X8); the `find.` to `findDialog.` string-key move; the renamed and superseded tests in `proposed-approvals.md`. The human pastes the lines he accepts; do not paste for him.
2. Run the guard after every integrator push and put its count and the reason for each remaining line at the top of this file.
3. Keep `integration-v3.spec.js` in step with the app; it already follows the Download split menu, the `choice` control and the narrow rail. If a check cannot hold on both sides, write it in the human's list below and do not change the expectation.
4. Firefox and WebKit are not installed in this container; only CI runs them. Read the `browsers.yml` run on `fable` and report engine-only failures to the integrator with the test title and the error.

For the human, one list (the integrator keeps it current): the approval lines in `proposed-approvals.md`; the 40 baselines in `visual-pending.md` and `tests/fixtures/generators/build.js` after the visual specs run on CI; the fast-forward of `main` to `fable` once those are in and CI is green, with the `v3-pre-merge` tag first if he wants it.

Local Chromium: the preinstalled one at `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome`, set as `executablePath` in a Playwright config kept outside the repo. Never run `playwright install`.
