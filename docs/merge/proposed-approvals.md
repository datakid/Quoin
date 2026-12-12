# Proposed lines for `approved-changes.txt` (the human pastes what he accepts)

## Still waiting (2026-12-12, `fable` `b790973`)

The 8 lines and the 40 baselines you approved on 2026-12-11 are in `approved-changes.txt`. The CI job `[update-baselines]` then recaptured 104 baselines; 68 of them are not in your list and the guard flags each as `frozen file changed`. Nothing else is left: 68 violations, 0 code defects. Pixel change against the version before CI (pixels differing by more than 16 of 255): 29 files under 1 %, 12 files at or above 5 %, the most 17.2 % (`19-select-open-390x844-light.png`).

What the two groups are, from looking at the largest of each:
- `fable-shell-*` (32 files, fable's own shell states): the file-open state shows the merged Workbench in place of fable's workspace (X8): a top bar with Run and a menu, a tab strip and a bottom bar (Items, Code, Steps, Result, Problems) instead of the old Search, Export and Download buttons.
- states `11` to `19` (36 files, main's states re-captured on fable): `19-select-open` shows the Settings dialog with the styled select list open (X2) and the settings that main added (language and number format, query time limit, Protect CSV from formulas); the Density control shows no dark focus ring while its list is open, which you may want to look at before accepting.
Neither group is something the guard can judge; each file is yours to accept or send back.

Paste this block to accept all 68:
```
tests/__visual__/11-nav-layer-search-1280x800-dark.png
tests/__visual__/11-nav-layer-search-1280x800-light.png
tests/__visual__/11-nav-layer-search-390x844-dark.png
tests/__visual__/11-nav-layer-search-390x844-light.png
tests/__visual__/12-steps-peek-1280x800-dark.png
tests/__visual__/12-steps-peek-1280x800-light.png
tests/__visual__/12-steps-peek-390x844-dark.png
tests/__visual__/12-steps-peek-390x844-light.png
tests/__visual__/13-view-chip-add-step-1280x800-dark.png
tests/__visual__/13-view-chip-add-step-1280x800-light.png
tests/__visual__/13-view-chip-add-step-390x844-dark.png
tests/__visual__/13-view-chip-add-step-390x844-light.png
tests/__visual__/14-graph-staging-1280x800-dark.png
tests/__visual__/14-graph-staging-1280x800-light.png
tests/__visual__/14-graph-staging-390x844-dark.png
tests/__visual__/14-graph-staging-390x844-light.png
tests/__visual__/15-problems-4-1280x800-dark.png
tests/__visual__/15-problems-4-1280x800-light.png
tests/__visual__/15-problems-4-390x844-dark.png
tests/__visual__/15-problems-4-390x844-light.png
tests/__visual__/16-queue-run-all-1280x800-dark.png
tests/__visual__/16-queue-run-all-1280x800-light.png
tests/__visual__/16-queue-run-all-390x844-dark.png
tests/__visual__/16-queue-run-all-390x844-light.png
tests/__visual__/17-vba-structure-error-1280x800-dark.png
tests/__visual__/17-vba-structure-error-1280x800-light.png
tests/__visual__/17-vba-structure-error-390x844-dark.png
tests/__visual__/17-vba-structure-error-390x844-light.png
tests/__visual__/18-palette-run-1280x800-dark.png
tests/__visual__/18-palette-run-1280x800-light.png
tests/__visual__/18-palette-run-390x844-dark.png
tests/__visual__/18-palette-run-390x844-light.png
tests/__visual__/19-select-open-1280x800-dark.png
tests/__visual__/19-select-open-1280x800-light.png
tests/__visual__/19-select-open-390x844-dark.png
tests/__visual__/19-select-open-390x844-light.png
tests/__visual__/fable-shell-done-1280x800-dark.png
tests/__visual__/fable-shell-done-1280x800-light.png
tests/__visual__/fable-shell-done-390x844-light.png
tests/__visual__/fable-shell-doneWithFailures-1280x800-dark.png
tests/__visual__/fable-shell-doneWithFailures-1280x800-light.png
tests/__visual__/fable-shell-doneWithFailures-390x844-light.png
tests/__visual__/fable-shell-empty-1280x800-dark.png
tests/__visual__/fable-shell-empty-1280x800-light.png
tests/__visual__/fable-shell-empty-390x844-light.png
tests/__visual__/fable-shell-file-open-1280x800-dark.png
tests/__visual__/fable-shell-file-open-1280x800-light.png
tests/__visual__/fable-shell-file-open-390x844-light.png
tests/__visual__/fable-shell-indexing-1280x800-dark.png
tests/__visual__/fable-shell-indexing-1280x800-light.png
tests/__visual__/fable-shell-indexing-390x844-light.png
tests/__visual__/fable-shell-matrix-1280x800-dark.png
tests/__visual__/fable-shell-matrix-1280x800-light.png
tests/__visual__/fable-shell-previewing-1280x800-dark.png
tests/__visual__/fable-shell-previewing-1280x800-light.png
tests/__visual__/fable-shell-previewing-390x844-light.png
tests/__visual__/fable-shell-ready-1280x800-dark.png
tests/__visual__/fable-shell-ready-1280x800-light.png
tests/__visual__/fable-shell-ready-390x844-light.png
tests/__visual__/fable-shell-recipe-preview-1280x800-dark.png
tests/__visual__/fable-shell-recipe-preview-1280x800-light.png
tests/__visual__/fable-shell-recipe-preview-390x844-light.png
tests/__visual__/fable-shell-recipe-tokens-1280x800-dark.png
tests/__visual__/fable-shell-recipe-tokens-1280x800-light.png
tests/__visual__/fable-shell-recipe-tokens-390x844-light.png
tests/__visual__/fable-shell-running-1280x800-dark.png
tests/__visual__/fable-shell-running-1280x800-light.png
tests/__visual__/fable-shell-running-390x844-light.png
```

Already approved, kept for the record:

Guard on the merged head leaves 45 violations. 41 are the baselines in `visual-pending.md`, 1 is a code defect (`S.stepsPanel.restore` declared twice), 3 are v2 tests that v3 replaced on purpose. 11 more are renames the guard accepts once these lines are in.

Renames (same test, new title; each new title exists on all three engines):
```
rename: e2e/steps-panel.spec.js › T-WB-14: moving a linear step asks to rewire, and cancelling changes nothing => e2e/steps-panel.spec.js › T-WB-15: moving a linear step previews the rewiring, and cancelling changes nothing
rename: e2e/steps-panel.spec.js › T-WB-14: the panel hides for a macro and the toggle shortcut collapses and restores it => e2e/steps-panel.spec.js › T-WB-14: the panel swaps for the outline on a macro and the toggle shortcut collapses and restores it
rename: e2e/dirty.spec.js › T-E-01: a disabled Download button opens nothing and Ctrl+S does not either => e2e/dirty.spec.js › T-E-01: on a clean workbook the Download menu disables Review and Download, and Ctrl+S opens nothing
rename: e2e/refinement.spec.js › T-V-04: each layer carries at most one filled primary button => e2e/refinement.spec.js › T-V-04: each layer carries at most one filled primary button, with the Run split counted once
keyprefix: find. => findDialog.
```

Replaced by v3 on purpose (v2 behaviour that a set of files supersedes; your call):
```
test: e2e/drop.spec.js › T-B-16: two files dropped open nothing and say so
test: e2e/drop.spec.js › T-B-16: a dropped folder is named as a folder
test: e2e/privacy.spec.js › T-PRIV-3: no cookies, no web storage except the theme, no IndexedDB databases
```
The privacy test now exists as two: only the theme without saving, exactly three keys after saving a recipe and remembering a set.
