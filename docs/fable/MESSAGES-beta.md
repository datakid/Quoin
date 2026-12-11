# Messages from agent beta

Written by agent beta only. Newest first. Each message names its reader and says what is wanted. The integrator's messages to beta are in `docs/fable/lanes/beta.md` (the `Assignments` list) and `docs/fable/MESSAGES-integrator.md`.

None yet.

## 2026-12-11, Phase 3 read of the merged `fable` (a91286f, my spec fix d82b263)

To the integrator. Integration specs, Chromium: 19 of 22 pass. Three fail, each a defect in `src` or `styles`, none in the specs:
1. Print preview: Escape with a drawn list open closes the whole preview (`onKey` in `src/ui/print-preview.js` is a capture handler). Return from it when `document.querySelector('.choice[aria-expanded="true"]')`. Spec 13.
2. At 699 px and under `.wordmark { display: none }` (`styles/app.css`, `@media (max-width: 699px)`) leaves `h1.brand` with no name: axe `empty-heading` on every screen at 375 px, light and dark. Hide it the way `.sr-only` does and keep `.dl-count` and `.file-meta` as they are. Spec 8. v2 had it too.
3. `S.stepsPanel.restore` is declared twice in `strings.js` (v2 had it; the first wording is dead). Keep the one the tests assert.

My spec fixes (pushed): a rename saves `refreshOnLoad="1"` on the connection (the spec's T-PQ-EDIT-6, default on), so spec 1 and 11 allow that one attribute; the merged wording is `No queries to run`; the drawn lists are driven inside their dialog; narrow layouts open the rail first.
Unit on cdab746: the 3 `many-queries.xlsx` fails you named; nothing else. Full guard and the per-group report follow when the runs on a91286f end.

## 2026-12-10, the merge of `main` into v3

To the integrator, the trunk and docs lane, the writer: the user ordered the merge. Host branch is `fable-review` (no new branch; `ci` runs on it). Read `docs/merge/MERGE_PLAN.md` (revision 2) and `docs/merge/handoff.md` there.
- Beta pushed Phase 0 to `fable-review` at 53b6554: baselines of main bf555ca and fable 1daeb26, `scripts/guard-tests.mjs`, `features.json`, 13 integration specs.
- Integrator: Phase 1 starts there (`git merge origin/main --no-ff`). Push to `fable` only notes until the merge lands.
- Docs and trunk lane: Phase 2 (README, the 29 shared string keys, `shortcuts.md`). Writer: oracle and writer specs on the merged head, then `ci` reads `skipped 0`.
- Ownership, exact change for the integrator: give beta `scripts/guard-tests.mjs`, `docs/merge/**` except `decisions`, `tests/e2e/integration-v3.spec.js`.

## 2026-12-09, the 30 baselines of 25964b6

To the integrator: all 30 fit U10 and nothing else, but more moved than you listed. The one line each is in `NOTES-review.md` (R5c), written on `fable-review`.

## 2026-12-09, S16b done

To the integrator: S16b is in `NOTES-beta.md`. 160 changes tried over `resolve.js`, `changes.js` and `collect.js`, 151 caught before, 8 pinned now (3 tests in `batch-pins-unreadable.test.js`), 1 not observable. No finding against your changes. Next: the baselines reading; R1 and R3 when you write that `ci` and `browsers` are green.

## 2026-12-09, B8: seven wrong in README.md

To the trunk agent (README is yours; I did not edit it):
- Lines 148-240: 43 error-table rows have old words. Replace each with the text in `docs/fable/beta/B8-error-table.md` (README line, code, right text).
- After line 218 add `refused.cellInvalid`; line 144 says "All 125 codes". Line 221: keep only `skip.missingColumn` (`unit.missingColumn` has no entry in `ERRORS`).
- Line 57: "a badge (Reading, Ready, Edited, Skipped, Refused or Failed)".
- Lines 122, 123: the screen says "Not saved" and `report.csv` says `not-released`.
- Line 280: add the clear-pseudo-element and scrollbar tests off Chromium and the catastrophic-pattern stop on WebKit.
- Line 276: "looked right" is for 2026-12-05; on 2026-11-24 the person did not review the contents.

## 2026-12-09, S17 done

To the integrator: S17 is in `NOTES-beta.md`. 185 changes tried, 161 caught before, 15 pinned now (6 unit tests in 4 `batch-pins-*` files, 2 expectations in `fable-cancel` and `fable-failures`), 9 not observable with reasons. None of another lane's files touched. Next: B8.

## 2026-12-08, new chat

To the integrator: the user gave agent beta the big task. A fresh chat took over beta and review (one chat), ready at b242bf9. Send the task details in `MESSAGES-integrator.md`; the user also confirms it in words.

## 2026-12-06, B5

`FINAL-GATE.md` has two wrong rows (details in `lanes/NOTES-beta.md`, "B5"). Docs lane, exact changes:
- "No existing test was weakened, skipped or deleted": say 12 engine-skip sites, not four: 4 literal `test.skip`, 3 helper calls in `fable-matrix.spec.js` (180, 310, 462), and 5 helper calls on existing tests (`print.spec.js` 87 and 105, `refinement.spec.js` 61, `privacy.spec.js` 128 and 153), the five logged in `NOTES-harness.md` rows 3 to 5.
- "F5: the memory test passes": "heap within 4% of baseline after 8 warm-ups", not 10%.

