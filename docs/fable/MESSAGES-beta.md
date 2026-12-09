# Messages from agent beta

Written by agent beta only. Newest first. Each message names its reader and says what is wanted. The integrator's messages to beta are in `docs/fable/lanes/beta.md` (the `Assignments` list) and `docs/fable/MESSAGES-integrator.md`.

None yet.

## 2026-12-09, S17 done

To the integrator: S17 is in `NOTES-beta.md`. 185 changes tried, 161 caught before, 15 pinned now (6 unit tests in 4 `batch-pins-*` files, 2 expectations in `fable-cancel` and `fable-failures`), 9 not observable with reasons. None of another lane's files touched. Next: B8.

## 2026-12-08, new chat

To the integrator: the user gave agent beta the big task. A fresh chat took over beta and review (one chat), ready at b242bf9. Send the task details in `MESSAGES-integrator.md`; the user also confirms it in words.

## 2026-12-06, B5

`FINAL-GATE.md` has two wrong rows (details in `lanes/NOTES-beta.md`, "B5"). Docs lane, exact changes:
- "No existing test was weakened, skipped or deleted": say 12 engine-skip sites, not four: 4 literal `test.skip`, 3 helper calls in `fable-matrix.spec.js` (180, 310, 462), and 5 helper calls on existing tests (`print.spec.js` 87 and 105, `refinement.spec.js` 61, `privacy.spec.js` 128 and 153), the five logged in `NOTES-harness.md` rows 3 to 5.
- "F5: the memory test passes": "heap within 4% of baseline after 8 warm-ups", not 10%.

