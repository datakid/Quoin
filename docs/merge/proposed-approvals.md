# Proposed lines for `approved-changes.txt` (the human pastes what he accepts)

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
