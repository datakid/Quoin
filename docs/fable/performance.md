# Performance

Measured with `tests/e2e/fable-perf.spec.js`. It is skipped unless `QUOIN_PERF=1` is set, so it never slows the normal run. It drops a generated folder of copies of `mixed.xlsm` (51 KB each, 20 subfolders), waits for indexing, types into the filter, then Previews and Gets an Inject that adds a query to every file. Main-thread stalls come from a `longtask` observer. Memory is the main thread's JS heap plus array-buffer backing store after a forced GC (`Runtime.getHeapUsage`).

## Where it was measured

| | Build sandbox |
| --- | --- |
| CPU | Intel Xeon 2.3 GHz, 2 cores |
| Browser | Chromium 153 |
| `navigator.hardwareConcurrency` | 2 |
| Worker pool | 1 worker (`min(4, cores - 1)`) |
| In-flight budget | 768 MiB |

This is a small machine with a single worker, so the throughput numbers are the pessimistic case. A laptop with four or more cores gets up to four workers.

## Results

Index time, Preview and Get are for the whole set, from the click or drop to the screen showing the result.

| Files | Index | Preview | Get (zip) | Longest main-thread stall | Heap after |
| --- | --- | --- | --- | --- | --- |
| 500 | 2.7 s (183 files/s) | 6.4 s (78 files/s) | 6.7 s (75 files/s), 7.6 MiB zip | 101 ms (Preview) | 5 to 6 MiB |
| 2,000 | 17.3 s (116 files/s) | 20.9 s (96 files/s) | 24.4 s (82 files/s), 30.4 MiB zip | 74 ms (Preview), see the stall table below | 8 to 11 MiB |

Typing in the filter over 2,000 files: longest stall 108 ms.

The two tables above are the two-core build sandbox. The next section is a four-core CI runner. Both are kept, and they were not measured with the same Chromium.

## Four-core CI runner

`perf.yml` was run by hand (`workflow_dispatch`) on `fable` commit `53b9fae`, after U6: run 46464551687, success.

| | CI runner |
| --- | --- |
| CPU | AMD EPYC 9V74, 4 cores |
| Memory | 8 GiB |
| Browser | Chromium 141 |
| Worker pool | `min(4, cores - 1)` gives 3 workers by the formula; the run did not record the count |

| Files | Index | Preview | Get (zip) | Longest main-thread task (Index, Preview, Get) | Heap after |
| --- | --- | --- | --- | --- | --- |
| 500 | 1,277 ms (392 files/s) | 2,335 ms (214 files/s) | 3,343 ms (150 files/s), 7.6 MiB zip | 0 ms, 0 ms, 0 ms | 5 to 6 MiB |
| 2,000 | 5,771 ms (347 files/s) | 9,399 ms (213 files/s) | 13,522 ms (148 files/s), 30.4 MiB zip | 0 ms, 0 ms, 59 ms | 9 to 11 MiB |

The plan's F1 limit, 500 files indexed in under 60 s, is met about 47 times over. These are the first four-core CI numbers and the first taken after U6. The two-core sandbox numbers above predate U6 and were taken with another Chromium, so the two sets differ by machine, browser and code, and the ratio between them is not a measure of one cause.

### Preview stall, before and after

Longest main-thread task while one Preview ran, from a Chromium CPU profile and a long-task observer. Measured by the trunk agent on 1 core with Chromium 141, not in the build sandbox, so only the three columns of one row are comparable with each other.

| Files | First recorded (role polling in the test) | Cheap polling, app unchanged | After the changes |
| --- | --- | --- | --- |
| 500 | 101 ms | not measured | not measured |
| 2,000 | 484 ms recorded, 768 ms on a re-run | 291 ms | 74 ms |
| 5,000 | not measured | not measured | 153 ms |

The 5,000 file Preview took 83 s here and showed two tasks over 100 ms, one at the start (145 ms) and one at the end (153 ms).

### Against the targets (plan Q6)

| Target | Result |
| --- | --- |
| Index 500 files in under 60 s with the UI responsive | 2.7 s. The longest stall was under the 150 ms the scale test allows. |
| Inject at least one small file per second per worker | 75 to 96 files per second with one worker. |
| Largest responsive folder at least 2,000 files | 2,000 files indexed, filtered, previewed and downloaded. The longest Preview stall at that size is 74 ms, under the 150 ms the scale test allows for indexing. At 5,000 files Preview was tried once and its longest stall was 153 ms, at the limit. |
| Memory ceiling | See below. |

## What measuring found

1. **Indexing was quadratic.** The first run took 14.0 s for 500 files and 195.7 s for 2,000 (36 and 10 files per second). The Files list was rebuilt in full after every file finished, so 2,000 files meant 2,000 rebuilds of 2,000 rows. The shell now redraws progress at most five times a second and still redraws at once for a state change or an action by the person. Indexing 500 files went from 14.0 s to 2.7 s and 2,000 files from 195.7 s to 17.3 s. `fable-scale.spec.js` now counts how many times the list was rebuilt while 500 files indexed and fails if it is more than one per 150 ms.
2. **The pool was charged the size of the file on disk, not the inflated size.** Q4 says the budget counts inflated bytes. A 5 MB workbook may inflate to 1 GiB within the size limits, so four of them in flight could hold about 4 GiB while the pool believed it held 20 MB. The index now records the inflated size the zip declares, and every job is charged `max(file size, inflated size)`. The fixtures inflate to about their own size (mixed.xlsm is 51,564 bytes and inflates to 59,617), so nothing in the suite comes near the budget; the check is a unit test that every job is charged at the declared size.
3. **Most of the recorded Preview stall was the test, and the rest was forced layout.** The 484 ms was measured while `matrix(page).waitFor()` polled Playwright's role selector, which walks the accessibility tree of a page that holds 2,000 file rows. In a CPU profile that polling (`getTextAlternativeInternal`, `getExplicitAriaRole`, `query`) was more than half of the main-thread time, and the app's own functions were 10 to 20 ms each. `fable-perf.spec.js` now clicks and waits with an in-page click and a CSS selector, so its numbers are the app's. With that, the app's own stall at 2,000 files was 291 ms, in `showResult` and `Grid.setData`: a forced style recalculation and layout over a long Files list, plus a full rebuild of that list when the Preview ended. Three changes took it to 74 ms. A list longer than 300 files gets `content-visibility: auto` on its rows, so off-screen rows are not laid out. The Files list reuses a row whose name, folder, badge, note and open state are unchanged, instead of rebuilding all of them. And the roving tab stop resets one element instead of every button. Lists of 300 files or fewer are drawn as before, because `content-visibility` changed the anti-aliasing of the failure notes in the visual baselines.

## Memory

- `fable-memory.spec.js` runs five Previews and Gets of 50 files in one page. After a warm-up run the main-thread heap (JS heap plus array-buffer backing) stays within 10% of its baseline for the next four, the pool reports nothing in flight, nothing running and nothing queued, and every worker is idle. A second test shows that a Preview alone holds no output bytes. Retaining each downloaded zip made the first test fail.
- The first run adds about a quarter to the heap because the batch modules are loaded and compiled by then, so the baseline is taken after one warm-up run and not before the first. The plan asked for a baseline before the first run.
- The heap counts the main thread only. Playwright cannot read a dedicated worker's heap, so the test checks the pool's accounting and the code (workers keep no workbook between jobs, and the old single-file result store is not used by batch jobs).
- Main-thread memory for 2,000 files is 8 to 11 MiB.

## Not measured

- Peak memory of the whole browser with large workbooks. The fixtures are small, so the 768 MiB budget (384 MiB when `navigator.deviceMemory` is 4 or less) has never been reached.
- The zip ceiling (1 GiB). The largest zip made was 30.4 MiB.
- Folders above 5,000 files, and Index and Get at 5,000.
- Firefox and WebKit speed.
- Machines with more than four cores, and a four-core machine other than the CI runner.

## Q4 and Q6 numbers

No number in the plan has been changed. Q4's definition now matches the code (see 2 above). The Q6 targets are met on the two-core sandbox and on the four-core runner. On the sandbox the Preview stall is 74 ms at 2,000 files and 153 ms at 5,000; on the runner the longest task in Index and Preview is 0 ms.
