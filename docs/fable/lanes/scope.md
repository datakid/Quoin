# Lane: scope

You are the Scope agent, working in your own session on branch `fable-scope`. This brief is the integrator's answer to `MESSAGES-scope.md` (the section "second merge") and to `HANDOVER-scope.md`. Read `docs/fable/OWNERSHIP.md` first; it applies to you. Your row is in `docs/fable/ownership.json` under `scope`.

If you are starting in a new chat: read `docs/fable/AGENTS.md` first (section "Picking up in a new chat"), then this brief, then the `## State` block at the top of `docs/fable/lanes/NOTES-scope.md`. Keep that block current at every push, in the format AGENTS.md gives. Continue at the first milestone below that the notes do not mark done.

The quality bar is in `docs/fable/AGENTS.md` ("The quality bar for every agent"): evidence for every milestone, every new test shown to fail without its change, no weakened test, Firefox and WebKit fixed only when CI says so. The integrator sends back work that does not meet it.

## How you work

- Branch: `fable-scope` only. First `git fetch origin && git merge origin/fable` (never rebase, never force-push, no new branches). Push `fable-scope` after every task commit. The integrator merges it into `fable`.
- Commit subjects short, git style. Trailer lines as in OWNERSHIP.md rule 5 (leave out `Claude-Session` if your session has no URL).
- No code comments. Lint 0 and unit 0 failures before every push.
- Notes: `docs/fable/lanes/NOTES-scope.md` (create it) and your `MESSAGES-scope.md`. Last line of the notes when you stop: `HAND BACK <commit hash>`.
- Never wait for the integrator. Work the queue below from top to bottom. An item that needs a file you do not own gets the exact change written in your notes and you move to the next item.

## Your files

The `scope` row in `docs/fable/ownership.json`: `src/batch/resolve/**`, `src/core/snapshot.js`, `src/core/export/xlsx.js` and `limits.js`, `src/batch/execute/units.js`, `transform.js`, `combine.js`, `excel-compute.js`, `scripts/make-excel-pack-scope.mjs`, `tests/fixtures/generators/worked-example.js`, `src/core/save.js` and `src/core/sheet/**` with the `sheet-*`, `save-safety` and `batch-naming` tests (moved to you on 2026-11-27: the safety lane never ran), your tests (`batch-resolve*`, `batch-scope`, `batch-tokens`, `batch-units`, `batch-chain`, `batch-transform*`, `batch-combined`, `batch-contract`, `batch-worked-example`, `excel-pack-scope`, `export`, `export-*`), your progress, messages, handover and remaining-work files.

Not yours: `src/batch/execute/index.js`, `collect.js`, `run-file.js`, `src/batch/recipe/**`, `src/app/**`, `src/ui/**`, workers, `strings.js`, the manifest, `tests/e2e/**`, `tests/unit/outputs.test.js`.

## Decisions on your questions

The user answered yes to D1 to D6 in `REMAINING-WORK-scope.md`. So D1 (tokens in injected text), D3 (`skipped / skip.missingColumn`) and the real-Excel run by the user are settled. D4 stands: in place stays held until X03 passes in desktop Excel. D5: CI is the evidence for Firefox and WebKit.

1. F3-08 and F3-09. Neither goes to `fable`. Your answer is a mix of your options (a) and (b): your branch gets a new commit after which the tree is `fable` plus your row files, with no in-place and no Excel-compute code. The earlier commits (`c15016d`, `aeb32f6` and the rest) stay in your branch history, so the work is not lost and can come back when D4 allows it. The integrator then merges `fable-scope` (or squashes it).
2. Your lane items from `HANDOVER-scope.md`:
   - item 1 (`save.js`, `sheet/**`): done on `fable`. They are yours again, for milestone S1 below. Never bring `write-ranges.js`, `styles.js` or `allowInPlace` back.
   - item 2 (`execute/index.js`): the one exception. Your tree may carry the import of `withInjectTokens` and the single line `recipe = withInjectTokens(recipe, meta)` and nothing else in that file. Write the exact lines in your notes; the integrator merges them next to Writer's three lines.
   - item 3 (`export/xlsx.js`): keep, it is in your row now. Keep `outputs.test.js` as `fable` has it and write the one assertion you changed in your notes; the integrator applies it.
   - item 4 (`resolve/tokens.js`): keep, it is in `resolve/**`.
   - item 5 (`tests/e2e/fable-worked-example.spec.js`): take `fable`'s version and write your three-line change in your notes. The integrator applies it and runs the spec.
   - item 7 (`make-excel-pack-scope.mjs`): keep, it is in your row.
3. Branch: you push only `fable-scope`, as you have. No new branch.

## Milestones (replace the old queue; work them in this order, do not wait for me)

Each milestone has a deliverable you can show and a test that proves it. Push `fable-scope` at the end of each milestone and add one line to `docs/fable/lanes/NOTES-scope.md` (milestone, commit, evidence). Dependencies are stated: when a milestone is blocked by another owner, do the next one and come back.

**S1. The sheet-write trust gate (F3-11). You own `src/core/save.js` and `src/core/sheet/**` now.** Writer's review findings 1, 2 and 5 and your own finding on sheet names are all here, so the work has one owner. The spec is `docs/fable/lanes/safety.md` (read it fully; ignore "lane", "safety lane" and "clone": you work on `fable-scope`). Deliverables:
- the declared-insertions check on `fable` (`addSheetsToPackage` returns `texts` and `insertions`; `selfCheck` verifies that each touched part is the original plus only what was declared), built on `fable`'s files, with the `<numFmts>` false refusal (finding 5) fixed from the start; no `write-ranges.js`, no `styles.js`, no `allowInPlace`; `refuseUnapplied` stays as it is
- Writer's nine probes from `docs/fable/excel-pack/repro-sheet-gap.mjs` as a unit test through `applyChangeSet`, plus the three regression cases of the Gemini draft in `docs/fable/lanes/draft-gemini-sheet-no-numfmts.test.js` (comments stripped)
- `MESSAGES-writer.md` findings 2 (read it) and the UTF-16 sheet-name cut in `names.js`, with emoji tests for the base name, the `-2` suffix and `combine.js`
- the mutation proof: every new check broken once on purpose and a test fails
- Acceptance: unit 0 failures, lint 0, `node scripts/check-ownership.mjs lane scope origin/fable` prints `all owned`. Writer reviews this when merged, so push it as soon as it is green and say so in `MESSAGES-scope.md`.

**S2. Transform over the whole fixture corpus.** Run all three output modes (a new file per unit, a new sheet in a copy, one combined workbook) over every workbook in `tests/fixtures` (XlsxWriter, Excel-made, macro-enabled, tables with dates, percentages, long text, empty tables, a table at the row limit) with scope rules and pins. For each output: it reopens with Quoin's own reader, `verify` accepts it, row and column counts match the source, number formats and date serials survive, names are unique, at most 31 UTF-16 units, and no output exists for a refused or skipped unit. New file `tests/unit/batch-transform-corpus.test.js`. Every defect this finds is fixed in your files or written into the notes as an exact request. Acceptance: the corpus test passes, and the notes list how many fixture-and-mode pairs were run and what it found.

**S3. Resolve properties.** A seeded generator of random recipes (scope rules, pins, tokens, naming templates, chain order) over random indexes, with invariants: the same input gives the same plan; the unit count equals the sum of per-file units; no two outputs share a name; no output name has a path separator, a control character or a reserved Windows name; every name is within limits; no unit appears twice. New file `tests/unit/batch-resolve-properties.test.js`, 500 seeded cases, the seed printed in any failure. Acceptance: passes, and breaking each invariant in `resolve/**` once makes it fail.

**S4. Scale.** Grow `tests/fixtures/generators/worked-example.js` to take a size, and add `tests/unit/batch-scale.test.js`: 300 workbooks and 1,200 units through resolve and execute with a stop signal fired in the middle: no partial output, the report accounts for every unit, the order is stable, memory ceiling holds as in `docs/fable/performance.md`. Acceptance: passes within the time budget of the unit suite (under 30 seconds added).

**S5. Close the loop.** `docs/fable/lanes/NOTES-scope.md`: the decisions text for `docs/decisions.md` (plan P11) for D1, D3, chains, naming, and what S1 changed; the strings table for the codes your tree emits; the list of everything you found in S2 to S4 that belongs to another owner, as exact requests. Then `HAND BACK <hash>`.

**S6. A deadline between the units of a Transform file, and the name-taken flag (decided in `DECIDED.md` items 15 and 16).**
- `executeTransform` takes `shouldStop` (the line in `index.js` passes it already) and gives it to `runFileUnits` as its `isCancelled`. When it fires between units, the units already finished land as they do today; every unit not started is a `failed` row with reason code `m.timeout` and the reason "the deadline passed before the next unit"; no unit is half written. A user Cancel is not this path and does not change: the pool ends the worker and the whole file is `cancelled` with no output.
- Tests for all three output modes (new file, new sheet, combined): the deadline fires after unit k of n, so k units land and n - k are `failed` with `m.timeout`, the report has n rows, the output opens and reads back, and the released bytes are identical when the same deadline fires at the same unit. A deadline that fires before the first unit gives n `failed` rows and no output. Each test fails when the pass-through or the check is removed.
- `output.nameTaken`: the unit's report row keeps verdict `changed` and carries `reason_code` `output.nameTaken` (the sentence is in `strings.js`). The output is still written. A test with a unit named like a table of the workbook.
- The `.xlsx` rule of `DECIDED.md` item 14: `resolve` appends `.xlsx` to a filled new-file name that does not end in `.xlsx` in any case (never `.xlsm`); new-sheet and combined names are untouched. Remove the generator rule in `batch-resolve-properties.test.js` that ends every custom template in `.xlsx`, so the property test covers templates without it, and add a test that fails without the rule.
- Acceptance: lint 0, unit 0 failures, `check-ownership lane scope` prints `all owned`; add the S6 row to your notes with the command, the result, the commit and the breaks you made.

**S7. Every claim in the decisions text is checked.** Your decisions text in `NOTES-scope.md` is copied into `docs/decisions.md` by the docs lane, and the plan says a claim in a doc is checked against code or a test. Add a table to your notes with one row per sentence that states behaviour: the sentence, and the test (file and name) or the `src` line that makes it true. A sentence with neither gets a test, or is rewritten to what the code does, or is deleted. Include the new text for items 14 to 17 of `DECIDED.md` once S6 is in. Done when no behavioural sentence in the decisions text lacks a reference.

**S8. The Transform path against plan sections 9 and 10, row by row.** This feeds the docs lane's `FINAL-GATE.md` (D3) and my check of it (I4), so it is a table of proof, not a summary.
- Make a table in your notes with one row for each of these, in this order: the 50-file batch with mixed sheets, one scope rule and three pins is previewed correctly before it runs; plan equals run; the run is byte-exact (the same input and the same recipe release identical bytes, twice); every output verifies against its input; the report accounts for all 50 files and every unit; the queue survives bad files; Cancel leaves no partial file (a user Cancel through the pool: flag, 1,000 ms, worker ended, whole file `cancelled`, no output; a deadline: `DECIDED.md` item 15); memory returns to baseline; a single file still does what it did in `beta` as far as the Transform path reaches it. For each row: the test (file and name) or the CI run that proves it on a real engine, or the word `none`.
- For each `none`, close it in your lane: a test that runs the exact shape named in plan section 10 (a test titled for the definition of done, with the 50 files, the scope rule and the three pins, run through `resolvePlan`, the executor and `verify.readBack`, and the report counted unit by unit), shown to fail when the thing it covers is broken. When the proof can only exist in a browser or in the pool with a real worker, write the exact request for its owner (the ui lane for a spec, the integrator for `pool.js` or `src/app`), with the case to run and what a pass looks like. Do not write a row as covered because a nearby test passes.
- Acceptance: lint 0, unit 0 failures, `check-ownership lane scope` prints `all owned`; the table is in your notes with the command, the result, the commit and the breaks you made for each new test.

**S9. An independent check of the four browser proofs you asked for (R1 to R4), and a read of the two new widgets.** You wrote the Transform engine and the requests, so you are the one who can say whether the specs catch what they name. Nothing here edits a file you do not own; findings are exact requests.
- R1 to R4 are on `fable`: `tests/e2e/fable-transform50.spec.js` and the R2 case in `fable-failures.spec.js` (`e5673b5`), the Transform cases in `fable-cancel.spec.js` and `fable-memory.spec.js` (`c639259`), with the helper `fiftyRecipe` and `openFifty` in `fable-batch.js`. For each assertion write one line in your notes: the engine fault it would catch, or "catches nothing the unit tests do not". Then break your own lane's engine in at least six different ways in a scratch copy (never committed): a unit listed in the wrong order, a released file that differs from the previewed hash, a report row dropped, a `new_hash` wrong, a refused file released, a `cancelled` row turned into `failed`, a worker not stopped on Cancel, a result kept after a run. Run each against the spec if you have a browser (`npx playwright test` needs the Chromium that the workspace has; the repo's `playwright.config.js` starts its own server), or by reading if you do not, and say which. A break no spec fails is a finding: write it as the exact assertion to add and who owns the file (the specs are the integrator's).
- Read `src/ui/tip.js` and `src/ui/choice.js` against the WAI-ARIA Authoring Practices (select-only combobox, and tooltip with WCAG 1.4.13: dismissible, hoverable, persistent). List each deviation with the exact key or pointer sequence that shows it. Do not edit them.
- Acceptance: a section "S9" in `NOTES-scope.md` with the line per assertion, the table of breaks (what you broke, which spec failed or "none"), and the findings as exact requests. `check-ownership lane scope` prints `all owned`.

Blocked and not yours to unblock: real Excel for both packs, F3-08 and F3-09 until X03 passes, section 9 decision 2.

## Ruled out

- Releasing in place or Excel compute in any form, including behind a flag.
- Marking anything verified in Excel. Pack 1 is "opened without repair, queries and VBA ran, outputs not reviewed".
- Editing a file outside your row, except the two lines in `execute/index.js` named above.
