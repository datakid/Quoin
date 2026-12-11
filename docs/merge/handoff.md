# Handoff, beta (Guardian) to integrator, docs, writer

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

Superseded (2026-12-11, Writer chat): the merge of `main` on `fable` was finished first by the integrator. The parallel merge that this chat pushed to `fable-review` (c4e34c8 to 891cdc1) is replaced here by the tree of `fable`, so a later merge of `fable-review` into `fable` changes nothing. Nobody should take anything from those commits except as read-only history.
