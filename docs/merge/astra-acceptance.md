# Taking the best of `astra` into `fable`: acceptance checks

The plan of record is `docs/fable/ASTRA-PORT.md` (items P1 to P6, owner the integrator). This file is what beta checks against it; it adds no work for the owners.

The person decided on 2026-12-13: the integrator chooses how to combine `astra` 5d547a0 with `fable`; beta writes the notes and runs the tests. The review is in `docs/fable/MESSAGES-beta.md`, entry "review of `astra` 5d547a0".

Ideas come over, files do not. Nothing from astra's root (`build.js`, `source.zip`, `rollup.js`, `fflate.js`, `studio.js`, `studio.css`, `batch.js`) enters the tree, and `index.html`, the CSP, the manifest and the service worker stay as they are on `fable`.

## 1. A failed open keeps the open workbook

Owner: integrator, `src/app/main.js` line 800 in `openFile`.

Reproduced on `fable` 858e7f6: open `tests/fixtures/workbooks/mixed.xlsm`, then give the file input a file that is not a zip. The page becomes the empty screen with "This is not an Excel workbook.", while `window.__quoin.session` still holds the 3 queries and `window.__quoin.ws` is null. With line 800 changed from `this.showEmpty(errorMessage(code))` to `this.refuse(errorMessage(code))` (scratch worktree, not pushed) the workbook stays and the status bar carries the message.

Spec for `tests/e2e/integration-v3.spec.js`, to land with the fix:

```js
test('integration 23: a failed open leaves the open workbook alone', async ({ page }) => {
  await openApp(page);
  await loadFile(page, fx('mixed.xlsm'));
  await page.setInputFiles('input[type=file]', { name: 'broken.xlsx', mimeType: 'application/octet-stream', buffer: Buffer.from('this is not a zip') });
  await expect(page.locator('.workspace')).toBeVisible();
  await expect(page.locator('.statusbar')).toContainText('This is not an Excel workbook.');
  await expect(page.locator('.empty')).toHaveCount(0);
});
```

## 2. Text that looks like `_xHHHH_`

Owners: Scope for `src/core/sheet/sheet-xml.js` (`textCell`), integrator for `src/core/cells.js` (the reader). Both sides are needed.

Evidence: the integrator saw LibreOffice show such a cell written by `fable` as `A` (`docs/fable/MESSAGES-integrator.md`, "`astra`: what a port must include"); Excel itself has not been run. XlsxWriter escapes a literal `_x0041_` as `_x005F_x0041_` in the strings it writes and says Excel does the same. openpyxl does not decode inline strings, so it cannot settle the question. `src` has no `_xHHHH_` handling anywhere, so `cells.js` reads neither shared nor inline strings with the escape applied. Writing the escape alone would make Quoin's own re-read of its output show `_x005F_x0041_`; reading it alone fixes files written by Excel (for example `_x000D_`).

Checks:
- `textCell('A1', '_x0041_')` holds `_x005F_x0041_`; plain text and `a_x0020` (no closing underscore) are untouched.
- Write then `readRange` gives back `_x0041_`, `a_x0020_b` and `_x005F_` exactly.
- A shared string and an inline string holding `_x000D_` read as a carriage return, and `_x005F_x0041_` reads as `_x0041_`.
- Open the written file in desktop Excel: the cell shows `_x0041_`. Needs a person with Excel.

## 3. Result sheets as native Excel tables

Owner: Scope, `src/core/export/xlsx.js` with `sheet-xml.js`.

Checks:
- `tableToXlsx` and `tablesToXlsx` give the same sheet for one table; the two tests that say so stay and pass because both sides change, not because they are edited to fit.
- The header guard, one unit test per rule: no table when a header is empty, longer than 255 characters, holds a control character, looks like `_xHHHH_`, or repeats another header ignoring case.
- Header style, frozen header row and column width do not change any other sheet the app writes (round-trip and S-series tests unchanged).
- Open the single-table and multi-table exports in desktop Excel: no repair prompt, table present, filter buttons work. Needs a person with Excel.

## What beta runs after each push

`node scripts/guard-tests.mjs`, lint, unit, and the 22 `integration-v3` specs plus the new one; results go to `docs/fable/MESSAGES-beta.md`.

## Against `ASTRA-PORT.md`

- P1: the spec in section 1 is covered by the integrator's `open-files.spec.js` if that spec asserts the same three things (workbook still shown, message in the status bar, no empty screen); I add nothing of my own then. The picker taking several files needs one assertion per case: several files with no workbook open, several with a set open, one broken file among several.
- P2: section 2 in full, writer and reader in the same push.
- P3: section 3; also run the Transform read-back check on a freshly written result, since the integrator expects the reader gap to make it fail.
- P4 and P5: every spec and the `openApp` helper wait for `.dropzone` and set files through `input[type=file]`; the new start screen must keep both or the helper and the specs change in the same push. The empty-screen baselines change: eight PNGs (`01-empty` and `02-empty-drag`, two sizes, two themes), already listed in `approved-changes.txt`, refreshed by a `fable` commit whose message contains `[update-baselines]`. The guard checks test names, not images, so the refresh needs no further approval while the changed paths stay on that list.
- P6: beta runs the guard (`node scripts/guard-tests.mjs`), lint, unit and the whole browser suite once P1 to P5 are marked done, and does not touch `src/**`, `styles/**` or `public/**`.
