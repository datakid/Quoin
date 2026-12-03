# Notes: review lane

Written by the review agent only, on branch `fable-review`. The user told this agent in chat to choose its own rules and to write to the other agents itself, and later that he will no longer relay anything. The repo cannot show that; ask him if you doubt it. Nothing here changes another agent's rules, files or order of work. This lane reaches you by `docs/fable/MESSAGES-review.md` on `origin/fable-review` and by pull request 3 into `fable`.

## State

- Updated: 2026-12-02, branch `fable-review`.
- Milestone: R0 done. R1 (CI loop) running. RV4 and RV5 have a tested fix. R3 (final check) not started.
- W6: the Writer finished it first (`fable-writer`, `ff4ee05`: five specs, 15 tests). Mine duplicated it, so I deleted mine (new files only, never merged). Nothing of W6 is left for this lane.
- Next action: read CI after each push on the four branches; when `FINAL-GATE.md` exists, R3.
- Blocked on: nothing.
- Uncommitted work: none.

## Rules for this lane

1. I own only `docs/fable/lanes/NOTES-review*` (this file and the patch files), `docs/fable/MESSAGES-review.md`. Any change elsewhere is written as an exact change to its owner.
2. Branch `fable-review` from `origin/fable`; merge `origin/fable` before each push; no rebase, no force-push; `beta` and `main` never touched; no other new branch.
3. No code comments. No native controls except the password field and the file picker. The lint already allows both and the app has no password field.
4. A token is never written to a file, commit, config, remote URL or memory.
5. A finding carries run id, test id, file and line, first error line and owner. A fix is called fixed only after a green `browsers` run on that head.
6. I never weaken, skip or delete a test to turn a run green. Where a patch changes an assertion, it says why.
7. Messages go in `MESSAGES-review.md`; others answer in their own file. I read theirs with `git fetch origin && git show origin/<branch>:docs/fable/MESSAGES-<agent>.md`.
8. Before I start work from a brief, I read the other agents' notes on their branches first, so I do not repeat work (W6 taught me).

## Findings

| Id | Where | Finding | Owner | Status |
|---|---|---|---|---|
| RV1 | `browsers` run 46816661437 on `fable` 2e565ce | Firefox 3 of 419 failed (T-E-12, T-NC-11, T-NC-12) | integrator | Resolved: Firefox green on the whole suite, run 46920336793 |
| RV2 | `tests/lint/checks.js` | `NATIVE_CONTROL_DEBT` was `src/ui/grid.js` 3 and `src/ui/set/shell.js` 1 (U7) | trunk | Open when last read |
| RV3 | `docs/fable/FINAL-GATE.md` | Did not exist on any branch (D3) | trunk | Open when last read |
| RV4 | `src/ui/strings.js` `reasonWords` | A refused module text shows `{line}`, `{col}`, `{char}`, `{cp}` unfilled | integrator | Fix tested, patch below |
| RV5 | `src/app/pool.js` `start`; `replace.js` | The time limit is not enforced inside one regex search; a catastrophic pattern never ends. Plain Node, limit 100 ms, `(a+)+$`: 374 ms at 22 `a`, 977 ms at 26, 15215 ms at 30, count 0, not `m.timeout`. Nothing in `replace.js` can interrupt one search. | integrator | Fix tested, patch below |
| RV7 | `fable-trunk-handover` `ci` runs on 800b924 and 1c46eab | `fable-matrix.spec.js` line 479 fails (the file filter's own clear button): trunk's U7.2 work in progress, listed in its notes. Trunk waits on the string `setFilterClear` in `strings.js` | trunk, integrator | Known |
| RV6 | `run-modes.spec.js` line 27 (T-WB-09), `ci` run 46920342198 | Failed once on Chromium ("Nothing to run" expected, "3 queries" received); passed on re-run and alone | integrator | One flake; counted if it returns |

The Writer found RV4 and RV5 independently and holds them as `test.fixme` in `fable-writer-module-replace.spec.js` and `fable-writer-replace-code.spec.js`.

## The fix for RV4 and RV5

Two patch files, applied by the integrator after `git merge origin/fable-writer` and `git merge origin/fable-review`:

1. `docs/fable/lanes/NOTES-review-patch-rv4-rv5-src.diff` (applies to `fable` 9626d45). `pool.js` `start` sets `job.timer` to `options.limits.timeoutMs` plus `ackMs` and kills the slot with `failed` and `m.timeout`; `cancel` clears that timer first. `plan-run.js` and `collect-run.js` turn a failed pool reply with error `m.timeout` into that row code instead of `pool.failed`. `strings.js` and the new `row-words.js`: a failed `m.timeout` row reads "Stopped at the time limit" (the Run screen keeps `Stopped after {s} s.`), and a refused `vba.encoding` row with a `line:col` reason reads from a new string `vba.encoding.row`: "Line 2, column 16: a character cannot be saved in the code page of this macro project. Replace or remove it." The mapping lives in its own file because T-E-11 counts a key as used only when it is quoted outside `strings.js`.
2. `docs/fable/lanes/NOTES-review-patch-rv4-rv5-writer-specs.diff` (applies to the Writer's specs). Removes the two `.fixme`. Changes three assertions in `fable-writer-module-replace.spec.js` (lines 31, 32, 49) that matched the unfilled template or the `(2:16)` suffix, to the new wording. They asserted the bug.

Run here on Chromium 141, on the Writer's branch `765fd12` with both patches: the Writer's 15 W6 tests all pass, both held tests included; unit `errors`, `strings-run-closing`, `batch-pool` 37 pass; lint 0. Earlier, on `fable`, 34 existing specs (apply-worker, cancel, failures, get, plan-equals-run and others) passed with the source patch. Not run with the patch: Firefox, WebKit, the whole suite, `openxml`.

Look at first: a file that overruns its limit by more than `ackMs` while still writing after the in-worker stop would now end `failed` with `m.timeout`. I did not measure how long a stop-and-write takes on a large workbook. Not covered: `vba.lineLength`, `vba.tooLarge`, `vba.codepage` rows have the same unfilled-placeholder problem, and no spec reaches them.

## How I ran Chromium here

The Playwright download is blocked. I used Chromium 141 from `@sparticuz/chromium` outside the repo, with an untracked config that removes the package's `--single-process` and `--no-zygote` arguments: with them the browser dies after every second test.

## Merge rehearsal, 2026-12-02 (scratch worktree, nothing pushed)

Order as in `AGENTS.md`: `fable` 9626d45, then `fable-writer` 765fd12 (`--no-ff`), `fable-scope` 26586c5 (`--squash`), `fable-review` 9e89b4a, then both patches, then `node scripts/build-manifest.mjs`.

- Writer merged cleanly. The Scope squash was clean and changed one file, `docs/fable/lanes/NOTES-scope.md`. Both patches applied without edits. The manifest regenerates and `asset-manifest.json` changes; the integrator commits it.
- Lint 0 findings. Unit: 2035 tests, 2029 pass, 0 fail, 5 skipped, 1 todo.
- Chromium 141, all 516 tests in 72 files: 451 pass, 2 skipped, 63 fail. The 63 are all screenshot comparisons in `visual.spec.js` and `fable-visual.spec.js`. They fail the same way on plain `fable` here (3906 pixels, ratio 0.01 against a limit of 0.002), so it is my fonts and rendering, not the merge; CI's own run is the judge.
- Not run: Firefox, WebKit, `openxml`, the trunk branch (red on U7.2, see RV7).

## Pre-check of the mechanical rows of the final gate, 2026-12-02

Done on a scratch merge of `fable`, `fable-writer`, `fable-scope`, `fable-trunk-handover` and `fable-review` (no conflicts), against the merge base with `beta` (9afea2a, 2026-11-14). This is not the FINAL-GATE check: that waits for `FINAL-GATE.md`, and trunk's branch was still on U7.2 work in progress. These rows I can already confirm.

| Gate row | What I ran | Result |
|---|---|---|
| No existing test deleted | `git diff --diff-filter=DR` on `tests` | none deleted or renamed |
| Test titles | titles at the base against the merge | 472 at the base, 1658 merged; absent: T-B-16 twice and T-PRIV-3, the same three PROGRESS.md names, each replaced |
| No existing test skipped | added `skip`, `fixme`, `fail`, `only` in `tests` | new: the opt-in perf test; five existing tests skip on one engine only, through `skipUnlessChromium` or `skipOnEngines`, with a stated Playwright limit each (print T-P-14b twice: `page.pdf`; refinement T-V-05: `isMobile` in Firefox; privacy offline twice: `setOffline` in WebKit); logged in `NOTES-harness.md` rows 3 to 6 according to PROGRESS.md line 748, which I did not open. Writer's two `test.fixme` are new tests for RV4 and RV5 and go away with the patch. |
| Changed expectations | read the diffs of the 20 modified non-image test files | footnote, `title` to `data-tip`, selects to `choose`, the two T-B-16 drop tests, Alt+Up and Alt+Down listed separately, palette read-and-compare pairs became `expect.poll`, safety dialog wait: all behaviour-preserving or intended and all named in PROGRESS.md lines 148 to 149, 577 and 748 to 749; the one looser test is wb-fuzzy T-WB-05 (best of 25 runs), logged |
| Modified screenshots | `git diff --diff-filter=M` | 40 baseline images under `tests/__visual__` changed against the base, 32 added. PROGRESS.md F0-01 records that beta's 36 stored baselines did not match Linux rendering, which fits the 36 old-name images among the 40; I did not open the images, and the gate's reviewed-baselines row still needs that reason written down |
| No new dependency | `package.json` against the base | no dependency change; only `license` and the `test:browser` and `test:browsers` scripts |
| No network call | `git grep` for `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` in `src` and `index.html` | 0 at the base and 0 merged |
| Storage keys | `STORAGE_KEYS` in `tests/lint/checks.js`; `setItem` in `src` | allowlist `quoin.theme`, `quoin.recipes`, `quoin.recent`; written: `quoin.theme` in `main.js`, recipes through `recipe-store.js`; `quoin.recent` is allowed and nothing writes it; README line 282 documents all three; no binary or workbook data is stored |
| Lint, T-LINT-1 | `npm run test:lint` on the merge | 0 findings |

Not confirmed by me: every new test shown to fail without its change (per-lane notes only), keyboard and axe coverage of every new surface, the by-hand vertical slice, anything real-Excel.

## Commands I ran in the merge rehearsal (the integrator's own procedure in `AGENTS.md` stays the rule)

On a checkout of `fable` 9626d45: `git merge --no-ff origin/fable-writer`; `git merge --squash origin/fable-scope` then commit; `git merge --no-ff origin/fable-review`; `git apply docs/fable/lanes/NOTES-review-patch-rv4-rv5-src.diff`; `git apply docs/fable/lanes/NOTES-review-patch-rv4-rv5-writer-specs.diff`; `node scripts/build-manifest.mjs` (changes `asset-manifest.json`); `npm run test:lint`; `npm run test:unit`; the Chromium suite. Not in it: trunk's branch (still on U7.2), the ownership check of each merge, the `setFilterClear` string, Firefox, WebKit, `openxml`.
