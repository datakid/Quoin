# DELTA: the `beta` line against `fable`

Written by agent beta, 2026-12-05. Range: `git log --reverse 9afea2a..origin/beta` (70 commits, merge base `9afea2a`). Checked on `origin/fable` f2b8178 and `origin/beta` 6d2783e.

Verdict words: `fable has it`, `beta only`, `different design on fable`, `not for fable`. No group is `not for fable`: `01_PLAN.md` never mentions the workbench, it builds the Set screen and the batch pipeline on top of the base. "Absent" is `git cat-file -e origin/fable:<file>` failing for a file the group added.

## Part 1: beta commits, grouped

| Group | n | Commits | New source files | On fable | Check | Tests added | T-WB ids | Ids found on fable | Verdict | Note |
|---|---|---|---|---|---|---|---|---|---|---|
| WB-23 and WB-24 VBA structure checks, call graph, definitions | 4 | 33bfb18 8308766 37ba3df d49d7ce | refs.js, structure.js, problems-dialog.js | 3 of 3 absent on fable | `git cat-file -e origin/fable:src/core/vba/refs.js` | 5 | T-WB-18, T-WB-23, T-WB-24 | - | beta only |  |
| WB-18 and WB-19 Problems list, Sources inventory and dialog | 4 | 2423e07 a6394d8 1534321 95676d4 | lib-names.js, problems.js, sources.js, sources-dialog.js | 4 of 4 absent on fable | `git cat-file -e origin/fable:src/core/wb/lib-names.js` | 3 | T-WB-18, T-WB-19 | - | beta only |  |
| WB-22 macro outline in the inspector | 1 | b2fdfed | proc-diff.js, outline-panel.js | 2 of 2 absent on fable | `git cat-file -e origin/fable:src/core/vba/proc-diff.js` | 2 | T-WB-14, T-WB-22 | T-WB-14 | beta only |  |
| WB-21 find and replace across queries and macros | 2 | 3602b3a 12ec22c | find.js, find-dialog.js | 2 of 2 absent on fable | `git cat-file -e origin/fable:src/core/wb/find.js` | 2 | T-WB-16, T-WB-21 | - | beta only |  |
| WB-25 and WB-26 macro to query links, run plan, step diff summary | 2 | 702de25 67c3ede | change-summary.js, pq-links.js, step-diff.js | 3 of 3 absent on fable | `git cat-file -e origin/fable:src/app/change-summary.js` | 5 | T-WB-09, T-WB-25, T-WB-26 | T-WB-09 | beta only |  |
| WB-17 dependency lists and graph | 2 | 096eaa3 f33a8fd | graph-layout.js, deps-panel.js, graph-view.js | 3 of 3 absent on fable | `git cat-file -e origin/fable:src/core/wb/graph-layout.js` | 2 | T-WB-17 | - | beta only |  |
| WB-27 performance budgets and fixtures | 3 | 880facc 2c3298c a3c2674 | - | - | - | 3 | T-WB-27 | - | beta only | the many-queries fixture and budget tests; fable measures the batch pipeline instead (`docs/fable/performance.md`). |
| WB-11 navigator | 3 | 64b7c81 424b9de 160955a | nav-model.js, navigator.js | 2 of 2 absent on fable | `git cat-file -e origin/fable:src/core/wb/nav-model.js` | 2 | T-WB-11 | - | beta only |  |
| docs, test fixes, chores | 5 | 102f0db 33b2efd 23047cd d349db6 126de7e | - | - | - | 0 | - | - | beta only; one spec differs | docs and handovers; `d349db6` and `10fe580` fix spec timing: `keyboard.spec.js` differs between the lines (`git diff --stat origin/beta origin/fable -- tests/e2e/keyboard.spec.js`). |
| WB-12 tabs and split editor | 1 | 1772374 | tabs-model.js, tabs.js | 2 of 2 absent on fable | `git cat-file -e origin/fable:src/core/wb/tabs-model.js` | 2 | T-WB-12 | - | beta only |  |
| WB-10 layout, rails, top bar, presets | 6 | 8d96afd 7c1975b 59e72b3 b486a4d ffe96d8 2d6cd4d | layout-presets.js, panes.js | 2 of 2 absent on fable | `git cat-file -e origin/fable:src/core/wb/layout-presets.js` | 3 | T-WB-10 | - | beta only |  |
| WB-16 result dock: tabs, pin, compare, column menu, Get per result | 6 | d6bace6 a9ebc40 5387003 d60b350 17eb8d9 8b7bc06 | compare-results.js, op-history.js, profile.js, view-ops.js, view-steps.js (+3) | 8 of 8 absent on fable | `git cat-file -e origin/fable:src/core/wb/compare-results.js` | 10 | T-WB-15, T-WB-16, T-WB-18 | - | beta only |  |
| WB-14 and WB-15 step cursor, reorder, step operations, history | 5 | 94e52b1 31395e5 7449097 3386bcd 3ec314d | step-delta.js | 1 of 1 absent on fable | `git cat-file -e origin/fable:src/core/wb/step-delta.js` | 4 | T-WB-14, T-WB-15 | T-WB-14 | beta only |  |
| WB-20 M completion, signature help, references (and its revert and merge) | 5 | 4d0bba7 c83f3e8 b6697ad d564eed 92bd1ba | completion.js, editor-intel.js, m-refs.js, autocomplete.js, intel.js (+2) | 7 of 7 absent on fable | `git cat-file -e origin/fable:src/core/wb/completion.js` | 7 | T-WB-16, T-WB-20, T-WB-20a, T-WB-20b, T-WB-20c, T-WB-27 | - | beta only |  |
| WB-28 acceptance: baselines, story, specs, README | 8 | b746341 b6734f0 ecedc1e 432b009 4149d33 6c57b28 2b5678a 40b6381 | - | - | - | 4 | T-WB-10, T-WB-16, T-WB-28 | - | beta only | baselines for 18 workbench states and the acceptance story; fable has its own `fable-visual.spec.js` baselines (`tests/__visual__/fable-*`). |
| File modes restored | 3 | 294fad4 4c4245d ada0449 | - | - | - | 0 | - | - | beta only (chore) | mode bits only, no content: `git diff --summary 294fad4^ 294fad4 | grep -c "mode change"`. |
| other | 1 | 10fe580 | - | - | - | 0 | - | - | beta only | 10fe580 T-E-12: the keyboard spec registers the chooser waiter befor |
| Finish plans B and C, empty-state menu, status line, review of the second agent | 5 | bc5201e 1388dc2 7e87db8 49dc4ce b9a0f6d | - | - | - | 9 | T-WB-02b, T-WB-03b, T-WB-10, T-WB-11b, T-WB-12b, T-WB-15b (+8) | - | beta only | 10 files changed here also exist on fable and differ (shared files that both lines edited, e.g. `styles/app.css`), no new file: `git diff --stat origin/beta origin/fable -- styles/app.css`. |
| Release 0.6.0, licence and the one-time permissions | 3 | daea858 ed26e50 6d2783e | - | - | - | 0 | - | - | fable has it (licence); release is beta only | `LICENSE` and the README License section exist on fable (DECIDED 21): `git cat-file -e origin/fable:LICENSE`. The 0.6.0 version, tag and the one-time permissions are beta only. |
| Styled select lists | 1 | f6eabc8 | select-menu.js | 1 of 1 absent on fable | `git cat-file -e origin/fable:src/ui/select-menu.js` | 2 | - | - | different design on fable | beta keeps the native `<select>` as the control and draws its own popup (`dialogs.js`, `print-preview.js`, `wb/column-tools.js`); fable replaces the control with its own `src/ui/choice.js` (DECIDED 20 and 23). `git cat-file -e origin/beta:src/ui/choice.js` fails. |

Ids found on fable: `T-WB-09` and `T-WB-14` exist on fable from before `9afea2a`; the beta commits added new cases under those two ids (step cursor, run plan), and those cases are not on fable. Every other T-WB id of WB-10 to WB-28 is absent from `tests` on fable (`git grep -c "T-WB-17" origin/fable -- tests` finds nothing). Re-run all of it: `python3` is not needed, this loop prints every absent file:

```
for h in $(git log --reverse --format=%h 9afea2a..origin/beta); do git show --name-status --format= $h | awk '$1=="A" && $2 ~ /^(src|styles)\//{print $2}'; done | sort -u | while read f; do git cat-file -e origin/fable:$f 2>/dev/null && echo present $f || echo absent $f; done | sort | uniq -c -w7
```

## Part 2: what `fable` has that the `beta` line lacks, by module

New on fable (`git diff --name-status --diff-filter=A origin/beta origin/fable -- src styles scripts`, by folder):

| Folder | New files |
|---|---|
| `src/app` | 13 |
| `src/batch/execute` | 8 |
| `scripts` | 7 |
| `src/ui/set` | 4 |
| `src/core/sheet` | 4 |
| `src/batch/resolve` | 4 |
| `src/batch/index` | 4 |
| `src/ui` | 3 |
| `styles` | 1 |
| `src/core/pq` | 1 |
| `src/core/export` | 1 |
| `src/batch/verify` | 1 |
| `src/batch/recipe` | 1 |
| `src/batch` | 1 |

What they are: the batch pipeline (`src/batch/index`, `resolve`, `execute`, `verify`, `recipe`), the pool and run loops (`src/app`), the Set screen (`src/ui/set`), the sheet and table writers (`src/core/sheet`), `choice.js` and `tip.js` (drawn controls), the Excel kit scripts, and 120 added test files (`git diff --name-status --diff-filter=A origin/beta origin/fable -- tests | grep -vc __visual__`).

Only on beta (`--diff-filter=D`): `src/core/wb` 16 files, `src/ui/wb` 15, `src/core/vba` 4, `src/app` 2, `src/ui` 1, and 61 test files (the workbench specs and units).

## Part 3: lines for the README, section "What it does not do"

The README is the docs lane's file, so these are for it to paste. They list what the `beta` line has and this version does not; the user plans that work after the Fable plan is finished.

- The single-file workbench of the `beta` line (0.6.0) is not here: the navigator, tabs and split editor, step reorder, step operations and history, the result dock with pin, compare and column menu, the dependency graph, the Problems list, the Sources inventory, and find and replace across queries and macros. `docs/fable/beta/DELTA.md` lists each group of commits.
- The macro analysis of the `beta` line is not here: the macro outline, the VBA structure checks, the call graph, the links from macros to queries and the run plan.
- M completion, signature help and references from the `beta` line are not here.

## Select lists (B4)

`main` keeps the native `<select>` as the control and draws its own popup (`src/ui/select-menu.js`, 211 lines, with 77 lines of CSS in `styles/app.css` and 9 in `styles/print.css`; commit `f6eabc8`). `fable` replaces the control with `src/ui/choice.js` (a combobox button and a listbox). Nothing on `main` is judged. "Test" is a test on `fable`, or `none`. Checked on `origin/main` and `fable` 97b8f5a.

| Behaviour | `main` | `fable` `choice.js` | Test on `fable` |
|---|---|---|---|
| Opens on click, and a second click closes it | yes | yes | T-NC-5 (opens); closing by a second click: none |
| Opens on Enter and Space | yes | yes (Space: the list stays open, a second Space picks, T-NC-13) | T-NC-5, T-NC-13 |
| Opens on ArrowDown or ArrowUp | no (the native select changes value) | yes (select-only combobox pattern) | T-NC-5 |
| Opens on F4 and on Alt+ArrowDown | yes | Alt+ArrowDown yes (it opens like ArrowDown); F4 no | none |
| Ctrl, Meta or Alt click does not open | yes | yes | T-NC-12 |
| Escape closes the list and nothing else, no change event | yes | yes | T-NC-6 |
| A press outside closes it, old value kept, no change event | yes | yes (DECIDED item 23) | T-NC-17, T-NC-6 |
| Tab commits the highlighted option | yes | yes (item 23) | none |
| Blur closes it | yes | yes | none |
| A scroll outside the list closes it, a scroll inside does not | yes | yes | none |
| A resize closes it | yes | yes | none |
| Closes when its control leaves the page | yes (checked on the next key and on blur) | Chromium: yes, through blur (I removed a focused control with the list open and the list was gone); Firefox and WebKit: not measured | none |
| Arrow keys skip disabled options and wrap | wraps | stops at the ends, as a native select does; no disabled options | T-CHOICE-1 (ends) |
| Disabled options and group headings | yes | no: `choice` takes `[value, text]` pairs; no current choice has either | none |
| Home, End, PageUp and PageDown | yes (page is 8) | yes (page is 10) | T-CHOICE-1 |
| Type-ahead: a 700 ms window, a repeated letter cycles | yes | yes | T-CHOICE-2, T-NC-7 |
| Space picks only when nothing was typed | yes | yes | none |
| Alt+ArrowUp with the list open picks the active option and closes | yes | yes (A1, item 23) | T-NC-16 |
| Alt+ArrowDown with the list open picks and closes | yes | no: it moves down | none (not in item 23) |
| The pointer moves the highlight | yes | yes | none |
| A click on an option picks it and focus stays on the control | yes | yes | T-NC-8 |
| Long list scrolls and keeps the active option in view | yes (maximum 20 rem) | yes (maximum 320 px) | T-NC-7 |
| Stays inside the window | flips above when it does not fit below, clamped to the edges (`placeBelow`) | the same (`placeList`) | T-CHOICE-3, T-NC-8 |
| The list is at least as wide as the control | yes | yes | none |
| A mark on the chosen option and an arrow on the control | yes | yes | none (visual baselines) |
| Names for assistive technology | native select plus `aria-haspopup`, `aria-activedescendant`, `aria-controls`; listbox and options named | combobox button with `aria-expanded`, `aria-haspopup`, `aria-controls`, `aria-activedescendant`; listbox and options named | T-NC-5, `tests/a11y` |
| A change reaches the page | `input` and `change` on the select | `change` on the button and the `onChange` callback; no `input` event | T-NC-16 counts one `change` |
| Forced colours | the select goes back to the system look; the active option gets a 2 px `Highlight` outline | `ButtonFace`, `ButtonText` and `Highlight` colours on control, list and active option | none |
| Touch | option rows have the control height; no extra rule | the same | none |
| Right to left | not handled (the arrow is placed from the left) | not handled | none; the app has no right-to-left mode |

What `choice` lacks that a person could notice: F4 to open, Alt+ArrowDown to pick with the list open, disabled options and group headings, the `input` event, and closing when the control leaves the page in Firefox and WebKit (unmeasured). No choice in `fable` needs the second and third, and item 23 names only Alt+ArrowUp, so I changed nothing: each is a request for the user's decision, not built. Behaviours with no test (Tab, blur, scroll, resize, forced colours, width, a second click): the code does them; a test for each is not part of the plan.
