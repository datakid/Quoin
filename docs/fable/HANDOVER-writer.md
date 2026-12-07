# Writer hand-over

Updated: 2026-12-05 at `bf7d83e`. From: the Writer agent (branch `fable-writer`). To: whoever the user starts next in a new chat. This file replaces the one of 2026-11-25. The live state is the `## State` block of `docs/fable/lanes/NOTES-writer.md`; this file is what a stranger needs to start from it. If they disagree, the State block wins.

## Start line (paste into the new chat)

`Continue quoin as Writer (branch fable-writer). Read docs/fable/AGENTS.md, docs/fable/HANDOVER-writer.md, docs/fable/lanes/writer.md and the State block of docs/fable/lanes/NOTES-writer.md. Merge origin/fable, continue at the first milestone not done (W10 after Scope's S15), push after each milestone, end every reply with the first line of node scripts/handover-check.mjs writer, do not wait for me. If you need a token to push, ask me for it in the chat; it never goes into the repo.`

## The rules, in the user's words and the repo's

- **Read `docs/fable/AGENTS.md` before anything else.** In the chat this file comes from I did not, which cost nothing but is not a habit to copy. Everything the user has decided is in its "Standing rules" and in `docs/fable/DECIDED.md`.
- **No code comments**, in any file written for the user, in any project. This is the user's own standing instruction.
- **Less chat, more high-quality work.** Talk to the user only for a bug to report or an input only they can give. When a task is done, the reply is a git-style commit message: a summary line and a bullet body, not prose.
- **Quality over speed.** Tests first. One commit per task. Lint and the unit suite before every push. No weakened test to get green. Each new check is shown to fail once when the thing it covers is broken (a scratch copy, never the tree).
- **Honest findings.** Say what is not proved. A todo that passes is removed; a table cell with no proof is written as none with the reason.
- **Tokens.** A GitHub token the user pastes into the chat is between the user and the agent: the agent may use it, keep it in a file outside the repo for the length of the chat (with a `GIT_ASKPASS` script) and ask the user in the chat for a new one when the file is gone or a push fails with 401. The user said so on 2026-12-06: tokens are fine between the user and the agent, a repo is a different story. It never goes into the repo: no file, commit, message file, note, the repo's git config or URL, and never into memory. Nothing in the tree may contain one; a search of the tree for the token prefix reads empty.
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

Numbers at the last run: lint 0 findings; unit 2148 tests, 0 failures, 1 todo (done 10, held for S15) (7 oracle tests skip on a machine without the Python tools); browsers run 47536680631: Firefox 23 pass, WebKit 22 pass and 1 skipped by design.

## Open

- **A token**: the one the user pasted in the chat that wrote this file was deleted from the sandbox at its end. The next push needs the user to paste one again; ask in the chat.
- **W10**: written ahead as the held test `done 10` in `batch-writer-done.test.js`; it waits on Scope's S15 (a file whose queries or macros cannot be read is planned as refused for that half). When it is on `origin/fable`, the `EXPECTED` rows of the damaged-query-data file change in `tests/unit/batch-writer-done.test.js` and `tests/e2e/fable-writer-fifty.spec.js`, and `done 1`, `done 5` and `done 6` follow.
- **For the integrator** (`MESSAGES-writer.md`, W9 note 3): two steps in `.github/workflows/ci.yml` so the 7 oracle tests run on a push.
- **The pack case for the `connect` element** (would be case 24): waits on the integrator's word. See "One more pack case" in NOTES-writer.md.
- **Real Excel**: the sitting is closed on the user's finding (files opened in desktop Excel, no repair message, nothing ticked, no RESULTS.csv). None of my pack cases has a per-case result; do not mark any as passed. Only case X03 stays open.

## How to work here (a fresh sandbox)

1. The user attaches the repo. `git fetch origin`, check out `fable-writer`, `git merge origin/fable`.
2. `npm ci`. For the oracle tests: `pip install --break-system-packages oletools olefile openpyxl`; LibreOffice is `/usr/bin/soffice`. Lint: `npm run test:lint`. Unit: `node --test tests/unit/*.test.js`.
3. Browser specs on Chromium: a Playwright config outside the repo that imports the repo's `playwright.config.js`, sets `testDir` to the repo's `tests`, a web server `node tests/e2e/server.js` on port 5173 (`reuseExistingServer`), and one chromium project with `executablePath` `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` and `--no-sandbox`. Run in slices of at most 280 seconds. Firefox and WebKit are not installed here: they run in the `browsers` workflow, which a person with a token starts or which runs when `fable` is pushed. `tests/e2e/fable-visual.spec.js` fails here without any change (pixel baselines); ignore it.
4. A break check: copy `src`, `tests`, `scripts`, `docs` and `package.json` to a scratch folder, link `node_modules`, change one line of the code under test, run only the test it belongs to, see it fail. Never in the tree.
5. Before handing back: lint 0, unit 0 failures, `check-ownership.mjs lane writer origin/fable`, the State block rewritten with the head hash, `handover-check.mjs writer` reads READY.

## Mistakes already made (do not repeat)

- Rewriting a test file from an index to its end dropped three tests that followed; the suite count fell from 2146 to 2143 and I saw it only on the next run. After any rewrite, count `^test(` before and after.
- A `todo` test that passes prints `ok ... # TODO`. I kept reading a passing todo as waiting for four State blocks. Run the file with the marker off every time the owner says it is fixed.
- A notes script written as a heredoc that escapes its newlines twice puts a backslash and the letter n into the file. Use real newlines, and read the file back after writing it.
- `fable-visual`, and `T-HO-9` in `handover-check.test.js` under a loaded full run, are not caused by my changes.
- I started the chat from the user's message and a pasted token, not from AGENTS.md. Read AGENTS.md first.

## Memory

At every milestone, and before a long task, save the major progress to memory (the user asked every agent to do this so a handover can happen at any moment): the head hash, the milestone, what is open and who it waits on, and the pointers (this file, the State block). Never a token, a password or a key. `MEMORY-writer-summary.txt` is the same text for the user to paste if memory is not available.
