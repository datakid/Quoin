import { test, expect } from '@playwright/test';
import { ext, fx, openApp, loadFile, item, editor } from './helpers.js';

const popup = (page) => page.locator('.autocomplete');
const rows = (page) => popup(page).locator('.ac-row');
const labels = (page) => popup(page).locator('.ac-text');

const STEPS = [
  'let',
  '    Source = #table({"Name", "Age", "City"}, {{"Ann", 30, "Oslo"}, {"Bob", 25, "Rome"}}),',
  '    #"Sorted Rows" = Table.Sort(Source, {{"Name", Order.Ascending}}),',
  '    Next = Source',
  'in',
  '    Next'
].join('\n');

const REFS = [
  'let',
  '    Source = #table({"A"}, {{1}}),',
  '    One = Table.AddColumn(Source, "B", each 1),',
  '    Two = Table.AddColumn(One, "C", each Source[A]),',
  '    // Source here is only a comment',
  '    Three = Table.Combine({Source, Two, #table({"Source"}, {})})',
  'in',
  '    Three'
].join('\n');

async function setup(page, text, { file = 'pq_simple.xlsx', name = 'StudentResults', csv = false } = {}) {
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openApp(page);
  await loadFile(page, csv ? fx(file) : ext(file));
  await item(page, name).click();
  await editor(page).fill(text);
  return problems;
}

async function caretAt(page, offset) {
  await editor(page).evaluate((el, o) => {
    el.focus();
    el.setSelectionRange(o, o);
  }, offset);
}

async function caretAfter(page, needle, nth = 0) {
  const text = await editor(page).inputValue();
  let i = -1;
  for (let k = 0; k <= nth; k++) i = text.indexOf(needle, i + 1);
  await caretAt(page, i + needle.length);
}

test('T-WB-20x: typing a library prefix opens the list, Tab inserts the first and closes it', async ({ page }) => {
  const problems = await setup(page, '');
  await editor(page).focus();
  await page.keyboard.type('Table.SelectR');
  await expect(popup(page)).toBeVisible();
  await expect(labels(page).first()).toHaveText(/Table\.SelectRows/);
  await expect(editor(page)).toHaveAttribute('aria-activedescendant', /.+/);
  await page.keyboard.press('Tab');
  await expect(popup(page)).toBeHidden();
  expect(await editor(page).inputValue()).toBe('Table.SelectRows');
  expect(problems).toEqual([]);
});

test('T-WB-20x: Escape closes the list and keeps the text, and a string literal never opens one', async ({ page }) => {
  await setup(page, '');
  await editor(page).focus();
  await page.keyboard.type('Text.Up');
  await expect(popup(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(popup(page)).toBeHidden();
  expect(await editor(page).inputValue()).toBe('Text.Up');
  await editor(page).fill('');
  await page.keyboard.type('"Tab');
  await expect(popup(page)).toBeHidden();
});

test('T-WB-20x: Ctrl+Space lists names, the arrows move the choice and Enter inserts it', async ({ page }) => {
  await setup(page, '');
  await editor(page).focus();
  await page.keyboard.press('Control+Space');
  await expect(popup(page)).toBeVisible();
  const second = (await labels(page).nth(1).textContent()).trim();
  await page.keyboard.press('ArrowDown');
  await expect(rows(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Enter');
  await expect(popup(page)).toBeHidden();
  expect(await editor(page).inputValue()).toBe(second);
});

test('T-WB-20x: steps before the caret are offered and a name with a space is inserted quoted', async ({ page }) => {
  await setup(page, STEPS);
  await caretAfter(page, 'Next = ');
  await page.keyboard.type('Sor');
  await expect(rows(page).first()).toHaveAttribute('aria-label', /^Sorted Rows, /);
  await page.keyboard.press('Enter');
  expect(await editor(page).inputValue()).toContain('Next = #"Sorted Rows"');
});

test('T-WB-20x: a step is not offered inside its own definition or before it', async ({ page }) => {
  await setup(page, STEPS);
  await caretAfter(page, 'Source = ');
  await page.keyboard.type('Sor');
  const all = (await labels(page).allTextContents()).join('|');
  expect(all).not.toContain('Sorted Rows');
});

test('T-WB-20x: columns are offered inside brackets after a run and still after an edit below the steps they come from, but not after an edit above them', async ({ page }) => {
  await setup(page, STEPS);
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(3);
  await editor(page).fill(STEPS.replace('Next = Source', 'Next = Table.SelectRows(Source, each true)'));
  await caretAfter(page, 'each ');
  await page.keyboard.type('[');
  await expect(popup(page)).toBeHidden();
  await page.keyboard.press('Control+Space');
  await expect(popup(page)).toBeVisible();
  expect((await labels(page).allTextContents()).map((t) => t.trim())).toEqual(expect.arrayContaining(['Name', 'Age', 'City']));
  await page.keyboard.type('Ci');
  await expect(rows(page)).toHaveCount(1);
  await page.keyboard.press('Enter');
  expect(await editor(page).inputValue()).toContain('each [City');
  await editor(page).fill(STEPS.replace('"Name", "Age", "City"', '"Name", "Age", "Town"').replace('Next = Source', 'Next = Table.SelectRows(Source, each true)'));
  await caretAfter(page, 'each ');
  await page.keyboard.type('[');
  await page.keyboard.press('Control+Space');
  const after = (await labels(page).allTextContents()).map((t) => t.trim());
  expect(after).not.toContain('City');
  expect(after).not.toContain('Name');
});

test('T-WB-20x: signature help marks optional parameters and follows the argument', async ({ page }) => {
  await setup(page, '');
  await editor(page).focus();
  await page.keyboard.type('Table.AddColumn(');
  const tip = page.locator('.signature');
  await expect(tip).toBeVisible();
  await expect(tip.locator('.sig-param.is-current')).toHaveText('table');
  await expect(tip).toContainText('columnType?');
  await page.keyboard.type('Source, ');
  await expect(tip.locator('.sig-param.is-current')).toHaveText('newColumnName');
  await page.keyboard.type('"x", each 1)');
  await expect(tip).toBeHidden();
});

test('T-WB-20x: F12 on a step name jumps to its binding, and on a query name opens that query', async ({ page }) => {
  await setup(page, STEPS);
  await caretAfter(page, 'Next = Sour');
  await page.keyboard.press('F12');
  const pos = await editor(page).evaluate((el) => el.selectionStart);
  expect(pos).toBe(STEPS.indexOf('Source ='));
  await setup(page, 'Sales', { file: 'csv-query.xlsx', name: 'StudentResults', csv: true });
  await caretAfter(page, 'Sal');
  await page.keyboard.press('F12');
  await expect(page.locator('[role=treeitem][aria-selected=true]')).toHaveAttribute('data-name', 'Sales');
});

test('T-WB-20x: Ctrl+click on a name goes to its definition', async ({ page }) => {
  await setup(page, 'Sales', { file: 'csv-query.xlsx', name: 'StudentResults', csv: true });
  await editor(page).click({ position: { x: 36, y: 22 }, modifiers: ['Control'] });
  await expect(page.locator('[role=treeitem][aria-selected=true]')).toHaveAttribute('data-name', 'Sales');
});

test('T-WB-20x: Shift+F12 on a step lists its references, none from comments or strings', async ({ page }) => {
  await setup(page, REFS);
  await caretAt(page, REFS.indexOf('Source =') + 2);
  await page.keyboard.press('Shift+F12');
  await expect(page.locator('[role=tab][data-tab="references"]')).toHaveAttribute('aria-selected', 'true');
  const list = page.locator('.refs-list .ref-row');
  const excerpts = await list.locator('.ref-code').allTextContents();
  expect(excerpts.filter((t) => !t.includes('#table({"A"}, {{1}})') || t.includes('Table.')).length).toBe(3);
  expect(excerpts.some((t) => t.includes('only a comment'))).toBe(false);
  expect(excerpts.some((t) => t.includes('#table({"Source"}'))).toBe(true);
  const total = await list.count();
  expect(total).toBeGreaterThanOrEqual(3);
  expect(total).toBeLessThanOrEqual(4);
});

test('T-WB-20x: the references of a step are the references inside its own query only', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await loadFile(page, ext('pq_vba_complex.xlsm'));
  const names = await page.locator('[role=treeitem][data-type=query]').evaluateAll((els) => els.map((e) => e.dataset.name));
  const body = 'let\n    Source = #table({"A"}, {{1}}),\n    Next = Table.AddColumn(Source, "B", each 1)\nin\n    Next';
  for (const name of names.filter((n) => n !== 'fGetNamedRange')) {
    await page.locator(`[role=treeitem][data-name="${name}"]`).click();
    await editor(page).fill(body);
  }
  await page.locator(`[role=treeitem][data-name="${names.find((n) => n === 'RawInput')}"]`).click();
  await caretAt(page, body.indexOf('Source =') + 2);
  await page.keyboard.press('Shift+F12');
  const items = await page.locator('.refs-list .ref-item').allTextContents();
  expect([...new Set(items)]).toEqual(['RawInput']);
});

test('T-WB-20x: Shift+F12 shows the References tab even when the dock was collapsed', async ({ page }) => {
  await setup(page, REFS);
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Write', exact: true }).click();
  await caretAt(page, REFS.indexOf('Source =') + 2);
  await page.keyboard.press('Shift+F12');
  await expect(page.locator('.refs-head')).toBeVisible();
});

test('T-WB-20x: F2 renames a step and its readers, and on a query name explains why not', async ({ page }) => {
  await setup(page, REFS);
  await caretAt(page, REFS.indexOf('One =') + 1);
  await page.keyboard.press('F2');
  const box = page.locator('.popover input[type=text], .popover input:not([type])').first();
  await expect(box).toBeVisible();
  await box.fill('Uno');
  await page.keyboard.press('Enter');
  const text = await editor(page).inputValue();
  expect(text).toContain('Uno = Table.AddColumn(Source');
  expect(text).toContain('Table.AddColumn(Uno, "C"');
  await setup(page, 'Sales', { file: 'csv-query.xlsx', name: 'StudentResults', csv: true });
  await caretAfter(page, 'Sal');
  await page.keyboard.press('F2');
  await expect(page.locator('.statusbar')).toContainText('F2 renames a step');
});
