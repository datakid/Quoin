# Proposed lines for `approved-changes.txt` (the human pastes what he accepts)

## Waiting for the human (2026-12-16)

One rename. The test that pins the committed second Excel pack still carries the title "the second pack committed under docs/fable/excel-pack is the one built at a73dd99", but the pack was rebuilt from the tree on 2026-12-16 (`DECIDED.md` 35). The test body now pins the new hash. Until the line below is pasted into `approved-changes.txt`, the guard reports that title as missing if it is renamed, so the title is unchanged for now:
```
rename: the second pack committed under docs/fable/excel-pack is the one built at a73dd99 => the second pack committed under docs/fable/excel-pack is the one rebuilt from the tree on 2026-12-16
```

## Nothing waiting (2026-12-12, `fable` `c849889`)

Both lists are approved and pasted into `approved-changes.txt`: the 8 lines and the 40 baselines on 2026-12-11, then the 68 further baselines CI recaptured from the merged app on 2026-12-12. `node scripts/guard-tests.mjs` on `c849889`: GUARD OK, 0 violations. Of the 104 baselines CI recaptured, 29 of the 68 moved less than 1 % of their pixels and 12 moved 5 % or more, the most 17.2 % (`19-select-open-390x844-light.png`). A thing worth a look after the merge: in that screenshot the Density control shows no dark focus ring while its list is open.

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
