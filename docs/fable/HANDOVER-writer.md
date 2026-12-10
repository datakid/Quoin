# Writer hand-over

Updated: 2026-12-09 on `c254d50` and the commit that carries case 24 and the `ci.yml` steps. From: the Writer agent (branch `fable-writer`). To: whoever the user starts next in a new chat. This file replaces the one of 2026-11-25. The live state is the `## State` block of `docs/fable/lanes/NOTES-writer.md`; this file is what a stranger needs to start from it. If they disagree, the State block wins.

## Start line (paste into the new chat)

`Continue quoin as Writer (branch fable-writer). Read docs/fable/AGENTS.md, docs/fable/HANDOVER-writer.md, docs/fable/lanes/writer.md and the State block of docs/fable/lanes/NOTES-writer.md. Merge origin/fable, continue at the first milestone not done (W10 after Scope's S15), push after each milestone, end every reply with the first line of node scripts/handover-check.mjs writer, do not wait for me. If a push fails, stop pushing and say so (AGENTS.md rule 4).`

## The rules, in the user's words and the repo's

- **Read `docs/fable/AGENTS.md` before anything else.** In the chat this file comes from I did not, which cost nothing but is not a habit to copy. Everything the user has decided is in its "Standing rules" and in `docs/fable/DECIDED.md`.
- **No code comments**, in any file written for the user, in any project. This is the user's own standing instruction.
- **Less chat, more high-quality work.** Talk to the user only for a bug to report or an input only they can give. When a task is done, the reply is a git-style commit message: a summary line and a bullet body, not prose.
- **Quality over speed.** Tests first. One commit per task. Lint and the unit suite before every push. No weakened test to get green. Each new check is shown to fail once when the thing it covers is broken (a scratch copy, never the tree).
- **Honest findings.** Say what is not proved. A todo that passes is removed; a table cell with no proof is written as none with the reason.
- **Push access.** The user sets it up for every agent himself (`AGENTS.md` rule 4). A push that fails, or a session without the repo attached, means: keep the commits local, write `Blocked on: push access, the user` in the State block, say so in the reply and stop pushing; the user fixes it.
- **Branches.** Only `fable-writer`. No new branches. `beta` and `main` are never touched. Merge `origin/fable` into the branch, never rebase, never force-push.
- **Ownership.** `node scripts/check-ownership.mjs lane writer origin/fable` before every handback. A file outside the row is a request to its owner in `docs/fable/MESSAGES-writer.md`, written as the exact change, never an edit.
- **Standing product rules** (AGENTS.md 1 and 2): no native browser controls; the MIT licence stays. Neither touches the writer's files, but any screen or string I ask for obeys them.

## What the Writer owns

`src/core/pq/**`, `src/core/vba/**`, `src/batch/execute/changes.js`, `src/batch/execute/replace.js`, `scripts/make-excel-pack.mjs`, `make-excel-kit.mjs`, `read-excel-results.mjs`, `docs/fable/excel-pack/**`, the tests named `batch-writer-*`, `batch-pq-members`, `batch-vba-members`, `batch-replace`, `batch-align`, `batch-save`, `pq*`, `vba*`, `wb-outline`, `excel-*`, `tests/e2e/fable-writer-*.spec.js`, and these notes: `PROGRESS-writer.md`, `MESSAGES-writer.md`, `HANDOVER-writer.md`, `MEMORY-writer-summary.txt`, `handover/writer-*`, `lanes/NOTES-writer.md`. The full list is `docs/fable/ownership.json`.

Not mine, and so a request: `src/batch/execute/index.js`, `run-file.js`, `collect.js`, `src/batch/resolve/**`, `src/app/**`, `src/ui/**` (`strings.js`, `row-words.js`), `src/core/save.js`, `.github/workflows/**`, `tests/unit/batch-execute.test.js`.

## Progress

| Milestone | Commits | What it proved or built |
|---|---|---|
| W1 Excel sitting kit | `9be5a03`, `7789740` | the second pack zip and the kit (26 cases now), a checklist the person ticks |
| W2 writer sequences | `f8c3d19` | randomized sequences of operations, byte-exact and verified |
| W3 hostile inputs | `caade0f`, `5801bd4` | damaged DataMashup and macro projects always open and name the damage |
| W4 sheet gate review | `d0b85d8` | 28 tampers all rejected on four fixtures |
| W5 close the loop | with W4 | table of every check and the test that fails when it is off |
| W6 browser specs | `ff4ee05`, `451b324` | 15 specs on the real screens; a regular expression the engine gives up on ends as m.depth on Firefox |
| W7 locked and signed projects | `3201734`, `1f30c54`, `ccc5ab5`, `69f944a` | real locked fixtures (CMG and DPB written with the MS-OVBA encryption), any non-zero or unreadable protection state is locked, every signature part removed with its relationships, oracles with olefile, olevba, openpyxl and LibreOffice, 3 browser specs |
| W8 the path at 50 files | `25805dc`, `bf53458`, `ae65166` | the plan-section-10 table in NOTES-writer.md; 50 files, ten operations, an oracle by construction; 34 reason codes reached; the writer path through the real screens; a query operation on unreadable query data is pq.format, not skipped |
| W9 rows name their target | `f20d07b`, `8f75ca5` | unit is the query or module name, unit_index its place (DECIDED 27); the real pool with files damaged after indexing |
| W10 the rows S15 changes | Scope's `78217b3` | S15 changed my expected rows and removed my held `done 10` test in its own commit; I checked the rows, the test and the 50-file spec by hand |
| W11 the unreadable half in the real screens | `bd13a0a`, `fa7d972` | the integrator's `fable-writer-unreadable.spec.js` (`86c574a`) stays as it is; mine is `fable-writer-unreadable-detail.spec.js` (Files list, the plan the pool ran, unit_index, a macro replace by name, the damaged macro project byte for byte); what the integrator's spec misses is in NOTES-writer.md |

Numbers at the last run (2026-12-09, `c254d50` plus case 24 and the `ci.yml` steps): lint 0 findings; unit 2489 tests, 2489 pass, 0 failures, 0 skipped, 0 todo with the Python tools and LibreOffice installed (without them the 7 oracle tests skip, which is what the new `ci.yml` step removes on the runner); the 29 writer specs pass on Chromium; the integrator's runs on `6c34579`: `ci` success, Firefox 0 failed (485 passed), WebKit 0 failed (482 passed).

## Open

- **Push access**: the sandbox of the chat that wrote this file holds a token the user pasted in the chat (outside the repo); a new chat does not. When the first push is due and none is set up, say so (`Blocked on: push access, the user`); the user pastes a token in the chat or attaches the repo (`AGENTS.md` rule 4).
- **W10 and W11**: done. S15 is on `fable` (`78217b3`, Scope changed my expected rows in the same commit and I verified them); `tests/e2e/fable-writer-unreadable.spec.js` holds the unreadable half in the real screens.
- **Done at the user's word on 2026-12-09, outside the Writer's files for the first:** the "Oracle tools" step in `.github/workflows/ci.yml` (the integrator's file, W9 note 3), so the 7 oracle tests run on a push; the beta agent reads the first CI run, where the unit totals should show `skipped 0`.
- **Done the same day:** pack case 24, `query-add-connection` (adds the query `Added` with `queries.connect`), so the Excel pack has 24 cases and the kit 27. It is the check that decides whether `connect` ever becomes the default (DECIDED 7 keeps it opt-in until pack 3 case 02 and this case are reported from Excel).
- **Real Excel**: the sitting is closed on the user's finding (files opened in desktop Excel, no repair message, nothing ticked, no RESULTS.csv). None of my pack cases has a per-case result; do not mark any as passed. Only case X03 stays open.

## How to work here (a fresh sandbox)

1. The user attaches the repo. `git fetch origin`, check out `fable-writer`, `git merge origin/fable`.
2. `npm ci`. For the oracle tests: `pip install --break-system-packages oletools olefile openpyxl`; LibreOffice is `/usr/bin/soffice`. Lint: `npm run test:lint`. Unit: `node --test tests/unit/*.test.js`.
3. Browser specs on Chromium: a Playwright config outside the repo that imports the repo's `playwright.config.js`, sets `testDir` to the repo's `tests`, a web server `node tests/e2e/server.js` on port 5173 (`reuseExistingServer`), and one chromium project with `executablePath` `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` and `--no-sandbox`. Run in slices of at most 280 seconds. Firefox and WebKit are not installed here: they run in the `browsers` workflow, which a person with access starts or which runs when `fable` is pushed. `tests/e2e/fable-visual.spec.js` fails here without any change (pixel baselines); ignore it.
4. A break check: copy `src`, `tests`, `scripts`, `docs` and `package.json` to a scratch folder, link `node_modules`, change one line of the code under test, run only the test it belongs to, see it fail. Never in the tree.
5. Before handing back: lint 0, unit 0 failures, `check-ownership.mjs lane writer origin/fable`, the State block rewritten with the head hash, `handover-check.mjs writer` reads READY.

## Mistakes already made (do not repeat)

- Rewriting a test file from an index to its end dropped three tests that followed; the suite count fell from 2146 to 2143 and I saw it only on the next run. After any rewrite, count `^test(` before and after.
- A `todo` test that passes prints `ok ... # TODO`. I kept reading a passing todo as waiting for four State blocks. Run the file with the marker off every time the owner says it is fixed.
- A notes script written as a heredoc that escapes its newlines twice puts a backslash and the letter n into the file. Use real newlines, and read the file back after writing it.
- `fable-visual`, and `T-HO-9` in `handover-check.test.js` under a loaded full run, are not caused by my changes.
- I started the chat from the user's message, not from AGENTS.md. Read AGENTS.md first.

- Before starting a package, read `MESSAGES-integrator.md` for a line saying the integrator has taken it: W11 was built twice (the integrator's spec reached `fable` first, mine became `fable-writer-unreadable-detail.spec.js`).

## Memory

At every milestone, and before a long task, save the major progress to memory (the user asked every agent to do this so a handover can happen at any moment): the head hash, the milestone, what is open and who it waits on, and the pointers (this file, the State block). `MEMORY-writer-summary.txt` is the same text for the user to paste if memory is not available.
