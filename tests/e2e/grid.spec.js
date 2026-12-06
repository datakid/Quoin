import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor, runButton } from './helpers.js';

async function runExpression(page, expression) {
  await item(page, 'StudentResults').click();
  await editor(page).fill(expression);
  await runButton(page).click();
  await page.waitForFunction(() => document.querySelector('.grid:not([hidden]) .grid-hcell') || document.querySelector('.message.error, .message.warn'));
}

test.beforeEach(async ({ page }) => {
  await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
});

test('nested values drill in and out through the breadcrumb', async ({ page }) => {
  await runExpression(page, '#table({"Id","Inner","Items"}, {{1, #table({"X","Y"}, {{5,"a"},{6,"b"}}), {10,20}}, {2, [k=1], {}}})');
  await expect(page.locator('.grid-cell.nested').first()).toHaveText('Table');
  await page.locator('.grid-cell.nested').first().dispatchEvent('pointerdown');
  await expect(page.locator('.crumbs').first()).toContainText('Inner [1]');
  await expect(page.locator('.grid-hcell .hname')).toHaveText(['X', 'Y']);
  await page.locator('.crumbs button', { hasText: 'Result' }).click();
  await expect(page.locator('.grid-hcell .hname')).toHaveText(['Id', 'Inner', 'Items']);
  await page.locator('.grid-row').nth(0).locator('.grid-cell.nested').nth(1).dispatchEvent('pointerdown');
  await expect(page.locator('.grid-cell:not(.grid-index)')).toHaveText(['10', '20']);
});

test('error cells show their reason and message in a popover', async ({ page }) => {
  await runExpression(page, 'Table.TransformColumnTypes(#table({"A"}, {{"1"},{"x"}}), {{"A", type number}})');
  await expect(page.locator('.grid-cell.err')).toHaveText('Error');
  await page.locator('.grid-cell.err').dispatchEvent('pointerdown');
  await expect(page.locator('.popover')).toContainText('DataFormat.Error');
  await expect(page.locator('.popover')).toContainText("We couldn't convert to Number.");
});

test('the column menu sorts the view and copies the column name', async ({ page }) => {
  await runExpression(page, '#table({"N","T"}, {{3,"c"},{1,"a"},{2,"b"}})');
  await page.locator('.grid-hcell:not(.grid-index)').first().click();
  await page.getByRole('menuitem', { name: 'Sort descending' }).click();
  await expect(page.locator('.grid-row .grid-cell[role=gridcell]:nth-child(2)')).toHaveText(['3', '2', '1']);
  await page.locator('.grid-hcell:not(.grid-index)').nth(1).click();
  await page.getByRole('menuitem', { name: 'Sort ascending' }).click();
  await expect(page.locator('.grid-row .grid-cell[role=gridcell]:nth-child(2)')).toHaveText(['1', '2', '3']);
});

test('selection and the copy event produce tab-separated text', async ({ page }) => {
  await runExpression(page, '#table({"N","T"}, {{1,"a"},{2,"b"},{3,"c"}})');
  const cells = page.locator('.grid-cell[role=gridcell]');
  await cells.nth(0).dispatchEvent('pointerdown');
  await cells.nth(3).dispatchEvent('pointerdown', { shiftKey: true });
  const text = await page.evaluate(() => {
    const dt = new DataTransfer();
    const copy = new ClipboardEvent('copy', { clipboardData: dt, cancelable: true, bubbles: true });
    document.querySelector('.grid').dispatchEvent(copy);
    return (copy.clipboardData || dt).getData('text/plain');
  });
  expect(text).toBe('1\ta\n2\tb');
});

test('arrow keys move the active cell and the grid exposes it', async ({ page }) => {
  await runExpression(page, '#table({"N","T"}, {{1,"a"},{2,"b"}})');
  await page.locator('.grid').focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.grid')).toHaveAttribute('aria-activedescendant', 'gc-1-1');
  await expect(page.locator('#gc-1-1')).toHaveText('b');
});

test('lists and records appear as tables, scalars as plain text', async ({ page }) => {
  await runExpression(page, '{1, "two", null}');
  await expect(page.locator('.grid-hcell .hname')).toHaveText('Item');
  await expect(page.locator('.grid-cell.null')).toHaveText('null');
  await runButton(page).click();
  await editor(page).fill('[a=1, b="x"]');
  await runButton(page).click();
  await expect(page.locator('.grid-hcell .hname')).toHaveText(['Name', 'Value']);
  await editor(page).fill('1 + 2');
  await runButton(page).click();
  await expect(page.locator('.message')).toHaveText('3');
});

test('a syntax error blocks the run, marks the editor and gives line and column', async ({ page }) => {
  await item(page, 'StudentResults').click();
  await editor(page).fill('let\n  a = 1,\n  b = \nin b');
  await expect(page.locator('.code-area .tok-err')).toBeVisible();
  await runButton(page).click();
  await expect(page.locator('.message.error')).toContainText('Expected an expression. Line 4, column 1.');
  await expect(page.locator('.message.error').getByRole('button', { name: 'Go to the error' })).toBeVisible();
});

test('the timeout stops a run and says so', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Query time limit (seconds)').fill('1');
  await page.getByRole('button', { name: 'Save' }).click();
  await runExpression(page, 'List.Accumulate({1..100000}, 0, (s, c) => s + List.Sum({1..c}))');
  await expect(page.locator('.message.warn')).toContainText('Stopped: the 1-second time limit was reached.', { timeout: 15000 });
});

test('the row cap stops a run at the configured size', async ({ page }) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Row cap').fill('1000');
  await page.getByRole('button', { name: 'Save' }).click();
  await runExpression(page, 'List.Numbers(0, 5000)');
  await expect(page.locator('.message.warn')).toContainText('Stopped at');
});

test('a result with many columns renders only the visible ones', async ({ page }) => {
  await runExpression(page, 'Table.FromRows({List.Numbers(0, 300)}, List.Transform(List.Numbers(0, 300), each "C" & Text.From(_)))');
  const rendered = await page.locator('.grid-hcell:not(.grid-index)').count();
  expect(rendered).toBeGreaterThan(3);
  expect(rendered).toBeLessThan(60);
  await page.locator('.grid').evaluate((el) => {
    el.scrollLeft = 20000;
  });
  await expect(page.locator('.grid-hcell .hname').last()).not.toHaveText('C0');
});

const tipBox = (page) => page.locator('.tooltip.tip');

test('no element in the grid has a title attribute, and a cut cell and a column header show their text in our tooltip', async ({ page }) => {
  await runExpression(page, '#table({\"Id\",\"Note\"}, {{1, \"line one#(lf)line two\"}})');
  await expect(page.locator('.grid [title]')).toHaveCount(0);
  const cell = page.locator('.grid-cell', { hasText: 'line one' });
  await expect(cell).toHaveAttribute('data-tip', 'line one\nline two');
  await cell.hover();
  await expect(tipBox(page)).toBeVisible();
  await expect(tipBox(page)).toHaveText('line one line two');
  await page.mouse.move(2, 2);
  await expect(tipBox(page)).toHaveCount(0);
  const head = page.locator('.grid-hcell:not(.grid-index)').first();
  await expect(head).toHaveAttribute('data-tip', /^Id \(.+\)$/);
  await head.hover();
  await expect(tipBox(page)).toHaveText(/^Id \(.+\)$/);
  await expect(page.locator('.grid [title]')).toHaveCount(0);
});

test('an error cell and a differing cell carry their explanation as an accessible description, not only in the tooltip', async ({ page }) => {
  await runExpression(page, 'Table.TransformColumnTypes(#table({\"A\"}, {{\"1\"},{\"x\"}}), {{\"A\", type number}})');
  const err = page.locator('.grid-cell.err');
  await expect(err).toHaveAttribute('data-tip', /DataFormat\.Error/);
  await expect(err).toHaveAccessibleDescription(/DataFormat\.Error/);
  await expect(page.locator('.grid [title]')).toHaveCount(0);
  await page.evaluate(() => window.__quoin.ws.grid.setDiffs(new Set(['0:0'])));
  const diff = page.locator('.grid-cell.diff');
  await expect(diff).toHaveCount(1);
  await expect(diff).toHaveAttribute('data-tip', 'Differs from the last Excel refresh.');
  await expect(diff).toHaveAccessibleDescription('Differs from the last Excel refresh.');
  await diff.hover();
  await expect(tipBox(page)).toHaveText('Differs from the last Excel refresh.');
});

test('the grid scroller keeps the thin token scroll bar of the stylesheet', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Playwright reports scrollbar-width as none on Firefox, T-NC-11 reads the rules there');
  await runExpression(page, '#table({\"A\"}, {{1}})');
  const look = await page.evaluate(() => {
    const s = getComputedStyle(document.querySelector('.grid'));
    return { width: s.scrollbarWidth, color: s.scrollbarColor, expected: getComputedStyle(document.documentElement).scrollbarColor };
  });
  expect(look.width).toBe('thin');
  expect(look.color).toBe(look.expected);
});
