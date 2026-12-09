import { test, expect } from '@playwright/test';
import { openApp } from './helpers.js';
import { setUpSetState } from './states.js';

const matrix = (page) => page.getByRole('grid', { name: 'Run results' });
const headerNames = (page) => matrix(page).locator('.grid-hcell .hname');

const VERDICTS = ['changed', 'unchanged', 'skipped', 'failed', 'refused', 'cancelled', 'not-released'];

const rowsFor = (n) =>
  Array.from({ length: n }, (_, i) => ({
    run_id: 'r1',
    file: i === 0 ? 'a-workbook-with-a-long-name-that-goes-on-and-on.xlsx' : `book${i}.xlsx`,
    folder: i === 0 ? 'quarter-end/regional/' : '',
    unit: i === 0 ? 'A sheet with a long name too' : 'S',
    unit_index: 1,
    recipe: 'collect',
    action: i === 0 ? 'replace in formulas' : 'collect',
    compute: '',
    verdict: i === 0 ? 'unchanged' : VERDICTS[i % VERDICTS.length],
    reason_code: '',
    reason: i === 0 ? 'Nothing matched, so the file is left as it was and no copy is made.' : '',
    old_hash: 'a'.repeat(64),
    new_hash: 'b'.repeat(64),
    output: '',
    verified: true,
    signature_removed: false,
    duration_ms: 1
  }));

async function showResult(page, rows) {
  await page.evaluate((r) => {
    window.__quoin.set.addFiles([{ name: 'a.xlsx', relPath: 'a.xlsx', size: 1, lastModified: 1, file: new Blob([new Uint8Array(1)]) }]);
    window.__quoin.shell.showResult(r, 'report');
  }, rows);
  await expect(matrix(page)).toBeVisible();
}

const contrast = (page, a, b) =>
  page.evaluate(
    ([x, y]) => {
      const parse = (css) => css.match(/[\d.]+/g).slice(0, 3).map(Number);
      const lum = (rgb) => rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
      const hi = Math.max(lum(parse(x)), lum(parse(y)));
      const lo = Math.min(lum(parse(x)), lum(parse(y)));
      return (hi + 0.05) / (lo + 0.05);
    },
    [a, b]
  );

const token = (page, name) =>
  page.evaluate((n) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${n})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  }, name);

test('fable u10: showing the unchanged rows does not move the column widths of the result grid', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await openApp(page);
  await showResult(page, rowsFor(8));
  const widths = () => matrix(page).locator('.grid-hcell').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().width)));
  const hidden = await widths();
  await page.getByRole('button', { name: 'Show unchanged rows' }).click();
  await expect(page.getByRole('button', { name: 'Hide unchanged rows' })).toBeVisible();
  expect(await widths()).toEqual(hidden);
  await page.getByRole('button', { name: 'Hide unchanged rows' }).click();
  expect(await widths()).toEqual(hidden);
});

test('fable u10: at 375 wide the verdict column is the second column and on screen, and it goes back to the fifth when the window grows', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openApp(page);
  await showResult(page, rowsFor(8));
  await expect(headerNames(page)).toHaveText(['File', 'Changed', 'Sheet or table', 'Action', 'Calculated by', 'Reason', 'Old version ID', 'New version ID']);
  const inside = await page.evaluate(() => {
    const grid = document.querySelector('[role=grid][aria-label="Run results"]').getBoundingClientRect();
    const head = document.querySelectorAll('[role=grid][aria-label="Run results"] .grid-hcell')[1].getBoundingClientRect();
    return head.left >= grid.left && head.right <= grid.right;
  });
  expect(inside).toBe(true);
  const verdict = matrix(page).locator('.grid-row .grid-cell:not(.grid-index)').nth(1);
  await expect(verdict).toHaveClass(/status-(good|neutral|bad)/);
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(headerNames(page)).toHaveText(['File', 'Sheet or table', 'Action', 'Calculated by', 'Changed', 'Reason', 'Old version ID', 'New version ID']);
  await expect(matrix(page).locator('.grid-row .grid-cell:not(.grid-index)').nth(4)).toHaveClass(/status-(good|neutral|bad)/);
});

test('fable u10: at 375 wide the second column still carries the verdict words and the row still opens its own source row', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await openApp(page);
  await showResult(page, rowsFor(8));
  await expect(matrix(page).locator('.grid-row .grid-cell:not(.grid-index):nth-child(3)')).toHaveText(['Skipped', 'Failed', 'Refused', 'Cancelled', 'Not saved', 'Yes']);
  await matrix(page).locator('.grid-row .grid-cell:not(.grid-index)').nth(1).click();
  expect(await page.evaluate(() => window.__quoin.shell.matrix.selected)).toBe(2);
});

for (const scheme of ['dark', 'light']) {
  test(`fable u10: a disabled primary button is flat and plainly weaker than an enabled one in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openApp(page);
    await setUpSetState(page, 'ready');
    const disabled = page.locator('.btn-primary[disabled], .btn-primary[aria-disabled="true"]').first();
    await expect(disabled).toBeVisible();
    const look = await disabled.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, ink: cs.color, opacity: cs.opacity };
    });
    expect(look.opacity).toBe('1');
    expect(look.bg).not.toBe(await token(page, '--celadon'));
    expect(await contrast(page, look.bg, await token(page, '--celadon'))).toBeGreaterThan(1.3);
    expect(await contrast(page, look.ink, look.bg)).toBeGreaterThan(4.5);
  });
}

for (const scheme of ['dark', 'light']) {
  test(`fable u10: the run bar track has an edge that reads against the page in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await openApp(page);
    await setUpSetState(page, 'indexing');
    const bar = page.locator('.set-bar');
    await expect(bar).toBeVisible();
    const edge = await bar.evaluate((el) => {
      const cs = getComputedStyle(el);
      return { width: cs.borderTopWidth, color: cs.borderTopColor };
    });
    expect(edge.width).toBe('1px');
    expect(await contrast(page, edge.color, await token(page, '--ground'))).toBeGreaterThanOrEqual(3);
    expect(await contrast(page, edge.color, await token(page, '--surface'))).toBeGreaterThanOrEqual(3);
  });
}

test('fable u10: the tooltip has an edge that reads against the grid in the dark theme', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await openApp(page);
  await page.getByRole('button', { name: 'Settings' }).hover();
  const tip = page.locator('.tooltip.tip');
  await expect(tip).toBeVisible();
  const edge = await tip.evaluate((el) => {
    const cs = getComputedStyle(el);
    return { width: cs.borderTopWidth, color: cs.borderTopColor };
  });
  expect(edge.width).toBe('1px');
  expect(await contrast(page, edge.color, await token(page, '--ground'))).toBeGreaterThanOrEqual(3);
});
