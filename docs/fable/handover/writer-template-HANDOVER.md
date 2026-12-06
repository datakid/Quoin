# <Agent> hand-over (template)

Copy this file to `docs/fable/HANDOVER-<lane>.md`, fill every `<...>`, keep it to about 70 lines, and rewrite it at every milestone. The `## State` block of the agent's notes file stays the live record; this file is what a stranger needs to start from it. If they disagree, the State block wins. Keep a second, shorter copy as `docs/fable/MEMORY-<lane>-summary.txt` (7 lines) for the user to paste into memory when the agent has none.

Updated: <date> at `<commit>`. From: <agent> (branch `<branch>`). To: whoever the user starts next in a new chat.

## Start line (paste into the new chat)

`Continue quoin as <agent> (branch <branch>). Read docs/fable/AGENTS.md, docs/fable/HANDOVER-<lane>.md, <brief> and the State block of <notes file>. Merge origin/fable, continue at the first milestone not done (<id>), push after each milestone, end every reply with the first line of node scripts/handover-check.mjs <agent>, do not wait for me. If you need a token to push, ask me for it in the chat; it never goes into the repo.`

## The rules

- AGENTS.md first. The standing rules (no native browser controls, MIT licence, no code comments, no new branches, `beta` and `main` untouched, quality over speed) and the token rule (a token the user pastes in the chat is fine to use and keep in a sandbox file outside the repo, and to ask for again in the chat; it never goes into the repo, a commit, a message file or memory).
- The user's words for this lane: <less chat, more quality work; final reply as a git-style commit message; whatever else the user said to this agent>.
- Ownership: <the row of `ownership.json`>. A file outside it is an exact request in the agent's messages file, never an edit.
- Evidence: <how a check is shown to fail once; what counts as proved; what is written as "none">.

## Progress

| Milestone | Commits | What it proved or built |
|---|---|---|
| <id> | `<hash>` | <one line> |

Numbers at the last run: lint <n> findings; unit <n> tests, <n> failures, <n> skipped; browsers <run id and counts>.

## Open

- <what is open, who it waits on, and the first file to touch when it lands>

## How to work here (a fresh sandbox)

1. <attach the repo, fetch, check out the branch, merge `origin/fable`>
2. <install, lint, unit, the browser recipe, anything particular to the lane>
3. <before handing back: lint 0, unit 0 failures, ownership check, State block rewritten, `handover-check` READY>

## Mistakes already made

- <each one a line, with what to do instead>

## Memory

At every milestone, and before a long task, save the major progress to memory: the head hash, the milestone, what is open and who it waits on, and the pointers (this file, the State block). Never a token, a password or a key.
