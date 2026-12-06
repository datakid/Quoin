import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { readZip } from '../../src/core/zip-read.js';
import { ext, fx, openApp, dropTree, waitForSet, saveDownload, skipUnlessChromium, skipOnEngines } from './helpers.js';
import { setUpSetState } from './states.js';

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
  await expect(headers(page)).toHaveText(['File', 'Sheet or table', 'Action', 'Calculated by', 'Changed', 'Reason', 'Old version ID', 'New version ID']);
  const counts = await page.evaluate(() => ({ visible: window.__quoin.shell.matrix.grid.rowCount, unchanged: window.__quoin.shell.matrix.verdicts.filter((v) => v === 'unchanged').length, all: window.__quoin.shell.matrix.verdicts.length }));
  expect(counts.all).toBe(6 + 1 + 1);
  expect(counts.unchanged).toBeGreaterThan(0);
  expect(counts.visible).toBe(counts.all - counts.unchanged);
  await expect(matrix(page).locator('.grid-row').first()).toContainText('books/east/notes.txt');
});

test('fable matrix: a skipped file and a refused file read in words and use the neutral status, changed rows the good one', async ({ page }) => {
  await exportRun(page);
  const cell = (file, col) => matrix(page).locator('.grid-row', { hasText: file }).first().locator('.grid-cell:not(.grid-index)').nth(col);
  await expect(cell('notes.txt', 4)).toHaveText('Skipped');
  await expect(cell('notes.txt', 4)).toHaveClass(/status-neutral/);
  await expect(cell('notes.txt', 5)).toContainText('Skipped. Quoin opens');
  await page.getByRole('button', { name: 'Show unchanged rows' }).click();
  await expect(cell('mixed.xlsm', 4)).toHaveText('No');
  await expect(cell('mixed.xlsm', 4)).toHaveClass(/status-neutral/);
});

test('fable matrix: verdict words and status classes for every verdict', async ({ page }) => {
  await openApp(page);
  await page.evaluate((rows) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(rows, 'report');
  }, fakeRows(7));
  await page.getByRole('button', { name: 'Show unchanged rows' }).click();
  const col = matrix(page).locator('.grid-row .grid-cell:not(.grid-index):nth-child(6)');
  await expect(col).toHaveText(['No', 'Yes', 'Skipped', 'Failed', 'Refused', 'Cancelled', 'Not saved']);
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
  await expect(matrix(page).locator('.grid-row', { hasText: 'book0001.xlsx' })).toHaveCount(1);
  await expect(matrix(page).locator('.grid-row', { hasText: 'book0000.xlsx' })).toHaveCount(0);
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

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const filterBar = (page) => page.locator('.matrix-filter');
const visibleRows = (page) => page.evaluate(() => window.__quoin.shell.matrix.grid.rowCount);
const replaceChange = { recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'DateTime', with: 'MyDateTime', kind: 'text', matchCase: true } };

async function previewedBooks(page) {
  await openApp(page);
  await dropTree(page, [{ name: 'books', children: [['mixed.xlsm', fx('mixed.xlsm')], ['pq_simple.xlsx', ext('pq_simple.xlsx')]].map(([name, path]) => ({ name, data: b64(path) })) }]);
  await waitForSet(page);
  await page.locator('input[aria-label="Recipe file"]').setInputFiles({ name: 'my.quoin-recipe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(replaceChange)) });
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await expect(matrix(page)).toBeVisible();
}

test('fable matrix: unchanged rows are hidden by default, the line says how many, and the button shows and hides them', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 14);
  await expect(filterBar(page).getByRole('status')).toHaveText('2 unchanged rows are hidden');
  expect(await visibleRows(page)).toBe(12);
  await expect(matrix(page).locator('.grid-cell[role=gridcell]', { hasText: /^No$/ })).toHaveCount(0);
  const show = filterBar(page).getByRole('button', { name: 'Show unchanged rows' });
  await expect(show).not.toHaveAttribute('aria-pressed');
  await show.click();
  expect(await visibleRows(page)).toBe(14);
  const hide = filterBar(page).getByRole('button', { name: 'Hide unchanged rows' });
  await expect(hide).not.toHaveAttribute('aria-pressed');
  await expect(filterBar(page).getByRole('button', { name: 'Show unchanged rows' })).toHaveCount(0);
  await expect(filterBar(page).getByRole('status')).toHaveText('');
  await hide.click();
  expect(await visibleRows(page)).toBe(12);
  await expect(filterBar(page).getByRole('button', { name: 'Show unchanged rows' })).not.toHaveAttribute('aria-pressed');
  await expect(filterBar(page).getByRole('button', { name: 'Hide unchanged rows' })).toHaveCount(0);
});

test('fable matrix: one unchanged row says so in the singular and a result with none draws neither the line nor the button', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 7);
  await expect(filterBar(page).getByRole('status')).toHaveText('1 unchanged row is hidden');
  await page.evaluate((rows) => window.__quoin.shell.showResult(rows, 'report'), fakeRows(7).slice(1));
  await expect(filterBar(page)).toBeHidden();
  await expect(page.getByRole('button', { name: /unchanged rows/ })).toHaveCount(0);
  expect(await visibleRows(page)).toBe(6);
});

test('fable matrix: the toggle is reachable and works from the keyboard, and its state survives drawing the result again', async ({ page }) => {
  await openApp(page);
  await showMatrix(page, 14);
  const show = filterBar(page).getByRole('button', { name: 'Show unchanged rows' });
  await show.focus();
  await page.keyboard.press('Enter');
  expect(await visibleRows(page)).toBe(14);
  await expect(filterBar(page).getByRole('button', { name: 'Hide unchanged rows' })).toBeFocused();
  await page.evaluate((rows) => window.__quoin.shell.showResult(rows, 'report'), fakeRows(21));
  expect(await visibleRows(page)).toBe(21);
  await expect(filterBar(page).getByRole('button', { name: 'Hide unchanged rows' })).not.toHaveAttribute('aria-pressed');
  await filterBar(page).getByRole('button', { name: 'Hide unchanged rows' }).press('Space');
  expect(await visibleRows(page)).toBe(18);
});

test('fable matrix: a row picked while unchanged rows are hidden and after they are shown opens the diff of its own source row', async ({ page }) => {
  await previewedBooks(page);
  const source = await page.evaluate(() => {
    const rows = window.__quoin.preview.rows;
    return { changed: rows.findIndex((r) => r.verdict === 'changed'), before: rows.slice(0, rows.findIndex((r) => r.verdict === 'changed')).filter((r) => r.verdict === 'unchanged').length };
  });
  expect(source.changed).toBeGreaterThanOrEqual(0);
  const regionLabel = () => page.locator('.set-detail').getByRole('region').getAttribute('aria-label');
  const clickChanged = async () => {
    await matrix(page).locator('.grid-row').filter({ hasText: 'Yes' }).first().locator('.grid-cell:not(.grid-index)').first().click();
    await expect(page.locator('.set-detail').getByRole('region')).toHaveCount(1);
  };
  await clickChanged();
  expect(await page.evaluate(() => window.__quoin.shell.matrix.selected)).toBe(source.changed);
  const hiddenLabel = await regionLabel();
  await page.getByRole('button', { name: 'Show unchanged rows' }).click();
  await expect(page.locator('.set-detail')).toContainText('Select a row to see what changes.');
  await clickChanged();
  expect(await page.evaluate(() => window.__quoin.shell.matrix.selected)).toBe(source.changed);
  expect(await regionLabel()).toBe(hiddenLabel);
  expect(await page.evaluate((i) => window.__quoin.shell.matrix.visible[i], source.changed)).toBe(source.changed);
});

test('fable matrix: the report CSV still holds every row, hidden ones included', async ({ page }, testInfo) => {
  await previewedBooks(page);
  const total = await page.evaluate(() => window.__quoin.preview.rows.length);
  const hidden = await page.evaluate(() => window.__quoin.preview.rows.filter((r) => r.verdict === 'unchanged').length);
  expect(hidden).toBeGreaterThan(0);
  expect(await visibleRows(page)).toBe(total - hidden);
  const path = join(testInfo.outputPath('get'), 'out.zip');
  await saveDownload(page, page.getByRole('button', { name: 'Get', exact: true }), path);
  const zip = readZip(new Uint8Array(readFileSync(path)));
  const entry = zip.entries.find((e) => e.name === 'report.csv');
  expect(entry).toBeTruthy();
  const lines = new TextDecoder().decode((await entry.read()).slice(3)).split('\r\n').filter(Boolean);
  expect(lines.length - 1).toBe(total);
  expect(lines.slice(1).filter((l) => l.includes('unchanged')).length).toBe(hidden);
});

for (const theme of ['light', 'dark']) {
  test(`fable matrix: the result with its unchanged-rows line has no axe violations in the ${theme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await openApp(page);
    await showMatrix(page, 14);
    await expect(filterBar(page)).toBeVisible();
    for (const shown of [false, true]) {
      if (shown) await filterBar(page).getByRole('button', { name: 'Show unchanged rows' }).click();
      await page.evaluate(axeSource);
      const result = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }));
      expect(result.violations.map((v) => `${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
    }
  });
}

for (const state of ['indexing', 'running']) {
  test(`fable matrix: the run bar while ${state} is a progressbar with its range and value, and is not a progress element`, async ({ page }) => {
    await openApp(page);
    await setUpSetState(page, state);
    const bar = page.locator('.set-bar');
    await expect(bar).toBeVisible();
    await expect(bar).toHaveAttribute('role', 'progressbar');
    await expect(bar).toHaveAttribute('aria-valuemin', '0');
    await expect(bar).toHaveAttribute('aria-valuemax', '4');
    await expect(bar).toHaveAttribute('aria-valuenow', '1');
    await expect(bar).toHaveAttribute('aria-label', /.+/);
    expect(await bar.evaluate((el) => el.tagName.toLowerCase())).not.toBe('progress');
    const filled = await bar.evaluate((el) => el.querySelector('.set-bar-fill').getBoundingClientRect().width / el.getBoundingClientRect().width);
    expect(filled).toBeCloseTo(0.25, 1);
  });
}

test('fable matrix: the run bar is hidden outside a run', async ({ page }) => {
  await openApp(page);
  await setUpSetState(page, 'ready');
  await expect(page.locator('.set-bar')).toBeHidden();
});

test('fable matrix: in forced colors the run bar has a border and its fill is the Highlight system colour', async ({ page, browserName }) => {
  skipUnlessChromium(test, browserName, 'forced-colors emulation is asserted in Chromium only');
  await page.emulateMedia({ forcedColors: 'active' });
  await openApp(page);
  await setUpSetState(page, 'indexing');
  const look = await page.locator('.set-bar').evaluate((el) => {
    const fill = getComputedStyle(el.querySelector('.set-bar-fill')).backgroundColor;
    const probe = document.createElement('div');
    probe.style.backgroundColor = 'Highlight';
    document.body.append(probe);
    const highlight = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return { fill, highlight, border: getComputedStyle(el).borderTopWidth };
  });
  expect(look.fill).toBe(look.highlight);
  expect(parseFloat(look.border)).toBeGreaterThanOrEqual(1);
});

test('fable matrix: the file filter has our own clear button that shows only with text, can be tabbed to, and Escape clears it too', async ({ page }) => {
  await openApp(page);
  await setUpSetState(page, 'ready');
  const box = page.getByRole('searchbox', { name: 'Filter files' });
  const clear = page.locator('.set-files').getByRole('button', { name: 'Clear filter', exact: true });
  await expect(clear).toBeHidden();
  await box.fill('book3');
  await expect(page.locator('.set-file')).toHaveCount(1);
  await expect(clear).toBeVisible();
  await box.focus();
  await page.keyboard.press('Tab');
  await expect(clear).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(box).toHaveValue('');
  await expect(box).toBeFocused();
  await expect(page.locator('.set-file')).toHaveCount(4);
  await expect(clear).toBeHidden();
  await box.fill('zzz');
  await expect(page.locator('.set-file')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(box).toHaveValue('');
  await expect(page.locator('.set-file')).toHaveCount(4);
  await box.fill('book2');
  await clear.click();
  await expect(box).toHaveValue('');
  await expect(page.locator('.set-file')).toHaveCount(4);
});

test('fable matrix: the engine\'s own search clear button is hidden so the filter shows only one', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium draws a clear pseudo-element that a screenshot can compare');
  await openApp(page);
  await setUpSetState(page, 'ready');
  const box = page.getByRole('searchbox', { name: 'Filter files' });
  await box.fill('book3');
  await box.focus();
  const area = page.locator('.set-filter-box');
  const shot = () => area.screenshot({ animations: 'disabled', caret: 'hide' });
  const shipped = await shot();
  await page.evaluate(() => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync('.set-filter::-webkit-search-cancel-button { display: block !important; appearance: auto !important; -webkit-appearance: searchfield-cancel-button !important; }');
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  });
  const forced = await shot();
  expect(Buffer.compare(shipped, forced)).not.toBe(0);
});

test('fable matrix: the file list and the panes keep the thin token scroll bar of the stylesheet', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reports scrollbar-width as none on Firefox, T-NC-11 reads the rules there');
  await openApp(page);
  await setUpSetState(page, 'done');
  const looks = await page.evaluate(() => ['.set-list', '.set-files', '.set-result'].map((sel) => {
    const el = document.querySelector(sel);
    if (!el) return { sel, missing: true };
    const s = getComputedStyle(el);
    return { sel, width: s.scrollbarWidth, color: s.scrollbarColor, expected: getComputedStyle(document.documentElement).scrollbarColor };
  }));
  for (const look of looks) {
    expect(look.missing, look.sel).toBeUndefined();
    expect(look.width, look.sel).toBe('thin');
    expect(look.color, look.sel).toBe(look.expected);
  }
});

test('fable matrix: a Versions row that wraps keeps its second line under the name, not under the arrow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page);
  await dropTree(page, [{ name: 'books', children: [{ name: 'pq_simple.xlsx', data: b64(ext('pq_simple.xlsx')) }, { name: 'pq_vba_complex.xlsm', data: b64(ext('pq_vba_complex.xlsm')) }] }]);
  await waitForSet(page);
  const recipe = { recipe: 'inject', v: 1, inject: { target: 'query', op: 'replace', match: 'name', name: 'StudentResults', source: 'inline', text: 'let\n    Source = 2\nin\n    Source', refreshOnLoad: false } };
  await page.locator('input[aria-label="Recipe file"]').setInputFiles({ name: 'students.quoin-recipe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(recipe)) });
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  await page.waitForSelector('[role=grid]');
  const rows = await page.evaluate(() => [...document.querySelectorAll('.variant-head')].map((head) => {
    const name = head.querySelector('.variant-name').getBoundingClientRect();
    const meta = head.querySelector('.variant-summary').getBoundingClientRect();
    return { text: head.querySelector('.variant-name').textContent, nameLeft: name.left, metaLeft: meta.left, metaTop: meta.top, nameTop: name.top };
  }));
  expect(rows.length).toBeGreaterThan(3);
  for (const row of rows) expect(row.metaLeft, row.text).toBeGreaterThanOrEqual(row.nameLeft - 0.5);
});
