# Notes: writer lane

## State

Updated: 2026-12-09 at 9da94b0
Milestone: W1 to W11 done and pushed; nothing in progress. On the merge 9da94b0 (the integrator's final code head 6c34579 plus notes; the last merge brought agent beta's notes only, no code): lint 0 findings, unit 2468 tests, 2461 pass, 0 fail, 7 skipped, 0 todo; the 29 writer browser specs pass on Chromium here (12 and 17 in two slices); Firefox and WebKit are the integrator's runs on 6c34579 (0 failed). The integrator's `mashupBlocked` in `changes.js` (my file, applied by them for S16-2) is held by S15 and S16-2 of the unit tests: replaced by `() => false` in a scratch copy it fails both
Last green commit on my branch: 9da94b0
Next action: read the "To Writer" lines of `docs/fable/MESSAGES-integrator.md` after `git fetch origin` and `git merge origin/fable`; the integrator's last word is no job for the Writer unless a merge brings one, so with none, run `node scripts/handover-check.mjs writer` and report READY; owed by the integrator and not by me: the `ci.yml` oracle steps (W9 note 3) and the word on the pack case for `connect`; the Excel sitting is closed on the person's finding of 2026-12-05 and only case X03 stays open
Blocked on: none
Uncommitted work: none

## Milestones

| milestone | commit | evidence |
|---|---|---|
| Oracles on the head with the real tools | none (run only) | 2026-12-09 on `9da94b0`: after `pip install --break-system-packages oletools olefile openpyxl` with LibreOffice at `/usr/bin/soffice`, the four oracle files (`oracle`, `vba-locked`, `vba-signature`, `export`) give 35 tests, 35 pass, 0 skipped, and the whole unit suite gives 2468 tests, 2468 pass, 0 fail, 0 skipped, 0 todo; so the 7 tests that `ci.yml` skips for want of the tools hold on the integrator's final code head, including after S16-2 and S16-4 changed `changes.js` and `collect.js` |
| Pickup on the head of `fable` | none (no source change of mine) | 2026-12-09 at `24bcff4`: lint 0, unit 2468 tests, 2461 pass, 0 fail, 7 skipped, 0 todo; the 29 writer specs pass on Chromium; the integrator's `mashupBlocked` (S16-2) set to `() => false` in a scratch copy fails 2 of 246 tests (S15 and S16-2) in the writer, pins, resolve-unreadable and execute files, so a change in my file is held by a test that fails without it |
| W1 Excel sitting kit | `9be5a03`, `7789740` (second pack committed) | `scripts/make-excel-kit.mjs`, `scripts/read-excel-results.mjs`, `excel-kit.test.js` and `excel-kit-results.test.js`: 21 tests pass, 1 todo; nine mutations of the two scripts all caught; lint 0; unit 1853 tests, 1847 pass, 0 fail, 5 skipped, 1 todo. Read as a person with only desktop Excel, using the real first pack and the real second pack: see below |
| W2 writer sequences, randomized | `f8c3d19` | `tests/unit/batch-writer-fuzz.test.js`: 300 seeded cases over 9 fixtures, 9 tests pass in about 11 s; first run wrote about 700 steps and refused or left unchanged about 440, across every operation; seven one-line breaks in `changes.js` all caught, each failure naming its seed, fixture and step; unit 1862 tests, 1856 pass, 0 fail, 5 skipped, 1 todo; lint 0 |
| W3 hostile inputs | `caade0f` | `pq-hostile.test.js` (7 distinct DataMashup parts) and `vba-hostile.test.js` (6 distinct compound files): 22 tests pass in about 4 s; no defect in `pq/**` or `vba/**`; one finding for `workbook.js`, below; breaking a guard so it throws an uncaught `TypeError` or `RangeError` fails the tests; unit 1884 tests, 1878 pass, 0 fail, 5 skipped, 1 todo; lint 0 |
| W4 review of the sheet gate | `d0b85d8` | `repro-sheet-gap.mjs` now has 28 tampers and takes a fixture; all rejected on four fixtures; sheet adds on 15 fixtures, 30 runs, change exactly the four declared parts plus the new sheet parts; Finding 5 fixed; `repro-sheet-limits.mjs`; two requests for Scope in `MESSAGES-writer.md`, none blocking |
| W3 follow-up, DECIDED item 18 | `5801bd4` | the workbook-level case of `pq-hostile.test.js` now requires that a damaged query part never rejects the workbook, that unreadable data names its reason and lists no queries, and that some case is unreadable; run against `workbook.js` from `765fd12` it fails with 12 rejected workbooks (`zip.inflate`, `xml.parse`, `limit.entry`), on the fix it passes; lint 0; unit 2037 tests, 2031 pass, 0 fail, 5 skipped, 1 todo |
| W6 on Firefox and WebKit | `451b324` | the browsers workflow on 20c4d89 failed one writer spec on each engine, the slow regular expression. Measured on CI with a temporary probe spec (`f8c3f16`, removed in `53cc05a`): Firefox runs `(a+)+$` for about 4.5 s and throws `InternalError: too much recursion`, so the file read `failed internal`; WebKit returns no match in about 0.8 s at every length, so there is nothing to stop. Fix in `replace.js`: an `InternalError` or `RangeError` from the engine is `m.depth` ("Stopped: recursion is too deep."), anything else passes through, a deadline stays `m.timeout`. Spec: `m.timeout` on Chromium, `m.timeout` or `m.depth` on Firefox, skipped on WebKit with the reason in its call. Five unit tests in `batch-replace.test.js`: three fail without the change, and making every `Error` count as an engine stop fails four. Browsers run on 451b324: Firefox 15 pass, WebKit 14 pass and 1 skipped; lint 0; unit 2063 tests, 2057 pass, 0 fail, 5 skipped, 1 todo |
| Locked macro project, real fixtures (ROADMAP: writer next package) | `3201734` | `tests/unit/vba-locked.test.js`: the PROJECT stream's `CMG` and `DPB` of `mixed.xlsm` are rewritten with the MS-OVBA encryption, so the reader, the index, `writeVbaProject` and `executeFile` run on a real locked compound file, not a hand-set flag. Two gaps found and fixed in `vba-project.js` and `project-stream.js`: `locked` is now any non-zero or undecodable protection state (before, bit 2 alone, bits above 7 and an empty `CMG=""` read as writable), and the state is unsigned 32-bit (a top bit came back negative). Nine tests; four fail on the old code, and a copy where `locked` is always false fails eight |
| Signature removal corner cases | this commit | `tests/unit/vba-signature.test.js` and one more test in `vba-locked.test.js`: all three signature part variants, linked and unlinked, are removed with their relationships and content types and a non-signature relationship stays; add and remove need confirmation; a query change keeps the project and signature parts byte for byte; a signed and locked workbook is refused as `vba.locked` whatever the confirmation. No source change was needed; each test fails under its own mutation (scratch copy) |
| W9 what W8 left, rows that name their target | `f20d07b`, `8f75ca5` | `unit` is the query or module name and `unit_index` its place in the file's own list (`DECIDED.md` 27): `changes.js` `reportRow`, `done 2` and `done 9`, the Preview and `report.csv` at 50 files in `fable-writer-fifty.spec.js`; the real pool with files damaged after indexing, for a query and for a module recipe, `fable-writer-damaged.spec.js` (2 specs, each break fails one). The `codes 2b` todo is gone. For the integrator: W9 notes 1 and 2 in `MESSAGES-writer.md` (a test of theirs and the `cancelled` rows) |
| W10 the rows S15 changes | Scope's `78217b3` (S15), verified by me | S15 changed my `EXPECTED` rows and `done 10` in the same commit and removed the todo, as the roadmap allowed; I checked it: the damaged-query-data file is refused as `pq.format` for a query replace by pattern, align and replace in code (one more row for the half it cannot read), the damaged-macro-project file likewise with `cfb.header`, `done 10` passes with no marker, `batch-writer-done.test.js` 14 of 14 and `fable-writer-fifty.spec.js` 3 of 3 pass |
| W11 the unreadable half in the real screens | `bd13a0a`, merge `fa7d972` | the integrator built the same package in parallel and merged it first (`86c574a`, `tests/e2e/fable-writer-unreadable.spec.js`: four files including one with both halves damaged, three recipes, words, release, `report.csv`); it stays at that path unchanged. Mine moved to `tests/e2e/fable-writer-unreadable-detail.spec.js` (3 specs) and adds what theirs does not state: the Files list reads Ready, one word per file; the plan the pool ran (the action of the unreadable half is planned, not skipped); `unit_index` in `report.csv` (0 for the half that cannot be read, the place for a named target); a macro replace by name; the damaged macro project of a file with a changed query half comes out byte for byte; the changed module reads back; the grid is read by file and unit, not by row index. Against `resolve.js` from before S15 (`f6da028`) two of mine fail (the macro replace by name passes either way, a named target already refused at the executor); a break (an unreadable half given a place of 1) fails all three; browsers run 47993341629 on e7d32db: Firefox 26 pass, WebKit 25 pass and 1 skipped (that run had mine under its first name) | **What the integrator's spec misses** (the last thing W11 asked of me; read in full, run on Chromium here and on Firefox and WebKit in run 48163301952, all green): it reads the refused words from the grid by position (`rowAt(i)[5]` with `i` an index into the rows that are not `unchanged`), which holds only while the grid hides exactly the `unchanged` rows and shows the rest in plan order, so a second hidden kind of row would read the wrong cell without failing the spec; it does not check the Files list (one word per file) or the plan the pool ran; it states unit but not `unit_index` (0 for the half that cannot be read, the place of a named target); it has no macro replace by name, no align recipe and no named query operation against the damaged halves (the Node tests `done 6` and `done 10` state those, no real-engine spec does for align); it does not read a changed output back or compare the damaged macro project of a file with a changed query half byte for byte; and nothing in either spec stops a run halfway over files with unreadable halves, which `done 7` states in Node only. The detail spec covers the first five and the last two but one; align by name and a cancel over unreadable halves remain stated in Node only.
| W8 the query and module path against plan section 10 | `25805dc`, `bf53458`, `ae65166` | the table is in "W8 table" below the milestones; `batch-writer-done.test.js` (11 tests: rows 1 to 8, 50 files, ten operations, oracle by construction), `batch-writer-codes.test.js` (7 tests: row 10, 34 codes), `fable-writer-fifty.spec.js` (3 specs through the real screens). Fixed in my lane: a query operation on unreadable query data is refused as `pq.format`, not skipped. Found for others: requests 1 to 5 in `MESSAGES-writer.md` (six rows with unfilled braces, five of them closed by Scope's `1581a8d`, the plan's silence about unreadable members, report rows without a target name, one missing real-pool case). Every break in a scratch copy fails the test it belongs to (23 breaks across the three files); the memory row's earlier limit (a leak of the outputs alone) is closed by `done 8` as tightened in `batch-writer-done.test.js` |
| W7 locked and signed macro projects | `1f30c54`, `ccc5ab5` | units in `vba-locked.test.js` (10) and `vba-signature.test.js` (9) on real fixtures; `tests/e2e/fable-writer-locked-signed.spec.js` (3 specs) through the real screens: a locked project is refused with its wording and is not in the zip, a signed and locked file is not counted as losing its signature, empty, Agile, V3 and invalid signatures are counted once for the set and every signature part is gone from the outputs, and an unchanged signed module asks nothing. Each check broken once in a scratch copy and failing (locked never true, unlinked Agile and V3 part left behind, unchanged check removed; the lock-before-confirmation order is held by the unit `T-VBA-LOCK-10` only). Browsers run on 35188c8: Firefox 18 pass, WebKit 17 pass and 1 skipped. Oracles with the real tools: olefile, olevba and an independent Python decryption of `CMG` and `DPB` on the locked fixture, and zipfile, openpyxl, olevba and LibreOffice on a signature-removed workbook; unit suite 2094 tests, 0 skipped, 1 todo |\n| Real Excel, what it says about my pack cases | none (reading only) | the person's finding of 2026-12-05, recorded by the integrator: every file of the kit and of a second set opened in desktop Excel with no repair message and looked right; no `RESULTS.csv`, nothing ticked. So the look-for lines of my cases are not recorded as checked: the codeName of a new sheet in a macro workbook (Alt+F11), the signature dialog on the signed copy, the locked-project refusal, and what Excel does when a tab is renamed with the 16-emoji name (does it stop at 15). `docs/observations.md` says no per-case result is recorded and its MX rows read Not run; it does not list these four by name. I do not mark any as passed |
| Pack case 23, 16-emoji sheet name | `afbc48b` | `new-sheet-emoji-name`: transform to a new sheet named with 16 emoji over `pq_simple.xlsx`; the output has the first 15 emoji and the first 14 plus `-2`, each at most 31 UTF-16 units; `recipe/sheet-name.txt` holds the emoji to paste; the checklist asks for a rename in Excel and what Excel does. Two new tests, each failing when the `name` option or the text file is removed (scratch copy); pack 23 cases and 28 outputs, kit 26 cases; `--only=writer-added` builds 10 cases. Findings 3 and 4 were already cases (`new-sheet-macro-workbook`, `new-sheet-signed-workbook`) |
| W6 browser specs for the writer features | `ff4ee05` | five specs, 15 tests, `tests/e2e/fable-writer-*.spec.js`: 15 pass on Chromium here since `6421ccd` (the integrator removed the two `fixme` when RV4 and RV5 landed: the per-job deadline in `pool.js`, and a `vba.encoding.row` string with only line and column); on 2026-12-03 each of the two was shown to fail when its fix is undone in a scratch copy (deadline off: the `m.timeout` spec fails; row words pointed at the old template: both module specs fail); each spec fails when its feature is broken in a scratch copy; lint 0; unit 1971 tests, 1965 pass, 0 fail, 5 skipped, 1 todo |
| W5 close the loop | done with this push | the table of every check and its test is under Item 3 below; W2 found nothing for another owner; W3 found one (`workbook.js`, above); the final `HAND BACK` line is below |

### W1: what I found, and what I changed in START-HERE.md after reading the kit

The kit built with the real first pack and the real second pack reads as one list: 25 cases, one `CHECKLIST.md`, one `RESULTS.csv`. What I changed after reading it as someone with only desktop Excel:

- The text shared with the README said to write the Excel line "at the top of the checklist" and to "leave its box empty" for a step that cannot be done. In the kit the answer goes in `RESULTS.csv`, so those two sentences contradicted it. The shared text is now neutral, and the kit says where to write: the `note` cell of the row `excel-edition-and-version`, and `cannot` in the cell.
- The combined checklist still carried the pass and fail boxes of the first pack, the per-line boxes of the second and its `Saw:` lines: two places to record. They are gone; each case ends with "Record the result in `RESULTS.csv`, row `<case>`", and a test checks that every case names its row exactly once and that no box is left.
- Scope's note on which Excel can do what (what `[needs refresh]` and `[needs VBA editor]` mean) lived in the header the kit drops. It is carried over from Scope's own checklist, with its last sentence pointed at `RESULTS.csv`.
- Added how to save the file: CSV under the same name, keep the CSV format if Excel asks.

### W1: the second pack

The problem: `scripts/make-excel-pack-scope.mjs` builds X01 to X03 with the in-place writer and Excel compute that `b01773e` took out of the tree on purpose, so on `fable` it stops at `refused.excelComputeHeld`. The integrator's answer (brief, W1 item 4): build it where that code is and ship it as a file. Done: built from `fable-scope` at `a73dd99` in a scratch worktree under `/tmp`, rebuilt and compared (the same bytes: 63399, SHA-256 `27a45271929445eb3ee6c9c29dd998585a03247b3c289d6d480648573aa7cd9d`), committed as `docs/fable/excel-pack/quoin-excel-pack-scope.zip` and nothing else from `a73dd99`. `make-excel-kit.mjs` uses it when `--scope-zip` is not given, so `node scripts/make-excel-kit.mjs /tmp/kit.zip` builds the 25-case kit. Evidence: `excel-kit.test.js` 25 tests pass, no `todo`; three new tests pin the zip's hash and file list, check that the kit carries every file of it unchanged, and run the command with no flags. Each fails when one byte of the zip changes, when the default path is broken, or when the default goes back to running the script (scratch copy, `scripts/make-excel-kit.mjs`).

### W2: what it found

No defect: every invariant held on the first run and on each rerun, so the writer paths are consistent under these chains. Three checks that the test is not empty: a count of what each step did (about 700 wrote a file; about 440 were refused or changed nothing, among them 37 adds to a workbook with no query data, 85 module renames refused as unsupported, 30 removals and 35 renames of loaded queries refused, and 11 refusals for a signature that was not confirmed); seven one-line breaks in `changes.js` (rename target, remove, replace and add of a query, replace, add and remove of a module), all caught; and the failure message, which carries the seed, the fixture, the step number and the operation. One mutation, a trailing newline on an added query, is not caught because the section serializer trims it.

Limit: only `xw_macro04.xlsm` is signed among the nine fixtures, so signature refusals are rare in the run. `batch-writer-corpus.test.js` covers them on both signed workbooks.

### W3: what it found

Method: for every distinct `DataMashup` and compound file in the fixtures, 60 truncations, 60 single-bit flips, and every length, count, offset and sector field set to `0`, `1`, `0x7FFFFFFF`, `0x80000000`, `0xFFFFFFFD`, `0xFFFFFFFE` and `0xFFFFFFFF`. For the DataMashup that is its four lengths, the package zip's size, count and offset fields and the metadata lengths. For the compound file it is the header, the FAT, MiniFAT and directory entry fields, and the chunk headers of the compressed streams. A readable DataMashup is rebuilt and a readable project is rewritten, and neither may grow beyond the size limits. In one run: DataMashup 873 normal results and about 960 refusals in the first count, compound files 4,560 normal results and about 6,400 refusals across eleven codes. Invariant: a refusal with a code, or a normal result; never an uncaught error of another type; under 2 seconds; no output beyond the ratio limit. Nothing violated it in `pq/**` or `vba/**`: no defect to fix in my files.

One finding, in a file I do not own (`src/core/workbook.js`, integrator). Of 1,200 single-bit flips in the DataMashup of five fixtures, 321 make `openWorkbook` reject (`xml.parse` 252, `zip.crc` 36, `zip.inflate` 15, `zip.size` 6, `pq.section` 5, `zip.local` 4, `limit.entry` 2, `zip.range` 1) and only 17 open with `wb.mashup.error` recorded. Only `parseDataMashup` is inside the `try`; `readSection`, `splitSection` and `parseMetadata` run after it, so an error from the section or metadata part escapes. Every rejection carries a code, so the W3 invariant holds, but a workbook with a slightly damaged query part cannot be opened at all, not even for its macros or its other sheets, while the same damage found earlier is recorded as `mashup.error` and the workbook opens. Checked in a scratch copy with this change: all 338 damaged cases open with `mashup.error` set and none rejects; `workbook`, `batch-index`, `batch-inspect`, `batch-pq-members`, `batch-writer-corpus`, `pq-hostile` and `pq` tests, 172, all pass.

```diff
diff --git a/src/core/workbook.js bsrc/core/workbook.js
index c9b9c8d..67b4ee4 100644
--- a/src/core/workbook.js
+++ bsrc/core/workbook.js
@@ -175,20 +175,27 @@ async function loadMashup(wb) {
     const body = doc.root.text();
     const firstBreak = body.search(/[\r\n]/);
     const lineLength = firstBreak >= 0 ? body.slice(0, firstBreak).length : 0;
-    let model;
+    let bytes;
     try {
-      model = parseDataMashup(base64Decode(body), wb.limits);
+      bytes = base64Decode(body);
     } catch (e) {
-      if (e instanceof QuoinError) {
-        wb.mashup = { part, error: e.code, detail: e.message };
-        return;
-      }
       wb.mashup = { part, error: 'pq.base64', detail: String(e && e.message) };
       return;
     }
-    const section = await readSection(model);
-    const split = splitSection(section.text);
-    const meta = parseMetadata(model.metadata.xml);
+    let model;
+    let section;
+    let split;
+    let meta;
+    try {
+      model = parseDataMashup(bytes, wb.limits);
+      section = await readSection(model);
+      split = splitSection(section.text);
+      meta = parseMetadata(model.metadata.xml);
+    } catch (e) {
+      if (!(e instanceof QuoinError)) throw e;
+      wb.mashup = { part, error: e.code, detail: e.message };
+      return;
+    }
     wb.mashup = { part, text: t, doc, lineLength, model, section, split, meta, error: null };
     for (const w of model.warnings) wb.warnings.push({ code: w, part });
     buildQueries(wb);
```

If this is applied, the workbook-level test in `pq-hostile.test.js` should require that none of these cases rejects; I will tighten it when it is on `fable`.

## Waiting on others

| item | owner | what turns it green |
|---|---|---|
| pack case for the `connect` element (would now be case 24) | integrator's word | "One more pack case" below |
| the 7 oracle tests skip on the runner (no Python tools, no LibreOffice), so no independent reader looks at the writer's bytes on a push | integrator, `.github/workflows/ci.yml` | W9 note 3: two steps, written out; the skipped count then reads 0 |

## How to run the browser specs here

The repo's Playwright wants Chromium 1194 and this sandbox has a different build, so use a config outside the repo. With `/opt/pw-browsers/chromium-*/chrome-linux64/chrome` present, write `/tmp/pwcfg.mjs`:

```js
import base from '/home/claude/quoin/playwright.config.js';
export default {
  ...base,
  testDir: '/home/claude/quoin/tests',
  webServer: { command: 'node tests/e2e/server.js', cwd: '/home/claude/quoin', url: 'http://localhost:5173/index.html', reuseExistingServer: true, timeout: 20000 },
  projects: [{ name: 'chromium', use: { browserName: 'chromium', launchOptions: { executablePath: '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome', args: ['--no-sandbox'] } } }]
};
```

then `npm ci` once in the clone (lint needs `acorn`); for the oracle tests run `pip install --break-system-packages oletools olefile openpyxl` (LibreOffice is already at `/usr/bin/soffice`), and the five skipped oracles run, and `npx playwright test -c /tmp/pwcfg.mjs tests/e2e/fable-writer-*.spec.js` in two slices of at most 280 seconds each. Check the folder name under `/opt/pw-browsers`. Tests that derive a workbook use Quoin's own writer in the spec (`derive`), so a run needs no extra files. A mutation check copies `src tests scripts docs` to a scratch folder, points a second config at it, breaks one line, runs one spec and restores it.

## Earlier queue (done before the milestones replaced it)

| item | commit | verified |
|---|---|---|
| 1 merge `origin/fable`, run the ownership check | `8189766` | `check-ownership map` ok; `lane writer origin/fable` lists only `src/batch/execute/index.js` and `tests/unit/batch-execute.test.js`, both accepted by the integrator |
| 2 split `module-excel-made` into three cases | `135fbe5` | pack tests 23 pass; lint 0; 22 cases, 27 outputs; the later cases move up by two |
| 3 check audit of `src/core/pq/**` and `src/core/vba/**` | `4e69548`, `41248a6`, `0062158` | table below; unit 1779 tests, 1774 pass, 0 fail, 5 skipped; lint 0 |
| 4 corpus gap check | `25af289`, `0354191` | corpus file 54 tests, all pass; unit 1801 tests, 1796 pass, 0 fail, 5 skipped; lint 0; matrix below |
| 5 one-page Excel README | the commit below | `docs/fable/excel-pack/README.md` starts with one page for a person with only desktop Excel: the two zips and their order, the Excel line to write down first, what a repair message looks like and what is not one, what to write down. No box is ticked or pre-filled. Checked against the two checklist headers and the file layout of both packs; counts fixed to 22 cases and 9 writer-added cases |
| 6 review of the safety lane | not started | |
| 7 final hand-back | not started | |

## W8 table: the query and module path against plan section 10

The set in every Node test and in `fable-writer-fifty.spec.js`: 50 files in three folders: 10 query-only, 13 mixed (three queries, three modules), 6 macro-only, 4 plain, 3 with other modules, 2 signed, 5 holding a query Quoin added, 1 holding the version an align recipe copies, and six bad ones (truncated zip, not a zip, damaged DataMashup, damaged vbaProject.bin, locked project, password-protected). Ten operations: query add, replace (by pattern), remove, rename; module add, replace, remove, rename; replace in code; align. The oracle states every verdict and reason by construction and does not read the code under test. Pins are written for sheets and tables of a Transform: a query or module recipe names its target, so three pins (two on files in the set, one on none) change nothing and the one on no file is reported as an orphan; `done 1` shows both.

| # | Row of plan section 10 | Node proof | Real engine proof | Open |
|---|---|---|---|---|
| 1 | 50 files, mixed queries and modules, one rule and three pins, previewed correctly before it runs | `batch-writer-done.test.js` "done 1" (ten operations over the set, every file once in path order, the pins change nothing, the orphan pin is listed) | `fable-writer-fifty.spec.js` (module replace, query replace by pattern, query remove: every file has the verdict the set was built to give) and `fable-batch50.spec.js` (replace in code, module replace over 50) | none |
| 2 | plan equals run | "done 2" (plan twice the same, one report row per planned action, `runFilePlan` rows equal the plan's actions, outcomes twice the same) | `fable-writer-fifty.spec.js` (every zip entry has the hash the preview named), `fable-plan-equals-run.spec.js` (align) | none |
| 3 | the run is byte-exact | "done 3" (ten operations, 50 files, twice the same hashes and rows, another clock gives other bytes) | `fable-apply-worker.spec.js` (inject replace and replace in code equal Node, twice in a row) | none |
| 4 | every output verifies against its input | "done 4" (only the declared parts differ, queries and modules read back as the recipe says, no warning, each changed row verified, the signature reported removed only where it was, no input byte changes) | `fable-writer-fifty.spec.js` (parts, read back, `verified`), `fable-batch50.spec.js` | none |
| 5 | the report accounts for all 50 files and every unit | "done 5" (50 files appear, rows equal the oracle, words for every refused, skipped and failed row, the CSV has one line per row, a file is released exactly when one of its rows changed) | `fable-writer-fifty.spec.js` (`report.csv`), `fable-failures.spec.js` | rows of a member recipe do not name the query or module: request 4 |
| 6 | the queue survives bad files | "done 6" (the six bad files answer with their own reason and the other 44 are as in a set without them; a file damaged after it was indexed fails or refuses its own rows with words; a query operation on unreadable query data is refused as `pq.format`) | `fable-writer-fifty.spec.js` (the six among 50), `fable-failures.spec.js` (intake refusals with replace in code), `fable-apply-worker.spec.js` (a file that cannot be opened) | a file damaged after indexing in the real pool for a query or module recipe: request 5; the plan leaves members of unreadable query data or macro project unreported: request 3 |
| 7 | Cancel leaves no partial file | "done 7" (a deadline in the middle of a file fails all its rows with `m.timeout` and releases nothing, a fresh deadline gives the clean result; a set stopped after 12 files reports the rest cancelled and releases only finished files equal to the whole run's) | `fable-cancel.spec.js` (zip run, folder run, workers running, same preview again) | none |
| 8 | memory returns to baseline | "done 8" (within 10% and within 2 MiB after six more runs of a module replace and of a replace in code; measured noise is at most +0.8 MiB, so a retained output per changed file, about 0.5 MiB a run, and a retained workbook per file both fail it) | `fable-memory.spec.js` (replace in code over 50, preview alone) | none |
| 9 | a single file still does what beta did | `export-beta-parity.test.js` (44 saves of 14 workbooks, query edits, module edits, refresh, signed), `batch-save.test.js`. The lock rule is stricter than beta for a project whose protection state is 2, has a bit above 7 or an empty `CMG`: read-only in the single-file view too | `fable-parity.spec.js` (download writes the edit and reads back, edited marker, revert one and all) | none |
| 10 | every refusal code the writer can give has words and a test that reaches it | `batch-writer-codes.test.js` "codes 1 to 4" (34 codes reached by a real input with their verdicts, every code literal in the writer sources reached, masked or a named guard, words not the code and nothing to fill in, raw parser codes never in a row) | `fable-preview.spec.js` (refused and skipped rows read in words) | `m.parse` shows `{message}` because its row carries no message, held as a todo: request 2 (the five module-text refusals were closed by `1581a8d`) |

What the 50-file test found and fixed in my lane: a query operation on a workbook whose query data is damaged was skipped as "not applicable" instead of refused as `pq.format` (`changes.js`, `25805dc`). What it found for others: requests 1 to 5 in `MESSAGES-writer.md`; request 1 is closed.

## Item 3: every check, and the test that fails when it is off

Method: each refusal, error code and anomaly in the two directories was disabled once in a scratch copy of the repo (the condition replaced by `false && (condition)`, or the anomaly push removed), and the tests that could reach it were run. 76 sites were found. 72 are checks; the other 4 (`dir-stream.js` 31 and 49, `vba-project.js` 21 and 80) only declare, copy or return the anomaly list.

- Before: 19 of the 65 checks that could be disabled mechanically had a test that failed. 46 had none, because 22 reader checks and 8 decompressor checks share a handful of codes and the tests only asserted the code, so another check of the same code fired in its place. Of the 7 checks disabled by hand, the four `refused.*` codes were already pinned; `vba.dir` at `vba-project.js:18` and the `writable` flag were not.
- Now: every check below is caught by a test that asserts the code and the message. The new tests are in `tests/unit/batch-writer-checks.test.js` and `tests/unit/batch-pq-members.test.js`.
- My first run left half of every `A || B` condition active (precedence) and reported nearly everything as untested. It was found because basic checks such as the compound-file signature survived; the condition is now wrapped whole.

| site | code | check | test that fails when the check is off |
|---|---|---|---|
| `pq/datamashup.js:12` | pq.length | {label} exceeds the buffer | T-PQ-4/5: bad length, trailing bytes and version are reported |
| `pq/datamashup.js:33` | pq.package |  | a package that is not a zip is refused as a package problem, and a package with no section is r |
| `pq/datamashup.js:65` | pq.section | Formulas/Section1.m is missing | a package that is not a zip is refused as a package problem, and a package with no section is r |
| `pq/members.js:51` | pq.format | no readable query data | F2-03: a workbook with no query data cannot take an add |
| `pq/members.js:52` | pq.format |  | T-SEC-3: a DataMashup with trailing bytes opens for reading but cannot be written |
| `pq/members.js:53` | pq.format | section did not split cleanly | F2-03: query data that does not split cleanly, or has no item list or connections end, is refus |
| `pq/members.js:54` | pq.format | metadata does not match the section | F2-03: a workbook whose metadata already does not match its section cannot take an add |
| `pq/members.js:105` | pq.format | metadata has no item list | F2-03: query data that does not split cleanly, or has no item list or connections end, is refus |
| `pq/members.js:121` | pq.format | no connections part | F2-03: names that cannot sit in a connection string, a connect for a query that is not being ad |
| `pq/members.js:136` | pq.format | connections part has no end | F2-03: query data that does not split cleanly, or has no item list or connections end, is refus |
| `pq/members.js:176` | refused.loaded | removal refused: query loads or has a connection | F2-03: a query added with a connection cannot be removed, because it now has a connection |
| `pq/members.js:176` | refused.usedBy | removal refused: other queries use it | F2-04: a query that other queries use cannot be removed, and the user can be named |
| `pq/members.js:177` | refused.renameLoaded | rename refused: query loads or has a connection | F2-05: a query that loads to a table or has a connection cannot be renamed |
| `pq/members.js:177` | refused.referenced | rename refused: other queries use it | F2-05: a query that other queries use cannot be renamed and the users are named |
| `pq/members.js:181` | pq.unknown |  | F2-04: removing a name the file does not have fails with pq.unknown, and remove with replace on |
| `pq/members.js:190` | pq.unknown |  | F2-05: names that clash, cannot be written, or do not change are refused before anything is wri |
| `pq/members.js:298` | m.parse | {problem.message} Line {problem.line}, column {problem.col}. | F2-03: text that does not parse is refused with m.parse and nothing is written |
| `pq/writeback.js:8` | pq.unknown |  | unknown query edits are rejected |
| `vba/cfb-read.js:23` | cfb.header | signature mismatch | readCfb names the header check that refused a file |
| `vba/cfb-read.js:26` | cfb.header | byte order | readCfb names the header check that refused a file |
| `vba/cfb-read.js:29` | cfb.header | version or sector size | readCfb names the header check that refused a file |
| `vba/cfb-read.js:30` | cfb.header | mini sector size | readCfb names the header check that refused a file |
| `vba/cfb-read.js:35` | limit.cfb | too many sectors | readCfb refuses a file with too many sectors, and a header that claims too many FAT sectors |
| `vba/cfb-read.js:39` | cfb.range | sector {n} is out of range | readCfb refuses a DIFAT chain that loops and a sector number past the end of the file |
| `vba/cfb-read.js:48` | limit.cfb | too many FAT sectors | readCfb refuses a file with too many sectors, and a header that claims too many FAT sectors |
| `vba/cfb-read.js:59` | cfb.loop | DIFAT chain loops | readCfb refuses a DIFAT chain that loops and a sector number past the end of the file |
| `vba/cfb-read.js:83` | cfb.chain | chain hits a special sector | readCfb names what is wrong with a FAT chain |
| `vba/cfb-read.js:84` | cfb.loop | FAT chain loops | readCfb names what is wrong with a FAT chain |
| `vba/cfb-read.js:86` | cfb.range | FAT index out of range | readCfb names what is wrong with a FAT chain |
| `vba/cfb-read.js:101` | cfb.short | stream shorter than its declared size | readCfb names what is wrong with a FAT chain |
| `vba/cfb-read.js:128` | cfb.root | root entry missing | readCfb refuses a directory with no root entry, an object of an unknown type, and a tree that l |
| `vba/cfb-read.js:149` | cfb.loop | MiniFAT chain loops | readCfb names what is wrong with a chain in the mini stream |
| `vba/cfb-read.js:150` | cfb.range | mini sector out of range | readCfb names what is wrong with a chain in the mini stream |
| `vba/cfb-read.js:152` | cfb.loop | mini chain longer than the stream | readCfb names what is wrong with a chain in the mini stream |
| `vba/cfb-read.js:157` | cfb.short | mini stream shorter than its declared size | readCfb names what is wrong with a chain in the mini stream |
| `vba/cfb-read.js:166` | cfb.range | directory id out of range | readCfb refuses a directory with no root entry, an object of an unknown type, and a tree that l |
| `vba/cfb-read.js:167` | cfb.loop | directory tree loops | readCfb refuses a directory with no root entry, an object of an unknown type, and a tree that l |
| `vba/cfb-read.js:191` | cfb.type | unexpected object type | readCfb refuses a directory with no root entry, an object of an unknown type, and a tree that l |
| `vba/cfb-write.js:186` | cfb.write | entry name too long | writeCfb refuses an entry name longer than 31 characters and accepts 31 |
| `vba/codepages.js:81` | vba.codepage | code page {cp} is not supported | encodeText refuses a code page it does not know and a character the page cannot hold |
| `vba/codepages.js:93` | vba.codepage | character {ch} cannot be saved in code page {cp} | encodeText refuses a code page it does not know and a character the page cannot hold |
| `vba/codepages.js:106` | vba.codepage | character {ch} cannot be saved in code page {cp} | T-VBA-CP-1/2: code page encoders reject unmappable text and honour DBCS rules |
| `vba/dir-stream.js:40` | anomaly | dir.truncated | parseDir reports each way a dir stream can be damaged, and nothing for a sound one |
| `vba/dir-stream.js:47` | anomaly | dir.trailing | parseDir reports each way a dir stream can be damaged, and nothing for a sound one |
| `vba/dir-stream.js:48` | anomaly | dir.terminator | parseDir reports each way a dir stream can be damaged, and nothing for a sound one |
| `vba/ovba-decompress.js:11` | ovba.signature | container signature byte is not 0x01 | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:16` | ovba.chunk | truncated chunk header | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:18` | ovba.chunk | invalid chunk signature | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:22` | ovba.chunk | chunk overruns the container | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:35` | ovba.chunk | chunk exceeds 4096 bytes | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:38` | ovba.chunk | truncated copy token | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:41` | ovba.offset | copy token at the start of a chunk | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:46` | ovba.offset | copy offset precedes the chunk | decompress names the check that refused each hostile container |
| `vba/ovba-decompress.js:47` | ovba.chunk | copy runs past the chunk | decompress names the check that refused each hostile container |
| `vba/vba-project.js:13` | vba.dir | the VBA/dir stream is missing | a project with no VBA/dir stream is refused, and one with no PROJECT stream is flagged |
| `vba/vba-project.js:18` | vba.dir | dir stream cannot be decompressed | a VBA/dir stream that cannot be decompressed is reported as a dir problem |
| `vba/vba-project.js:28` | anomaly | vba.projectStream | a project with no VBA/dir stream is refused, and one with no PROJECT stream is flagged |
| `vba/vba-project.js:67` | anomaly | vba.moduleCount | F2-07: selfCheck rejects an output whose module records do not match its module list |
| `vba/vba-project.js:68` | (writable flag) | an anomaly makes a project not writable | a project whose dir stream has trailing bytes can be read but is not writable |
| `vba/writeback.js:116` | vba.write | module records do not match the module list | writeVbaProject names what is wrong with an edit |
| `vba/writeback.js:138` | vba.write | this project cannot be written | F2-07: a project that cannot be written cannot take an add or a remove |
| `vba/writeback.js:148` | vba.write | module {name} cannot be removed: {problem} | F2-07: only standard and class modules can be removed; sheets and the workbook cannot, and unkn |
| `vba/writeback.js:149` | vba.write | module {name} is both edited and removed | F2-07: only standard and class modules can be removed; sheets and the workbook cannot, and unkn |
| `vba/writeback.js:153` | vba.write | unknown module {name} | writeVbaProject names what is wrong with an edit |
| `vba/writeback.js:161` | vba.write | module {name} cannot be added: {problem} | F2-07: names VBA would not accept, names already in use and names that clash with a stream are  |
| `vba/writeback.js:162` | vba.write | module {name} is added twice | F2-07: two adds that differ only by case, or an add of a module that is also removed, are refus |
| `vba/writeback.js:220` | check.vba | module missing after write | verifyVbaProject names a module that is missing or whose text changed |
| `vba/writeback.js:221` | check.vba | module text changed during write | verifyVbaProject names a module that is missing or whose text changed |

### No test, because no input reaches the check

- `vba/cfb-read.js:89` chain longer than the FAT: the loop check (line 84) and the FAT index check (line 86) fire first. More distinct sectors than the FAT has entries cannot exist.
- `vba/cfb-write.js:142`: sector accounting inside the writer; only a bug in the writer trips it.
- `vba/writeback.js:143`: self-check that a compressed module decompresses to its text; only a bug in the compressor trips it.
- `vba/writeback.js:207`: an added module stream missing after it was inserted; only a bug in the writer trips it.

## Item 4: which writer operations run on which fixture

Made by, from `tests/fixtures/external/NOTICE.md`: `pq_simple`, `pq_vba_complex`, `plain_table`, `binary.xlsb` were saved by Excel; `xw_*` are the reference files of the XlsxWriter project, which it checks itself against Excel; `ms_template_query` is the Microsoft connected-workbooks template; everything in `workbooks/` comes from `tests/fixtures/generators/build.js`. Operations: Q+ add query, Q~ replace query, Q- remove query, Qr rename query, M+ add module, M~ replace module, M- remove module, S refuse without confirmation, S- remove the signature, Q+M+ both in one run, B every untouched part compared byte for byte after reopen.

| fixture | before | after |
|---|---|---|
| `ms_template_query.xlsx`, `pq_simple.xlsx`, `big-grid.xlsx`, `csv-query.xlsx`, `long-run.xlsx`, `unsupported.xlsx` | Q+ (two), Q~ (first query only), Q- (added only), Qr (added only), refusal to remove a loaded query | the same, plus Q~ for every query with and without refresh, the other queries unchanged, and B for each |
| `pq_vba_complex.xlsm`, `mixed.xlsm` | the query set above; M+ and a project-level add and remove cycle | plus M~ for every module, M- for every removable module through `applyChangeSet`, Q+M+, and B for each |
| `signed.xlsm` | the query set above; M+ with confirmation | plus S for add, replace and remove, S- (the signature part, its rels and the content-types entry go, nothing else changes), M~, M-, Q+M+, and B. A query change leaves the signature byte for byte |
| `xw_button07.xlsm`, `xw_macro01.xlsm`, `xw_macro02.xlsm`, `xw_macro03.xlsm` | M+ with confirmation and the project-level cycle | plus M~ for every module, M- for every removable module through `applyChangeSet`, and B |
| `xw_macro04.xlsm` | M+ with confirmation and the project-level cycle | plus S, S-, M~, M-, and B |
| `xw_vbaProject01.bin` to `05.bin` | project-level add and remove cycle | unchanged |
| `plain_table.xlsx` | no writer operation applies; an add is refused in `batch-pq-members.test.js` | unchanged |
| `binary.xlsb`, `encrypted.xlsx` | refused at open, in `workbook.test.js`, `batch-index.test.js` and `batch-inspect.test.js` | unchanged |

What the byte check pins, on every fixture it runs on: a query add changes the query data part only; a replace changes the query data part and `connections.xml`, or the query data part only when refresh is off; a rename changes the query data part only; a module change changes `xl/vbaProject.bin` only; on a signed workbook it changes `xl/vbaProject.bin` and `[Content_Types].xml` and removes `xl/vbaProjectSignature.bin` and `xl/_rels/vbaProject.bin.rels`. The workbook warnings after each run equal the warnings before it.

Nothing was found wrong. One assertion was weak: the refusal to remove a loaded query was checked only as a `TypeError`; it now also checks that the message starts with `refused.loaded` or `refused.usedBy`.

## Earlier work

## Changed

- `30e7599` F2-03: `ChangeSet.queries.connect` writes the connection-only element for an added query. Files: `src/core/pq/members.js`, `tests/unit/batch-pq-members.test.js`. Opt-in; default behaviour unchanged.
- Ownership row for `writer` added to `docs/fable/ownership.json` (integrator file). Revert it if the integrator disagrees.
- The patch `docs/fable/handover/writer-connection-wip.patch` is now in the tree as `30e7599`. The file is left in place, not deleted.

## Proved

- The failing escaping test had the wrong expectation. `escapeAttr` leaves `>` as it is, which is valid XML; the code was right. The test now checks the raw written text and the parsed values.
- Raw text is checked because the XML reader accepts a bare `&` and a bare `<` in an attribute, so a parse-only test cannot see a missing escape.
- Mutations, each run against `batch-pq-members.test.js`: name attribute unescaped (2 fail), description unescaped (2), command unescaped (2), connection string unescaped (8). All caught. The two that survived before are dead.
- Names with `;`, `"`, `]` or `=` are refused for a connection, so `Location=` needs no quoting.
- Lint 0 findings. Unit 1759 tests, 1754 pass, 0 fail, 5 skipped.

## Mutation testing of the writer files (2026-11-27)

One operator changed at a time (`===`, `!==`, `&&`, `||`, comparisons, `true`, `false`) in `members.js`, `writeback.js` and `changes.js`: 139 mutants. Run against the `batch-*`, `plan-run`, `dirty`, `excel-pack*` and `save*` tests, 120 were caught and 19 survived (86%).

- 12 survivors were in `writeQueryEdits` and its copy of `wrapBase64`, which nothing has called since `save.js` moved to `writeQueryChanges`. Deleted in its own commit; `changedQueryEdits` stays.
- 7 survivors were real gaps and are now caught by new tests: wrapped base64 width, the no-mashup guard of `queryReferencers`, the refresh-on-open default and its three forms, the no-rewrite case of a connection that already refreshes, the `verified` and `signature_removed` defaults of a report row, the default of `acknowledgeSignature` in `planChanges`, and the hash an add refused for an existing name reports. Each test was run against its own mutant and fails on it.
- 4 survivors are left. `members.js` line 212 (two `||`): the item is skipped one line later anyway, so the result is the same. Line 262: a section text with no line break at all does not occur in a real file. Line 319: with nothing flagged the block changes nothing.
- The new tests for `changes.js` are in `tests/unit/batch-writer-changes.test.js`. The file is added to the writer row in `ownership.json` (integrator file; revert if you disagree).

## Cross-checks done for other lanes (2026-11-27)

Writer edits none of these files. Each result below was produced in a scratch copy and thrown away; the exact change is given for the owner.

- Scope's status line asks Writer to update `repro-sheet-gap.mjs` to pass `texts` and `insertions`. That was done earlier (`7f7b76e`). Run against `fable-scope` at `34628de`, all nine tampered outputs are rejected: "every tampered output was rejected: the gap is closed". Nothing to do.
- Finding 5 is NOT fixed on `fable-scope` `34628de`. Adding one sheet, or two, to `tests/fixtures/external/xw_macro04.xlsm` (its `styles.xml` has no `<numFmts>`) fails with `write.selfcheck: check.part xl/styles.xml`. Scope's 101 sheet and transform tests all pass, because none of them uses a workbook without `<numFmts>`.
- Cause: `onlyInsertions` strips `count="…"` from the output before it removes the declared fragments. An inserted `<numFmts count="1">` fragment then no longer matches the text in the output.
- The fix below compares counts only at the end, after the fragments are removed. With it the three tests below pass; without it all three fail. The nine tampers are still all rejected, including the change of only a count (the declared-text check catches it). Scope's 101 tests still pass.

## To the safety lane (owns `src/core/save.js`, `tests/unit/sheet-*.test.js`)

Apply to `src/core/save.js`:

```diff
diff --git a/src/core/save.js b/src/core/save.js
index fdf7768..37000e0 100644
--- a/src/core/save.js
+++ b/src/core/save.js
@@ -123,15 +123,15 @@ function withoutCounts(text, elements) {
   return elements.length ? text.replace(new RegExp(`(<(?:${elements.join('|')})\\b[^>]*?)\\s+count="\\d+"`, 'g'), '$1') : text;
 }
 
-function removable(text, fragments, original) {
-  if (!fragments.length) return text === original;
+function removable(text, fragments, original, counts) {
+  if (!fragments.length) return counts(text) === counts(original);
   const [first, ...rest] = fragments;
-  for (let at = text.indexOf(first); at !== -1; at = text.indexOf(first, at + 1)) if (removable(text.slice(0, at) + text.slice(at + first.length), rest, original)) return true;
+  for (let at = text.indexOf(first); at !== -1; at = text.indexOf(first, at + 1)) if (removable(text.slice(0, at) + text.slice(at + first.length), rest, original, counts)) return true;
   return false;
 }
 
 function onlyInsertions(original, output, { fragments, countElements }) {
-  return removable(withoutCounts(output, countElements), fragments, withoutCounts(original, countElements));
+  return removable(output, fragments, original, (t) => withoutCounts(t, countElements));
 }
 
 export async function selfCheck(wb, bytes, { changes, touched, addedParts, removedParts, signatureRemoved, partTexts = new Map(), insertions = new Map() }) {
```

Add `tests/unit/sheet-nonumfmts.test.js`:

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { openWorkbook } from '../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet } from '../../src/core/save.js';
import { runOnce } from '../../src/core/m/engine.js';
import { fixture } from './helpers.js';

const NOW = new Date('2026-11-14T10:00:00Z');
const table = runOnce({ sectionText: 'section Section1;\r\n\r\nshared Result =\r\n#table({"Name", "Score"}, {{"Ann", 1}, {"Bob", 2.5}});', queryName: 'Result', now: '2026-11-14T10:00:00.000Z', previewRows: 1 }).value;

async function add(names) {
  const wb = await openWorkbook(fixture('xw_macro04.xlsm'), 'xw_macro04.xlsm');
  assert.ok(!/<numFmts\b/.test((await wb.pkg.text('xl/styles.xml')).text));
  const cs = emptyChangeSet();
  for (const name of names) cs.sheets.add.push({ name, table, culture: 'en-US' });
  const out = await applyChangeSet(wb, cs, { now: NOW });
  return { before: wb, back: await openWorkbook(out.bytes, 'out.xlsm') };
}

test('a sheet can be added to a workbook whose styles part has no numFmts element', async () => {
  const { before, back } = await add(['Clean']);
  assert.deepEqual(back.sheets.map((s) => s.name), [...before.sheets.map((s) => s.name), 'Clean']);
});

test('two sheets can be added to a workbook whose styles part has no numFmts element', async () => {
  const { before, back } = await add(['Clean', 'Clean 2']);
  assert.deepEqual(back.sheets.map((s) => s.name), [...before.sheets.map((s) => s.name), 'Clean', 'Clean 2']);
});

test('the macro project of the workbook is unchanged after a sheet is added', async () => {
  const { before, back } = await add(['Clean']);
  const name = [...before.pkg.zip.entries.map((e) => e.name)].find((n) => /vbaProject\.bin$/.test(n));
  assert.ok(name);
  const a = await before.pkg.bytes(name);
  const b = await back.pkg.bytes(name);
  assert.deepEqual(Buffer.from(b), Buffer.from(a));
});
```

## One more pack case, for the integrator's word

`scripts/make-excel-pack.mjs` is in the writer row since `cb02733`, so I can apply this, but it adds a case to the user's one sitting in Excel, so it waits for the integrator. It would go last, so no existing case changes number: it would be case 23 after the split in item 2, and the counts in `excel-pack.test.js` would become 23 cases and 28 outputs. The diff below was made before the split and needs those counts and context lines redone.

This is what lets the user check the `connect` element in real Excel, and so decide whether it ever becomes the default. Checked in a scratch copy: `excel-pack.test.js` and `excel-pack-claims.test.js` give 22 passed, 0 failed with the new counts, and `--only=writer-added` still builds. The output opens in `openWorkbook` with `Added` carrying `Query - Added` and no warnings.

```diff
diff --git a/scripts/make-excel-pack.mjs b/scripts/make-excel-pack.mjs
index 5604bd2..9e5f813 100644
--- a/scripts/make-excel-pack.mjs
+++ b/scripts/make-excel-pack.mjs
@@ -320,6 +320,22 @@ async function build() {
       'Debug > Compile VBAProject gives no error and the macros still run.'
     ]
   });
+
+  const connectBook = await openWorkbook(simple, 'pq_simple.xlsx');
+  const connectChanges = emptyChangeSet();
+  connectChanges.queries.add.set('Added', ADDED_M);
+  connectChanges.queries.connect = new Set(['Added']);
+  const connectOut = await applyChangeSet(connectBook, connectChanges, { now: CLOCK });
+  add({
+    slug: 'query-add-connection', title: 'Add a query together with its connection', input: ['pq_simple.xlsx', simple], outputs: [['output.xlsx', connectOut.bytes]],
+    look: [
+      'The output opens with no repair or recovery message.',
+      'Data > Queries & Connections lists Added next to StudentResults, and the Connections tab lists \"Query - Added\".',
+      'Right-click Added > Edit. The query is a #table with one column Pack and one row \"added by Quoin\".',
+      'Data > Refresh All finishes with no error and StudentResults still shows its table.',
+      'Save the output from Excel under another name and open the copy: it opens with no message and Added is still listed.'
+    ]
+  });
 }
 
 const pad = (n) => String(n).padStart(2, '0');
@@ -351,7 +367,7 @@ function checklist(sums) {
   return lines.join('\n');
 }
 
-export const WRITER_ADDED = ['query-replace-refresh', 'query-add-awkward-names', 'module-excel-made', 'signed-add-remove', 'module-locked-project', 'new-sheet-macro-workbook', 'new-sheet-signed-workbook'];
+export const WRITER_ADDED = ['query-replace-refresh', 'query-add-awkward-names', 'module-excel-made', 'signed-add-remove', 'module-locked-project', 'new-sheet-macro-workbook', 'new-sheet-signed-workbook', 'query-add-connection'];
 
 export async function makePack({ only = null } = {}) {
   cases.length = 0;
diff --git a/tests/unit/excel-pack.test.js b/tests/unit/excel-pack.test.js
index 2833207..1dbae4b 100644
--- a/tests/unit/excel-pack.test.js
+++ b/tests/unit/excel-pack.test.js
@@ -28,10 +28,10 @@ const built = async () => {
 
 test('the pack has a checklist first and an input and an output folder for every case', async () => {
   const { made, files } = await built();
-  assert.equal(made.cases, 20);
+  assert.equal(made.cases, 21);
   assert.equal(files.has('CHECKLIST.md'), true);
   const folders = new Set([...files.keys()].filter((n) => n.startsWith('cases/')).map((n) => n.split('/')[1]));
-  assert.equal(folders.size, 20);
+  assert.equal(folders.size, 21);
   for (const f of folders) {
     assert.ok([...files.keys()].some((n) => n.startsWith(`cases/${f}/input/`)), f);
     const manual = [...files.keys()].some((n) => n.startsWith(`cases/${f}/recipe/`)) && ![...files.keys()].some((n) => n.startsWith(`cases/${f}/output/`));
@@ -43,7 +43,7 @@ test('every output opens with Quoin and appears in the checklist with its SHA-25
   const { files } = await built();
   const list = new TextDecoder().decode(files.get('CHECKLIST.md'));
   const outputs = [...files.keys()].filter((n) => n.includes('/output/'));
-  assert.equal(outputs.length, 27);
+  assert.equal(outputs.length, 28);
   for (const name of outputs) {
     const wb = await openWorkbook(files.get(name), name.split('/').pop());
     assert.ok(wb.sheets.length > 0, name);
@@ -54,9 +54,9 @@ test('every output opens with Quoin and appears in the checklist with its SHA-25
 test('the checklist lists every case, marks nothing as verified, and tells the person how to report', async () => {
   const { files } = await built();
   const list = new TextDecoder().decode(files.get('CHECKLIST.md'));
-  assert.equal((list.match(/^## \d\d /gm) || []).length, 20);
-  assert.equal((list.match(/^- \[ \] pass$/gm) || []).length, 20);
-  assert.equal((list.match(/^- \[ \] fail\./gm) || []).length, 20);
+  assert.equal((list.match(/^## \d\d /gm) || []).length, 21);
+  assert.equal((list.match(/^- \[ \] pass$/gm) || []).length, 21);
+  assert.equal((list.match(/^- \[ \] fail\./gm) || []).length, 21);
   assert.equal(/\[x\]/i.test(list), false);
   assert.match(list, /Nothing here is marked verified until you say so\./);
   assert.match(list, /repair or recovery message on opening is a fail/);
```

## Open

- No Excel check of the new element yet. Case 21 above is the check: opens without repair, appears in Queries and Connections and on the Connections tab, editor preview, Refresh All, Save As and reopen.
- `executeFile` does not set `queries.connect`. A recipe field touches `src/batch/recipe/**` and `src/batch/resolve/**`, which writer does not own.
- Keep `connect` opt-in until the case 02 result is in.

## Need from other owners

- Integrator: add pack case 21; decide whether to wire a recipe field for `connect`, and whether `OWNERSHIP.md` should list the writer row as given.
- Safety lane: apply the `save.js` fix and add the test above; Finding 5 is the one open defect that stops a sheet from being added to an XlsxWriter workbook.
- The `Claude-Session` trailer is left off these commits; this session has no session URL.

HAND BACK a56414f
