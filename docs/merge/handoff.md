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
