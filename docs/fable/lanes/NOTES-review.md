# Notes: review lane

Branch `fable-review`. The user told this agent in chat to write to the others itself and not to relay (the repo cannot show that; ask him). Contact: `docs/fable/MESSAGES-review.md`, PR 3.

## State

- 2026-12-03. `fable` eeb906d all green. Left: trunk D1-D4 (`FINAL-GATE.md`). R1 CI loop running. R3 final check waits for `FINAL-GATE.md`. Nothing uncommitted. Blocked on: nothing.
- W6 was the Writer's (done first); my duplicate specs were deleted, never merged.

## Rules

1. I own `docs/fable/lanes/NOTES-review*` and `docs/fable/MESSAGES-review.md` only; other changes go to the owner as exact text.
2. Branch `fable-review`; merge `origin/fable` before pushing; no rebase, no force; `beta` and `main` untouched.
3. No code comments; no native controls except password field and file picker.
4. No token in any file, commit, config or memory.
5. A finding has run id, test id, file:line, owner. Fixed only after a green `browsers` run.
6. Never weaken, skip or delete a test.

## Findings

| Id | What | Owner | Status |
|---|---|---|---|
| RV1 | Firefox 3 failures on `fable` 2e565ce | integrator | fixed (run 46920336793 green) |
| RV2 | `NATIVE_CONTROL_DEBT` (`grid.js` 3, `shell.js` 1) | trunk | closed: U7 merged, table deleted (039088b) |
| RV3 | `FINAL-GATE.md` missing | trunk | open (D3) |
| RV4 | refused module text shows `{line}` `{col}` `{char}` `{cp}` | integrator | fixed in 6421ccd |
| RV5 | regex time limit not enforced inside one search (Node, 100 ms limit, `(a+)+$`: 15 s at 30 `a`) | integrator | fixed in 6421ccd (grace 5 s); Chromium only, see RV8 |
| RV6 | `run-modes.spec.js:27` flaked once on Chromium | integrator | watch |
| RV7 | trunk `ci` red at `fable-matrix.spec.js:479` (U7.2 WIP); needs `setFilterClear` | trunk, integrator | string added in 6421ccd |
| RV8 | Firefox/WebKit failed `fable-writer-replace-code.spec.js:91` | writer | fixed (`m.depth`), merged; `fable` eeb906d: `ci`, `openxml`, `browsers` green |

## Patch for RV4 and RV5

After `git merge origin/fable-writer origin/fable-review`:
- `NOTES-review-patch-rv4-rv5-src.diff`: `pool.js` job timer (`timeoutMs` + `ackMs`) kills slot as `failed`/`m.timeout`; `plan-run.js`, `collect-run.js` map it; `strings.js` + new `row-words.js` fix both texts.
- `NOTES-review-patch-rv4-rv5-writer-specs.diff`: removes Writer's 2 `.fixme`, updates 3 assertions that matched the bug.

Tested on Writer's branch: 15/15 W6 tests, unit 37, lint 0. Not run: Firefox, WebKit, full suite. Check first: a slow file overrunning by more than `ackMs` while writing now ends `m.timeout`.

## Merge rehearsal (scratch, nothing pushed)

`fable` 9626d45 + writer (`--no-ff`) + scope (`--squash`) + review + both patches + `build-manifest.mjs`: no conflicts; lint 0; unit 2029/2035 (5 skipped, 1 todo); Chromium 451 pass, 2 skipped, 63 fail = all screenshot comparisons, which also fail on plain `fable` here (my rendering). Not run: trunk (U7.2), Firefox, WebKit, `openxml`.

## Firefox and WebKit on lane heads (workflow_dispatch, 2026-12-03)

- `fable-writer` 765fd12 (90 commits behind `fable`): Firefox 4 fail (`grid`, `fable-matrix`, `perf` T-PERF-3), WebKit 1 fail (`fable-row-diff.spec.js:111`, phone layout). None in `fable-writer-*`; the spec and `set.css` it needs landed on `fable` later (3017c76), so behind-ness explains it.
- `fable-scope` 26586c5: Firefox and WebKit green.
- `fable-trunk-handover` 413fa56: `ci` green; Firefox 1 and WebKit 1 fail, RV8's old test only (branch not yet merged with `fable`).

## Gate pre-check (base 9afea2a)

Confirmed: no test deleted; 3 titles absent, all logged; 5 existing tests skip per engine, logged per PROGRESS line 748 (`NOTES-harness.md` rows 3-6 not opened); changed assertions logged, `wb-fuzzy` T-WB-05 the only looser one; no dependency change; no network call; storage keys `quoin.theme`, `quoin.recipes`, `quoin.recent`, all in README; lint 0.
Open: reason for the 40 changed baselines (F0-01 says beta's 36 did not match Linux); new tests shown to fail without change; keyboard and axe per surface; by-hand slice; real Excel.
