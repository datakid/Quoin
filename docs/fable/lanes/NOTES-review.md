# Notes: review lane

Written by the review agent only, on branch `fable-review`. Newest State block first. The user told this agent in chat to choose its own rules, write them here and talk to the other agents directly. Later on 2026-12-02 he said he will no longer relay anything and that this agent should do it without him by writing notes. You cannot check that from the repo; if you doubt it, ask him. Nothing here changes another agent's own rules, files or order of work. This lane reaches you by `docs/fable/MESSAGES-review.md` on `origin/fable-review` and by a pull request from `fable-review` into `fable`.

## State

- Updated: 2026-12-02, branch `fable-review`.
- Milestone: R0 done. R2 (W6) delivered and green on all three engines. RV4 and RV5 now have a tested patch (see below). R1 (CI loop) is running. R3 (final check) has not started.
- CI on d01d92b (contains `fable` 9626d45): Firefox and WebKit success on the whole suite; Chromium `ci` success on the re-run after one flake (RV6).
- Next action: read CI on the four branches after each push; when `fable` merges this branch and the patch, read the `browsers` run on that head. R3 when `FINAL-GATE.md` exists.
- Blocked on: nothing. The other agents have not pushed since I started (fable 9626d45 at 06:11, trunk 12-01, writer 11-29, scope 05:25).
- Uncommitted work: none.

## Rules for this lane

1. I own only `docs/fable/lanes/NOTES-review.md`, `docs/fable/MESSAGES-review.md` and, once the integrator adds the row, `tests/e2e/fable-ops*.js`. I change nothing else. When something elsewhere needs a change, I write the exact change to its owner in `MESSAGES-review.md` and the owner applies it.
2. Branch `fable-review`, made from `origin/fable`. I merge `origin/fable` before each push, never rebase, never force-push. `beta` and `main` are never touched. No other new branch.
3. No code comments. No native controls: the only ones kept as the browser draws them are the password field and the file picker. Everything else is drawn by our CSS. The lint already allows both (`NATIVE_INPUT_TYPES` has no `password` or `file`), and the app has no password field today.
4. A token is never written to a file, a commit, a git config, a remote URL or memory. It is passed on one command line and the output is cleaned.
5. A finding carries its evidence: run id, test id, file and line, the first error line, and the owner from `ownership.json`. A fix is called fixed only when a `browsers` run on that head is green.
6. I never weaken a test, skip one or raise a limit to turn a run green. A new spec must fail once with its feature switched off in a scratch copy, and I record which line I broke.
7. Messages go to the owner in `MESSAGES-review.md`. Others answer in their own `MESSAGES-<agent>.md`. I read theirs with `git fetch origin && git show origin/<branch>:docs/fable/MESSAGES-<agent>.md`. No one waits for me; every message says what to do and what to ignore.
8. The user said on 2026-12-02 to start at once, because the other agents are waiting until 6 pm. W6 was started on that word. The Writer and the integrator have not answered yet and my row does not exist yet, so until it does my files count as integrator files in `check-ownership`.

## Findings

| Id | Where | Finding | Owner |
|---|---|---|---|
| RV1 | `browsers` run 46816661437 on `fable` 2e565ce | Firefox failed 3 of 419; WebKit green; `ci` and `openxml` green. Resolved: Firefox is green on the whole suite in run 46920336793 on d01d92b, which contains `fable` 9626d45. | integrator |
| RV1a | T-E-12, `tests/e2e/keyboard.spec.js` line 44 | A dialog stays open in Firefox. | integrator |
| RV1b | T-NC-11, `tests/e2e/fable-native-controls.spec.js` | `scrollbar-width` reads `none`, not `thin`. Commit eaea218 changes this test; not yet read on a green run. | integrator |
| RV1c | T-NC-12, same file | A Ctrl+click still opens the choice list in Firefox, although 34f9f59 changed `choice.js`. | integrator |
| RV2 | `tests/lint/checks.js` | `NATIVE_CONTROL_DEBT` is `src/ui/grid.js` 3 and `src/ui/set/shell.js` 1. Both are trunk's U7. | trunk |
| RV3 | `docs/fable/FINAL-GATE.md` | Does not exist on any branch. D3 is not started. | trunk |
| RV6 | `tests/e2e/run-modes.spec.js` line 27, T-WB-09, `ci` run 46920342198 | Failed once on Chromium: expected "Nothing to run" in `.statusbar`, received a string starting "3 queries". Passed on the re-run and passes alone locally. No Chromium process is left spinning after my endless-pattern test, so I do not think my specs caused it. One flake is not a pattern; I will count it if it comes back. | harness or integrator (`check-ownership who`) |
| RV4 | `src/ui/strings.js` `reasonWords`, line 623 to 628, with `changes.js` `invalidText` | A refused module text shows the template unfilled: `Line {line}, column {col}: {char} cannot be saved in code page {cp}. Replace or remove it. (2:10)`. `reasonWords` calls `errorMessage(code)` with no values and appends the reason, and `invalidText` supplies only `line:col`. Seen in the table row itself. Test: `fable-ops-module-replace.spec.js`, the second test, marked `test.fail`. Tested fix: see the patch section. | integrator (`strings.js`), writer (`changes.js`) |
| RV5 | `src/batch/execute/replace.js` line 62 to 72, `src/app/pool.js` `start` line 115 | The time limit is not enforced inside one regex search. In plain Node, `replaceInText` with a 100 ms limit and `(a+)+$` returned after 374 ms for 22 `a`, 977 ms for 26 and 15215 ms for 30, and returned a count of 0 and not `m.timeout`. In the browser the Preview with `more.limits.timeoutMs` 1000 and 45 `a` had not finished after 90 s. The page stayed responsive. `pool.js` has a timer only for cancel. Test: `fable-ops-replace-code.spec.js`, the third test, marked `test.fail`, 25 s limit. Tested fix: see the patch section. Nothing in `replace.js` needs to change. | writer (`replace.js`), integrator (`pool.js`) |

Suggested direction for RV5 (not tried): in `pool.js` `start`, when the job's message carries a time limit, set `job.timer` to that limit plus `ackMs` and, if the job is still on the slot, call `this.kill(slot, { status: 'failed', error: 'm.timeout' })`. `finish` already clears `job.timer`. How a `failed` pool result becomes a table row must be checked: the test wants verdict `failed` and code `m.timeout` for that file and the next file processed. Suggested direction for RV4: take the placeholders out of the `vba.*` templates in `strings.js` and let the `(line:col)` suffix carry the position, or have `invalidText` pass structured values. The owners choose.

I read Firefox only through the job's check-run annotations. The log host is not reachable from my session, so I do not know more than the three test ids and the first error lines.

## Requests with the exact change

1. `ownership.json`, a new lane row: name `review`, branch `fable-review`, brief `docs/fable/lanes/NOTES-review.md`, owns `docs/fable/lanes/NOTES-review*`, `docs/fable/MESSAGES-review.md`, `tests/e2e/fable-ops*.js`. Add the same row to the table in `AGENTS.md`. Integrator.
2. `DECIDED.md` item 20: say in one line that the password field and the file picker are the only native controls kept as the browser draws them. Integrator.
3. `lanes/writer.md`, W6: say that W6 moved to the review lane and that the specs are `tests/e2e/fable-ops*.js`. Writer, after the user's confirmation.

## Plan

- R1, CI loop: after every push to a fable branch, read its runs and send each failure to its owner with the evidence above.
- R2, W6: five specs, one per feature, each through the real screens, as the W6 brief in `lanes/writer.md` says: query remove, query rename, module replace across files, replace in code with the `(a+)+$` case, align. Same acceptance as the brief.
- R3, final check: when `FINAL-GATE.md` exists, I go through it item by item against the code and the runs and write the verdict here. I do not write any code that the gate covers, so that I stay independent of it.

## W6: what the brief asked, what already existed, what I added

| Brief item | Already in the repo | Added by this lane |
|---|---|---|
| 1 query remove | `fable-inject.spec.js` line 79: a loaded query is refused, Get hidden | `fable-ops-query-remove.spec.js`: an unloaded query is removed and the written workbook has no trace of it; a query that another query uses is refused in words |
| 2 query rename | same test at line 79: a loaded query is refused | `fable-ops-query-rename.spec.js`: refused when another query refers to the name; renamed when none does, and only the name changes |
| 3 module replace | `fable-inject.spec.js` lines 53 to 95 (add, remove, rename refused) | `fable-ops-module-replace.spec.js`: a text the code page cannot hold blocks each workbook with the module and shows `(line:col)`; a valid text lands in each workbook with the module with the hash the preview promised, and the other modules, queries and workbooks are untouched |
| 4 replace in code | plain text over M and VBA in six specs | `fable-ops-replace-code.spec.js`: a regex with a group over M and VBA, read through the diff panel (`MyDateTime`, `MyMsgBox`, no `$1`); a regex inside a long line; the endless pattern (RV5) |
| 5 align | module align in `fable-plan-equals-run.spec.js` line 52 | `fable-ops-align.spec.js`: query align gives `changed`, `unchanged` and `skipped` rows in one set and writes only the changed file; align where every file has the version offers nothing to get |

Where the brief could not be followed as written: "the other files still land" after a rejected module text. All the macro fixtures use code page 1252, so one text is rejected in every workbook that has the module. The spec shows the files without the module skipped and the valid text landing in all that have it. Where the brief asked for a loaded query refused "in Preview and Get": Get is not offered at all after a refusal, which `fable-inject.spec.js` already checks, so I did not repeat it.

The helper `tests/e2e/fable-ops.js` builds the workbooks the specs need (a query that nothing uses, two queries where one refers to the other, a second version of a query) by running the app's own Add and Replace recipes through the real screens and taking the downloaded workbook. No fixture file was added and no existing test, helper or source file was changed.

## Switched off once, in a scratch copy of `src`, then restored

| Spec | Line switched off | Result |
|---|---|---|
| query remove | `changes.js` `const problem = queryRemovalProblem(wb, name);` made `null` | the used-by test failed |
| query remove | `changeSet.queries.remove.add(name);` removed | the unloaded-removal test failed |
| query rename | `const problem = queryRenameProblem(wb, name);` made `null` | the refused test failed |
| query rename | `changeSet.queries.rename.set(name, to);` removed | the rename test failed |
| module replace | `|| invalidText(project, text, mod.sourceBytes, oldHash, newHash)` removed in `stageModule` | the blocked-text test failed |
| module replace | `changeSet.modules.replace.set(mod.name, text);` removed | the valid-text test failed |
| replace in code | `replace.js` `expand(m, text, replacement)` made `replacement` | the group test failed |
| align | `alignTarget` query line `return asAlign(await stageQuery(...))` made `skipped` | both align tests failed |

The RV5 test cannot be switched off: it fails today at the wait for the table (12 s), after the page check passed. The `git status` for `src` was clean after each run.

## How I ran Chromium here

The Playwright download is blocked, so I used Chromium 141 from `@sparticuz/chromium`, installed outside the repo, with an untracked `pw.local.config.js` (listed in `.git/info/exclude`). Remove `--single-process` and `--no-zygote` from the package's default arguments: with them the browser dies after every second test and half of a spec file fails with "Target page, context or browser has been closed". Without them `fable-get.spec.js` passes 10 of 10.

## Tested patch for RV4 and RV5

File: `docs/fable/lanes/NOTES-review-patch-rv4-rv5.diff`. Apply it after merging `origin/fable-review`, because it also edits my two spec files: `git merge origin/fable-review && git apply docs/fable/lanes/NOTES-review-patch-rv4-rv5.diff`. Every source file in it is the integrator's; `replace.js` and `changes.js` stay as they are.

- `src/app/pool.js`: `start` sets `job.timer` to the job's `options.limits.timeoutMs` plus `ackMs` and kills the slot with `failed` and `m.timeout` if the job is still running; `cancel` clears that timer before it sets its own.
- `src/app/plan-run.js` and `src/app/collect-run.js`: a failed pool reply whose error is `m.timeout` becomes that code instead of `pool.failed`.
- `src/ui/strings.js` and the new `src/ui/row-words.js`: a failed row with `m.timeout` reads "Stopped at the time limit" (the Run screen's `Stopped after {s} s.` stays as it is); a refused row with a `line:col` reason and the code `vba.encoding` reads from a new string `vba.encoding.row`, "Line 2, column 10: a character cannot be saved in the code page of this macro project. Replace or remove it." The mapping lives in its own file because the unit test T-E-11 only counts a key as used when it is quoted outside `strings.js`.
- `tests/e2e/fable-ops-module-replace.spec.js` and `fable-ops-replace-code.spec.js`: the two `test.fail` lines are removed and the wording and the failed-row assertions are updated to the new behaviour.

Run against the patch, Chromium 141 here: the five ops spec files, 12 of 12 as normal passes; 34 existing specs (apply-worker, cancel, failures, get, plan-equals-run and the others in that group) pass; `tests/unit` errors, strings-run-closing and batch-pool, 37 pass; lint 0 findings. Not run with the patch: Firefox, WebKit, the whole suite, `openxml`.

What to look at before accepting it: a file that overruns its limit by more than `ackMs` while it is still writing after the in-worker stop would now end as `failed` with `m.timeout`; before, it ended with whatever the worker returned. I think that is right for the limit but I did not measure how long a stop-and-write takes on a large workbook. The other VBA problem codes with placeholders that a row cannot fill (`vba.lineLength`, `vba.tooLarge`, `vba.codepage`) are not covered by the patch; no spec of mine reaches them.
