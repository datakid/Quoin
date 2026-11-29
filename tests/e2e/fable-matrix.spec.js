import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { ext, fx, openApp, dropTree, waitForSet, skipUnlessChromium, skipOnEngines } from './helpers.js';

const b64 = (path) => readFileSync(path).toString('base64');
const text = (s) => Buffer.from(s).toString('base64');
const matrix = (page) => page.getByRole('grid', { name: 'Run results' });
const headers = (page) => matrix(page).locator('.grid-hcell .hname');

const fakeRows = (n) =>
  Array.from({ length: n }, (_, i) => ({
    run_id: 'r1',
    file: `book${String(i).padStart(4, '0')}.xlsx`,
    folder: 'east/',
    unit: 'book',
    unit_index: 1,
    recipe: 'collect',
    action: 'collect',
    compute: '',
    verdict: ['unchanged', 'changed', 'skipped', 'failed', 'refused', 'cancelled', 'not-released'][i % 7],
    reason_code: i % 7 >= 2 ? 'file.encrypted' : '',
    reason: i % 7 >= 2 ? 'This workbook is encrypted. Remove the password in Excel first.' : '',
    old_hash: 'a'.repeat(64),
    new_hash: 'b'.repeat(64),
    output: '',
    verified: true,
    signature_removed: false,
    duration_ms: 1
  }));

async function exportRun(page) {
  await openApp(page);
  await dropTree(page, [{ name: 'books', children: [{ name: 'mixed.xlsm', data: b64(fx('mixed.xlsm')) }, { name: 'east', children: [{ name: 'pq_simple.xlsx', data: b64(ext('pq_simple.xlsx')) }, { name: 'notes.txt', data: text('x') }] }] }]);
  await waitForSet(page);
  await page.evaluate(() => window.__quoin.collectSet());
  await page.waitForFunction(() => window.__quoin.set.state === 'done');
}

test('fable matrix: after a run the Result region shows one table with the plan columns and one row per action', async ({ page }) => {
  await exportRun(page);
  await expect(matrix(page)).toBeVisible();
  await expect(headers(page)).toHaveText(['File', 'Unit', 'Action', 'Compute', 'Changed', 'Reason', 'Old hash', 'New hash']);
  const rows = await page.evaluate(() => window.__quoin.shell.matrix.grid.rowCount);
  expect(rows).toBe(6 + 1 + 1);
  await expect(matrix(page).locator('.grid-row').first()).toContainText('books/east/notes.txt');
});

test('fable matrix: skipped and refused rows read in words and use the neutral status, changed rows the good one', async ({ page }) => {
  await exportRun(page);
  const cell = (file, col) => matrix(page).locator('.grid-row', { hasText: file }).first().locator('.grid-cell:not(.grid-index)').nth(col);
  await expect(cell('notes.txt', 4)).toHaveText('Refused');
  await expect(cell('notes.txt', 4)).toHaveClass(/status-neutral/);
  await expect(cell('notes.txt', 5)).toContainText('Skipped. Quoin opens');
  await expect(cell('mixed.xlsm', 4)).toHaveText('No');
  await expect(cell('mixed.xlsm', 4)).toHaveClass(/status-neutral/);
});

test('fable matrix: verdict words and status classes for every verdict', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
  }, fakeRows(7));
  const col = matrix(page).locator('.grid-row .grid-cell:not(.grid-index):nth-child(6)');
  await expect(col).toHaveText(['No', 'Yes', 'Skipped', 'Failed', 'Refused', 'Cancelled', 'Not released']);
  await expect(col.nth(1)).toHaveClass(/status-good/);
  await expect(col.nth(3)).toHaveClass(/status-bad/);
  await expect(col.nth(6)).toHaveClass(/status-bad/);
});

test('fable matrix: the preview wording says Would change', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'preview');
  }, fakeRows(3));
  await expect(headers(page).nth(4)).toHaveText('Would change');
});

test('fable matrix: five thousand rows paint only the visible ones and the last row can be reached', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
  }, fakeRows(5000));
  const painted = await matrix(page).locator('.grid-row').count();
  expect(painted).toBeLessThan(80);
  await matrix(page).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Control+End');
  await expect(matrix(page).locator('.grid-row', { hasText: 'book4999.xlsx' })).toHaveCount(1);
  await page.keyboard.press('Control+Home');
  await expect(matrix(page).locator('.grid-row', { hasText: 'book0000.xlsx' })).toHaveCount(1);
});

test('fable matrix: five thousand rows are trimmed to the visible ones before the call that shows them returns', async ({ page }) => {
  await openApp(page);
  const painted = await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
    return document.querySelectorAll('.grid .grid-row').length;
  }, fakeRows(5000));
  expect(painted).toBeLessThan(80);
});

test('fable matrix: the keyboard moves between cells and Tab leaves the table', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
    const after = document.createElement('button');
    after.textContent = 'After the table';
    after.style.cssText = 'position:fixed;left:0;bottom:0';
    document.body.append(after);
  }, fakeRows(20));
  await matrix(page).focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(matrix(page).locator('.grid-cell.active')).toHaveCount(1);
  await expect(matrix(page).locator('.grid-cell.active')).toHaveAttribute('id', 'gc-1-1');
  await page.keyboard.press('Tab');
  await expect(matrix(page)).not.toBeFocused();
});

test('fable matrix: starting a new run clears the old table', async ({ page }) => {
  await exportRun(page);
  await expect(matrix(page)).toBeVisible();
  await page.evaluate(() => {
    const set = window.__quoin.set;
    set.beginChoose();
    set.endChoose();
    set.beginRun(1);
  });
  await expect(matrix(page)).toHaveCount(0);
});

test('fable matrix: dragging across cells extends the selection and releasing the button ends it', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
  }, fakeRows(20));
  const cell = (r, c) => matrix(page).locator(`#gc-${r}-${c}`);
  const from = await cell(0, 0).boundingBox();
  await page.mouse.move(from.x + 5, from.y + 5);
  await page.mouse.down();
  const to = await cell(3, 1).boundingBox();
  await page.mouse.move(to.x + 5, to.y + 5, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => window.__quoin.shell.matrix.grid.sel)).toEqual({ r1: 0, r2: 3, c1: 0, c2: 1 });
  expect(await page.evaluate(() => window.__quoin.shell.matrix.grid.drag)).toBe(false);
  await page.mouse.move(from.x + 5, from.y + 5, { steps: 5 });
  expect(await page.evaluate(() => window.__quoin.shell.matrix.grid.sel)).toEqual({ r1: 0, r2: 3, c1: 0, c2: 1 });
});

const showMatrix = (page, count) =>
  page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
  }, fakeRows(count));

const lookOf = (page, selector) =>
  page.evaluate((sel) => {
    const el = document.querySelector(sel);
    const cs = getComputedStyle(el);
    return { outlineStyle: cs.outlineStyle, outlineWidth: parseFloat(cs.outlineWidth), boxShadow: cs.boxShadow, textDecoration: cs.textDecorationLine };
  }, selector);

test('fable matrix: in forced colors a selected range, the active cell and the focused grid differ by more than colour', async ({ page, browserName }) => {
  skipUnlessChromium(test, browserName, 'forced-colors emulation is asserted in Chromium only');
  await page.emulateMedia({ forcedColors: 'active' });
  await openApp(page);
  await showMatrix(page, 20);
  const cell = (r, c) => matrix(page).locator(`#gc-${r}-${c}`);
  await cell(1, 1).click();
  await cell(3, 2).click({ modifiers: ['Shift'] });
  await matrix(page).focus();
  await page.keyboard.press('Shift+ArrowDown');
  const plain = await lookOf(page, '.grid-cell[role=gridcell]:not(.sel):not(.active)');
  const selected = await lookOf(page, '.grid-cell.sel:not(.active)');
  const active = await lookOf(page, '.grid-cell.active');
  const grid = await lookOf(page, '.grid');
  expect(plain.outlineWidth === 0 || plain.outlineStyle === 'none').toBe(true);
  expect(selected.outlineStyle).not.toBe('none');
  expect(selected.outlineWidth).toBeGreaterThanOrEqual(1);
  expect(active.outlineStyle).not.toBe('none');
  expect(active.outlineWidth).toBeGreaterThan(selected.outlineWidth);
  expect(grid.outlineStyle).not.toBe('none');
  expect(grid.outlineWidth).toBeGreaterThanOrEqual(2);
});

test('fable matrix: in the dark theme a selected cell has a mark besides its colour and the focus ring keeps its contrast', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page);
  await showMatrix(page, 20);
  const cell = (r, c) => matrix(page).locator(`#gc-${r}-${c}`);
  await cell(1, 1).click();
  await cell(3, 2).click({ modifiers: ['Shift'] });
  await matrix(page).focus();
  await page.keyboard.press('Shift+ArrowDown');
  const selected = await lookOf(page, '.grid-cell.sel:not(.active)');
  expect(selected.boxShadow).not.toBe('none');
  const ratio = await page.evaluate(() => {
    const parse = (css) => css.match(/[\d.]+/g).slice(0, 4).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const grid = document.querySelector('.grid');
    const ring = parse(getComputedStyle(grid).outlineColor);
    let el = grid;
    let back = [0, 0, 0, 0];
    for (; el; el = el.parentElement) {
      back = parse(getComputedStyle(el).backgroundColor);
      if (back.length < 4 || back[3] > 0) break;
    }
    const a = lum(ring);
    const b = lum(back);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  expect(ratio).toBeGreaterThanOrEqual(3);
});

const activeId = (page) => page.evaluate(() => document.querySelector('.grid-cell.active') && document.querySelector('.grid-cell.active').id);

const selectedCount = (page) => page.evaluate(() => document.querySelectorAll('.grid-cell.sel').length);

test('fable matrix: clicking a cell leaves the grid focused so the arrow keys work at once', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 20);
  await matrix(page).locator('#gc-2-1').click();
  expect(await activeId(page)).toBe('gc-2-1');
  expect(await page.evaluate(() => document.activeElement === document.querySelector('.grid'))).toBe(true);
  await page.keyboard.press('ArrowDown');
  expect(await activeId(page)).toBe('gc-3-1');
  await page.keyboard.press('ArrowRight');
  expect(await activeId(page)).toBe('gc-3-2');
});

test('fable matrix: Home and End go to the first and last column of the row', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 20);
  const last = await page.evaluate(() => Number(document.querySelector('.grid').getAttribute('aria-colcount')) - 2);
  await matrix(page).locator('#gc-4-2').click();
  await page.keyboard.press('End');
  expect(await activeId(page)).toBe(`gc-4-${last}`);
  await page.keyboard.press('Home');
  expect(await activeId(page)).toBe('gc-4-0');
});

test('fable matrix: PageDown and PageUp move by the rows a page shows and stop at the ends', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 200);
  const rowsPerPage = await page.evaluate(() => {
    const grid = document.querySelector('.grid');
    const row = document.querySelector('.grid-row');
    return Math.max(1, Math.floor(grid.clientHeight / row.getBoundingClientRect().height));
  });
  await matrix(page).locator('#gc-0-0').click();
  await page.keyboard.press('PageDown');
  expect(await activeId(page)).toBe(`gc-${rowsPerPage}-0`);
  await page.keyboard.press('PageDown');
  expect(await activeId(page)).toBe(`gc-${rowsPerPage * 2}-0`);
  await page.keyboard.press('PageUp');
  expect(await activeId(page)).toBe(`gc-${rowsPerPage}-0`);
  await page.keyboard.press('PageUp');
  await page.keyboard.press('PageUp');
  expect(await activeId(page)).toBe('gc-0-0');
});

test('fable matrix: Shift with the arrow keys grows and shrinks the selected range from the anchor', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 20);
  await matrix(page).locator('#gc-2-1').click();
  expect(await selectedCount(page)).toBe(1);
  await page.keyboard.press('Shift+ArrowDown');
  await page.keyboard.press('Shift+ArrowDown');
  expect(await selectedCount(page)).toBe(3);
  await page.keyboard.press('Shift+ArrowRight');
  expect(await selectedCount(page)).toBe(6);
  expect(await activeId(page)).toBe('gc-4-2');
  await page.keyboard.press('Shift+ArrowUp');
  await page.keyboard.press('Shift+ArrowLeft');
  expect(await selectedCount(page)).toBe(2);
  expect(await activeId(page)).toBe('gc-3-1');
  await page.keyboard.press('ArrowDown');
  expect(await selectedCount(page)).toBe(1);
});

test('fable matrix: Ctrl+A selects every cell and no page text, and Ctrl+C copies the selected range as tab separated lines', async ({ page, browserName }) => {
  await openApp(page);
  await showMatrix(page, 20);
  await matrix(page).locator('#gc-1-0').click();
  await page.keyboard.press('Control+a');
  expect(await page.evaluate(() => window.getSelection().toString())).toBe('');
  const all = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('.grid-cell[role=gridcell]')];
    return { cells: cells.length, selected: cells.filter((c) => c.classList.contains('sel') && c.getAttribute('aria-selected') === 'true').length };
  });
  expect(all.cells).toBeGreaterThan(0);
  expect(all.selected).toBe(all.cells);
  expect(await activeId(page)).toBe('gc-1-0');
  skipOnEngines(test, browserName, ['webkit'], 'headless WebKit raises no copy event for Control+C, so the real shortcut cannot be observed there');
  await matrix(page).locator('#gc-0-0').click();
  await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  await page.evaluate(() => {
    window.__copied = null;
    document.addEventListener('copy', (e) => { window.__copied = e.clipboardData.getData('text/plain'); });
  });
  await page.keyboard.press('Control+c');
  const text = (await page.evaluate(() => (document.querySelector('#gc-0-0') ? [0, 1].map((r) => [0, 1].map((c) => document.querySelector(`#gc-${r}-${c}`).textContent).join('\t')).join('\n') : '')));
  expect(await page.evaluate(() => window.__copied)).toBe(text);
});
