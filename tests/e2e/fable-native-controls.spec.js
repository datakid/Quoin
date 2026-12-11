import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, changesButton } from './helpers.js';

const settingsButton = (page) => page.getByRole('button', { name: 'Settings' });
const tip = (page) => page.locator('.tooltip.tip');

async function tabTo(page, locator) {
  for (const key of ['Tab', 'Shift+Tab']) {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press(key);
      if (await locator.evaluate((el) => el === document.activeElement)) return;
    }
  }
  throw new Error('the element never took focus by keyboard');
}

test('T-NC-1 a tooltip is our own element: it shows after a pause on hover, is described by aria, can be reached by the pointer, and goes away on leaving', async ({ page }) => {
  await openApp(page);
  const target = settingsButton(page);
  await expect(target).toHaveAttribute('data-tip', 'Settings');
  await expect(target).not.toHaveAttribute('title', /.*/);
  await target.hover();
  await expect(tip(page)).toBeVisible();
  await expect(tip(page)).toHaveText('Settings');
  await expect(tip(page)).toHaveAttribute('role', 'tooltip');
  await expect(target).toHaveAttribute('aria-describedby', 'quoin-tip');
  const box = await tip(page).boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(400);
  await expect(tip(page)).toBeVisible();
  await page.mouse.move(2, 2);
  await expect(tip(page)).toHaveCount(0);
  await expect(target).not.toHaveAttribute('aria-describedby', /.*/);
});

test('T-NC-2 a tooltip also shows on keyboard focus, and Escape hides it without anything else happening', async ({ page }) => {
  await openApp(page);
  const target = settingsButton(page);
  await tabTo(page, target);
  await expect(tip(page)).toBeVisible();
  await expect(tip(page)).toHaveText('Settings');
  await page.keyboard.press('Escape');
  await expect(tip(page)).toHaveCount(0);
  await expect(target).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(tip(page)).toBeVisible();
});

test('T-NC-3 the disabled-looking download button still explains itself, by hover and by keyboard', async ({ page }) => {
  await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  const dl = changesButton(page);
  await expect(dl).toHaveAttribute('aria-disabled', 'true');
  await expect(dl).toHaveAttribute('data-tip', 'No changes yet.');
  await dl.hover();
  await expect(tip(page)).toHaveText('No changes yet.');
  await page.mouse.move(2, 2);
  await expect(tip(page)).toHaveCount(0);
  await page.locator('.topbar .palette-trigger').focus();
  await page.keyboard.press('Tab');
  await expect(dl).toBeFocused();
  await expect(tip(page)).toHaveText('No changes yet.');
});

test('T-NC-4 nothing in the page uses the title attribute, a select or a progress element', async ({ page }) => {
  await openApp(page);
  await expect(page.locator('[title]')).toHaveCount(0);
  await expect(page.locator('select, progress, meter, datalist')).toHaveCount(0);
  await settingsButton(page).click();
  await expect(page.locator('dialog[open]')).toBeVisible();
  await expect(page.locator('[title]')).toHaveCount(0);
  await expect(page.locator('select, progress, meter, datalist')).toHaveCount(0);
});

test('T-NC-5 the settings choices are comboboxes with a listbox of options, driven by pointer and keyboard like a native select', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const theme = page.locator('#set-theme');
  await expect(theme).toHaveAttribute('role', 'combobox');
  await expect(theme).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByLabel('Theme')).toHaveCount(1);
  await expect(theme).toHaveText('System');

  await theme.click();
  await expect(theme).toHaveAttribute('aria-expanded', 'true');
  const list = page.getByRole('listbox', { name: 'Theme' });
  await expect(list).toBeVisible();
  await expect(list.getByRole('option')).toHaveText(['System', 'Light', 'Dark']);
  await expect(list.getByRole('option', { name: 'System' })).toHaveAttribute('aria-selected', 'true');
  await expect(theme).toHaveAttribute('aria-activedescendant', /set-theme-option-0$/);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(theme).toHaveAttribute('aria-activedescendant', /set-theme-option-2$/);
  await page.keyboard.press('ArrowDown');
  await expect(theme).toHaveAttribute('aria-activedescendant', /set-theme-option-2$/);
  await page.keyboard.press('Home');
  await expect(theme).toHaveAttribute('aria-activedescendant', /set-theme-option-0$/);
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(list).toHaveCount(0);
  await expect(theme).toHaveText('Dark');
  await expect(theme).toHaveAttribute('aria-expanded', 'false');
  await expect(theme).toBeFocused();
  expect(await theme.evaluate((el) => el.value)).toBe('dark');

  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('T-NC-6 Escape closes an open list first and the dialog only on the next press; clicking elsewhere closes it with no change', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const density = page.locator('#set-density');
  await density.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(page.locator('dialog[open]')).toBeVisible();
  await expect(density).toHaveText('Comfortable');
  await expect(density).toBeFocused();

  await density.click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.locator('dialog[open] h2').click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(density).toHaveText('Comfortable');

  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('T-NC-7 typing finds an option in a long list, a repeated letter cycles, and the list scrolls to keep the active option in view', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const culture = page.locator('#set-culture');
  await culture.focus();
  const labels = await culture.evaluate((el) => {
    el.click();
    return [...document.querySelectorAll('.choice-list [role=option]')].map((o) => o.textContent);
  });
  expect(labels.length).toBeGreaterThan(5);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  const startsWithE = labels.filter((l) => l.toLowerCase().startsWith('e'));
  expect(startsWithE.length).toBeGreaterThan(1);
  const after = (label) => {
    const from = labels.indexOf(label);
    for (let k = 1; k <= labels.length; k++) {
      const next = labels[(from + k) % labels.length];
      if (next.toLowerCase().startsWith('e')) return next;
    }
    return null;
  };
  const shown = (await culture.textContent()).trim();
  const first = after(shown);
  const second = after(first);
  expect(second).not.toBe(first);

  await page.keyboard.type('e');
  await expect(page.getByRole('listbox')).toBeVisible();
  const activeText = () => page.locator('.choice-option.is-active').textContent();
  expect(await activeText()).toBe(first);
  await page.waitForTimeout(800);
  await page.keyboard.type('e');
  expect(await activeText()).toBe(second);

  await page.keyboard.press('End');
  const last = page.locator('.choice-option').last();
  await expect(last).toHaveClass(/is-active/);
  const inView = await page.evaluate(() => {
    const list = document.querySelector('.choice-list').getBoundingClientRect();
    const opt = document.querySelector('.choice-option.is-active').getBoundingClientRect();
    return opt.top >= list.top - 1 && opt.bottom <= list.bottom + 1;
  });
  expect(inView).toBe(true);
  await page.keyboard.press('Enter');
  await expect(culture).toHaveText(labels[labels.length - 1]);
});

test('T-NC-8 the list sits inside the window even next to its edge, and a click on an option chooses it', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 420 });
  await openApp(page);
  await settingsButton(page).click();
  const culture = page.locator('#set-culture');
  await culture.click();
  const geometry = await page.evaluate(() => {
    const r = document.querySelector('.choice-list').getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, w: innerWidth, h: innerHeight };
  });
  expect(geometry.top).toBeGreaterThanOrEqual(0);
  expect(geometry.bottom).toBeLessThanOrEqual(geometry.h);
  expect(geometry.left).toBeGreaterThanOrEqual(0);
  expect(geometry.right).toBeLessThanOrEqual(geometry.w);
  const options = page.getByRole('listbox').getByRole('option');
  const target = options.nth(2);
  const text = await target.textContent();
  await target.click();
  await expect(culture).toHaveText(text);
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

test('T-NC-9 a checkbox is drawn by our CSS: no native appearance, its own size, its checked state painted, and it toggles by click, by Space and by its label', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openApp(page);
  await settingsButton(page).click();
  const box = page.locator('#set-guard');
  const look = () => box.evaluate((el) => {
    const c = getComputedStyle(el);
    const mark = getComputedStyle(el, '::before');
    return { appearance: c.appearance, width: c.width, height: c.height, background: c.backgroundColor, border: c.borderTopColor, markContent: mark.content };
  });
  const before = await look();
  expect(before.appearance).toBe('none');
  expect(before.width).toBe('18px');
  expect(before.height).toBe('18px');
  expect(before.markContent).not.toBe('none');
  const wasChecked = await box.isChecked();
  await box.click();
  expect(await box.isChecked()).toBe(!wasChecked);
  const after = await look();
  expect(after.background).not.toBe(before.background);
  await box.focus();
  await page.keyboard.press('Space');
  expect(await box.isChecked()).toBe(wasChecked);
  await page.locator('label[for="set-guard"]').click();
  expect(await box.isChecked()).toBe(!wasChecked);
  expect((await look()).background).toBe(after.background);
});

test('T-NC-10 a number box shows no engine spin buttons and still steps by the arrow keys', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const timeout = page.locator('#set-timeout');
  expect(await timeout.evaluate((el) => getComputedStyle(el).appearance)).toBe('textfield');
  const before = Number(await timeout.inputValue());
  await timeout.focus();
  await page.keyboard.press('ArrowUp');
  expect(Number(await timeout.inputValue())).toBe(before + 1);
});

test('T-NC-11 our stylesheet gives every scroller a thin bar in a token colour, and an expandable section draws its own arrow', async ({ page }) => {
  await openApp(page);
  const info = await page.evaluate(() => {
    const rules = [];
    const walk = (list) => {
      for (const rule of list) {
        if (rule.cssRules && !rule.selectorText) walk(rule.cssRules);
        else if (rule.selectorText) rules.push(rule);
      }
    };
    for (const sheet of document.styleSheets) {
      try {
        walk(sheet.cssRules);
      } catch (error) {
        continue;
      }
    }
    const declared = (selector, property) => rules.filter((r) => r.selectorText === selector).map((r) => r.style.getPropertyValue(property)).filter(Boolean);
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = 'More';
    details.append(summary, document.createTextNode('body'));
    document.body.append(details);
    const out = {
      width: declared('*', 'scrollbar-width'),
      colorKnown: CSS.supports('scrollbar-color', 'auto'),
      color: declared(':root', 'scrollbar-color'),
      listStyle: getComputedStyle(summary).listStyleType,
      arrow: getComputedStyle(summary, '::before').content
    };
    details.remove();
    return out;
  });
  expect(info.width).toEqual(['thin']);
  if (info.colorKnown) {
    expect(info.color).toHaveLength(1);
    expect(info.color[0]).toContain('var(--line-strong)');
  }
  expect(info.listStyle).toBe('none');
  expect(info.arrow).not.toBe('none');
});

test('T-NC-12 Ctrl+Enter and Ctrl+click on a choice do not open its list, and Escape then closes the dialog at once', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const theme = page.locator('#set-theme');
  await theme.focus();
  await page.keyboard.press('Control+Enter');
  await theme.click({ modifiers: ['Control'] });
  await expect(theme).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.keyboard.press('?');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).toHaveCount(0);
});

test('T-NC-13 Space opens a choice and the list stays open, a second Space picks, and the engine does not click the button again on key up', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const density = page.locator('#set-density');
  await density.focus();
  await page.keyboard.press('Space');
  await expect(density).toHaveAttribute('aria-expanded', 'true');
  await page.waitForTimeout(150);
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Space');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(density).toHaveText('Compact');
  await page.waitForTimeout(150);
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await expect(density).toHaveAttribute('aria-expanded', 'false');
});

async function twoChildTrigger(page) {
  await page.evaluate(() => {
    const trigger = document.createElement('button');
    trigger.id = 'probe-trigger';
    trigger.setAttribute('data-tip', 'Two parts');
    trigger.style.cssText = 'position:fixed;left:240px;top:260px;display:flex;gap:40px;padding:12px;z-index:5';
    for (const id of ['probe-a', 'probe-b']) {
      const part = document.createElement('span');
      part.id = id;
      part.textContent = id;
      part.style.cssText = 'display:block;width:70px;height:30px';
      trigger.append(part);
    }
    document.body.append(trigger);
  });
}

const centreOf = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

test('T-NC-14 a tooltip dismissed with Escape stays gone while the pointer moves between two parts of the same trigger, and comes back after the pointer has left it', async ({ page }) => {
  await openApp(page);
  await twoChildTrigger(page);
  const first = await centreOf(page.locator('#probe-a'));
  const second = await centreOf(page.locator('#probe-b'));
  await page.mouse.move(first.x, first.y);
  await expect(tip(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(tip(page)).toHaveCount(0);
  await page.mouse.move(second.x, second.y);
  await page.waitForTimeout(900);
  await expect(tip(page)).toHaveCount(0);
  await page.mouse.move(second.x, second.y + 200);
  await page.mouse.move(first.x, first.y);
  await expect(tip(page)).toBeVisible();
});

test('T-NC-15 a tooltip goes away when its trigger is removed from the page', async ({ page }) => {
  await openApp(page);
  await twoChildTrigger(page);
  const first = await centreOf(page.locator('#probe-a'));
  await page.mouse.move(first.x, first.y);
  await expect(tip(page)).toBeVisible();
  await page.evaluate(() => document.getElementById('probe-trigger').remove());
  await expect(tip(page)).toHaveCount(0, { timeout: 300 });
});

test('T-NC-16 Alt+ArrowUp with the list open selects the active option and closes it, once', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const theme = page.locator('#set-theme');
  await page.evaluate(() => {
    window.__changes = 0;
    document.getElementById('set-theme').addEventListener('change', () => { window.__changes += 1; });
  });
  await theme.focus();
  await page.keyboard.press('ArrowDown');
  await expect(theme).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.choice-option.is-active')).toHaveText('Light');
  await page.keyboard.press('Alt+ArrowUp');
  await expect(theme).toHaveAttribute('aria-expanded', 'false');
  await expect(theme).toHaveText('Light');
  expect(await page.evaluate(() => window.__changes)).toBe(1);
});

test('T-NC-17 a press outside an open list with an option highlighted closes it, keeps the old value and sends no change', async ({ page }) => {
  await openApp(page);
  await settingsButton(page).click();
  const theme = page.locator('#set-theme');
  await page.evaluate(() => {
    window.__changes = 0;
    document.getElementById('set-theme').addEventListener('change', () => { window.__changes += 1; });
  });
  await theme.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.choice-option.is-active')).toHaveText('Dark');
  await page.locator('dialog[open] h2').first().click();
  await expect(theme).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.choice-list')).toHaveCount(0);
  await expect(theme).toHaveText('System');
  expect(await page.evaluate(() => window.__changes)).toBe(0);
});
