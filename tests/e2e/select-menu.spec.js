import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, openSettings, editor } from './helpers.js';

const group = (page) => page.getByRole('combobox', { name: 'Group by' });
const sort = (page) => page.getByRole('combobox', { name: 'Sort by' });
const list = (page) => page.locator('.choice-list');
const options = (page) => page.locator('.choice-list [role=option]');
const active = (page) => page.locator('.choice-list .is-active');

async function ready(page, width = 1400, height = 900) {
  await page.setViewportSize({ width, height });
  const problems = await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  return problems;
}

async function record(select) {
  await select.evaluate((el) => {
    el.dataset.events = '';
    for (const type of ['input', 'change']) el.addEventListener(type, () => {
      el.dataset.events += `${type};`;
    });
  });
}

test('T-I-05: a click opens our own list with the options of the select, marks the current one and a click on an option changes the value once', async ({ page }) => {
  const problems = await ready(page);
  await record(group(page));
  await group(page).click();
  await expect(list(page)).toBeVisible();
  await expect(list(page)).toHaveAttribute('role', 'listbox');
  await expect(list(page)).toHaveAttribute('aria-label', 'Group by');
  await expect(options(page)).toHaveCount(5);
  await expect(options(page).and(page.locator('[aria-selected=true]'))).toHaveText(/Folder/);
  await expect(page.locator('.choice-list [aria-selected=true]')).toHaveCount(1);
  await expect(group(page)).toHaveAttribute('aria-expanded', 'true');
  await expect(group(page)).toHaveAttribute('aria-haspopup', 'listbox');
  await options(page).filter({ hasText: 'Layer' }).click();
  await expect(list(page)).toHaveCount(0);
  await expect(group(page)).toHaveJSProperty('value', 'layer');
  await expect(group(page)).toHaveAttribute('aria-expanded', 'false');
  expect(await group(page).getAttribute('data-events')).toBe('input;change;');
  await expect(group(page)).toBeFocused();
  expect(problems).toEqual([]);
});

test('T-I-05: the keyboard opens the list with Enter, Space or Alt+Down, moves with the arrows, Home and End, and Enter chooses', async ({ page }) => {
  await ready(page);
  await sort(page).focus();
  await page.keyboard.press('Enter');
  await expect(list(page)).toBeVisible();
  const id = await sort(page).getAttribute('aria-activedescendant');
  expect(id).toMatch(/-option-\d+$/);
  await expect(page.locator(`#${id}`)).toHaveClass(/is-active/);
  await expect(active(page)).toHaveText('File order');
  await page.keyboard.press('ArrowDown');
  await expect(active(page)).toHaveText('Name');
  await page.keyboard.press('ArrowDown');
  await expect(active(page)).toHaveText('Last run');
  await page.keyboard.press('End');
  await expect(active(page)).toHaveText('Rows');
  await page.keyboard.press('Home');
  await expect(active(page)).toHaveText('File order');
  await page.keyboard.press('ArrowUp');
  await expect(active(page)).toHaveText('File order');
  await page.keyboard.press('End');
  await expect(active(page)).toHaveText('Rows');
  await page.keyboard.press('Enter');
  await expect(list(page)).toHaveCount(0);
  await expect(sort(page)).toHaveJSProperty('value', 'rows');
  await page.keyboard.press(' ');
  await expect(list(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);
  await expect(sort(page)).toHaveJSProperty('value', 'rows');
  await page.keyboard.press('Alt+ArrowDown');
  await expect(list(page)).toBeVisible();
  await page.keyboard.press('Alt+ArrowUp');
  await expect(list(page)).toHaveCount(0);
  await expect(sort(page)).toBeFocused();
});

test('T-I-05: typing jumps to the option that starts with the typed letters, and Tab keeps the highlighted option and moves on', async ({ page }) => {
  await ready(page);
  await sort(page).focus();
  await page.keyboard.press('Enter');
  await page.keyboard.type('d');
  await expect(active(page)).toHaveText('Duration');
  await page.keyboard.type('x');
  await expect(active(page)).toHaveText('Duration');
  await page.waitForTimeout(800);
  await page.keyboard.type('n');
  await expect(active(page)).toHaveText('Name');
  await page.keyboard.press('Tab');
  await expect(list(page)).toHaveCount(0);
  await expect(sort(page)).toHaveJSProperty('value', 'name');
  await expect(sort(page)).not.toBeFocused();
});

test('T-I-05: a click outside closes the list without a change and a click on the select while it is open closes it', async ({ page }) => {
  await ready(page);
  await record(group(page));
  await group(page).click();
  await expect(list(page)).toBeVisible();
  await editor(page).click();
  await expect(list(page)).toHaveCount(0);
  await expect(group(page)).toHaveJSProperty('value', 'folder');
  await group(page).click();
  await expect(list(page)).toBeVisible();
  await group(page).click();
  await expect(list(page)).toHaveCount(0);
  await group(page).click();
  await page.mouse.move(700, 400);
  await page.mouse.wheel(0, 200);
  await expect(list(page)).toHaveCount(0);
  expect(await group(page).getAttribute('data-events')).toBe('');
  await group(page).click();
  await expect(list(page)).toBeVisible();
  await page.setViewportSize({ width: 1200, height: 800 });
  await expect(list(page)).toHaveCount(0);
});

test('T-I-05: hovering an option highlights it, a disabled option cannot be chosen, and a disabled select does not open', async ({ page }) => {
  await ready(page);
  await group(page).evaluate((el) => {
    el.options[3].disabled = true;
  });
  await group(page).click();
  await options(page).nth(2).hover();
  await expect(active(page)).toHaveText('Load target');
  await expect(options(page).nth(3)).toHaveAttribute('aria-disabled', 'true');
  await options(page).nth(3).click({ force: true });
  await expect(list(page)).toBeVisible();
  await expect(group(page)).toHaveJSProperty('value', 'folder');
  await page.keyboard.press('Escape');
  await group(page).evaluate((el) => {
    el.disabled = true;
  });
  await group(page).click({ force: true });
  await expect(list(page)).toHaveCount(0);
});

test('T-I-05: programmatic selection still works on the native select and never opens the list', async ({ page }) => {
  await ready(page);
  await group(page).evaluate((el) => { el.value = 'layer'; });
  await expect(group(page)).toHaveJSProperty('value', 'layer');
  await expect(list(page)).toHaveCount(0);
  await page.getByLabel('Sort by').evaluate((el) => { el.value = 'name'; });
  await expect(sort(page)).toHaveJSProperty('value', 'name');
});

test('T-I-05: inside a dialog the list is part of the dialog, Escape closes only the list, a choice applies and the dialog stays open', async ({ page }) => {
  await ready(page);
  await openSettings(page);
  await page.locator('#set-theme').click();
  await expect(page.locator('dialog .choice-list')).toBeVisible();
  await expect(page.locator('body > .choice-list')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.locator('#set-theme').click();
  await options(page).filter({ hasText: 'Dark' }).click();
  await expect(page.locator('#set-theme')).toHaveJSProperty('value', 'dark');
  await expect(page.locator('dialog[open]')).toBeVisible();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('T-I-05: at 390 px the list fits inside the screen and its rows are tall enough to tap', async ({ page }) => {
  await ready(page, 390, 844);
  await openSettings(page);
  await page.locator('#set-culture').click();
  const box = await list(page).boundingBox();
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(390);
  expect(box.y + box.height).toBeLessThanOrEqual(844);
  const row = await options(page).first().boundingBox();
  expect(row.height).toBeGreaterThanOrEqual(30);
  await page.keyboard.press('Escape');
  await expect(list(page)).toHaveCount(0);
});

test('T-I-05: opening a second select closes the first and leaves one list in the page', async ({ page }) => {
  await ready(page);
  await group(page).click();
  await expect(list(page)).toHaveCount(1);
  await sort(page).click();
  await expect(list(page)).toHaveCount(1);
  await expect(list(page)).toHaveAttribute('aria-label', 'Sort by');
  await expect(group(page)).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Escape');
  await expect(page.locator('body > .choice-list, dialog .choice-list')).toHaveCount(0);
});
