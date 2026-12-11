import { test, expect } from '@playwright/test';
import { ext, openApp, loadFile, item, editor } from './helpers.js';
import { STATES, settle } from './states.js';

const styled = (page) => page.evaluate(() => [...document.querySelectorAll('button.choice')]
  .filter((s) => s.getClientRects().length)
  .map((s) => {
    const cs = getComputedStyle(s);
    const mark = s.querySelector('.choice-mark');
    const text = s.querySelector('.choice-text');
    return {
      id: s.id || s.getAttribute('aria-label') || s.className,
      appearance: cs.appearance,
      arrow: !!mark && mark.getClientRects().length > 0 && getComputedStyle(mark).borderRightStyle !== 'none',
      padEnd: s.getBoundingClientRect().right - text.getBoundingClientRect().right,
      padStart: parseFloat(cs.paddingLeft)
    };
  }));

function expectStyled(rows, where) {
  for (const r of rows) {
    expect(r.appearance, `${where}: ${r.id} appearance`).toBe('none');
    expect(r.arrow, `${where}: ${r.id} arrow`).toBe(true);
    expect(r.padEnd, `${where}: ${r.id} room for the arrow`).toBeGreaterThanOrEqual(r.padStart + 14);
  }
}

test('T-I-05b: every select that is on screen in the visual states has our arrow and room for it', async ({ browser }) => {
  let seen = 0;
  for (const st of STATES) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce', acceptDownloads: true });
    const page = await ctx.newPage();
    await openApp(page);
    await st.run(page);
    await settle(page);
    const rows = await styled(page);
    expectStyled(rows, st.id);
    seen += rows.length;
    await ctx.close();
  }
  expect(seen).toBeGreaterThanOrEqual(10);
});

test('T-I-05b: the selects of the column filter dialog and of the print preview have our arrow too', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await openApp(page);
  await loadFile(page, ext('pq_simple.xlsx'));
  await item(page, 'StudentResults').click();
  await editor(page).fill('let\n    Source = #table({"Name", "Age"}, {{"Ann", 30}, {"Bob", 25}})\nin\n    Source');
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(1);
  await page.locator('.dock-panel[data-panel=result] .grid-hcell', { hasText: 'Name' }).first().click();
  await page.getByRole('menuitem', { name: 'Filter\u2026' }).click();
  const dlg = page.getByRole('dialog', { name: 'Filter Name' });
  await expect(dlg).toBeVisible();
  const inDialog = await styled(page);
  expect(inDialog.length).toBeGreaterThan(0);
  expectStyled(inDialog, 'filter dialog');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Print' }).click();
  await page.waitForSelector('.print-page');
  const inPrint = await styled(page);
  expect(inPrint.length).toBeGreaterThanOrEqual(3);
  expectStyled(inPrint, 'print preview');
});
