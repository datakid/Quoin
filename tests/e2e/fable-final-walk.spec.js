import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { ext, fx, openApp } from './helpers.js';
import { setUpSetState } from './states.js';
import { give, openSet, previewButton, getButton, matrix, zipOf } from './fable-batch.js';

const SIZES = [
  { name: '1280x800', width: 1280, height: 800 },
  { name: '768x1024', width: 768, height: 1024 },
  { name: '375x667', width: 375, height: 667 }
];
const THEMES = ['light', 'dark'];
const BOOKS = [
  ['mixed.xlsm', fx('mixed.xlsm')],
  ['pq_simple.xlsx', ext('pq_simple.xlsx')],
  ['pq_vba_complex.xlsm', ext('pq_vba_complex.xlsm')],
  ['plain_table.xlsx', ext('plain_table.xlsx')],
  ['ms_template_query.xlsx', ext('ms_template_query.xlsx')],
  ['xw_macro01.xlsm', ext('xw_macro01.xlsm')],
  ['xw_macro02.xlsm', ext('xw_macro02.xlsm')],
  ['xw_button07.xlsm', ext('xw_button07.xlsm')]
];
const RECIPE = { recipe: 'replace', v: 1, replace: { in: ['m', 'vba'], find: 'DateTime', with: 'MyDateTime', kind: 'text', matchCase: true } };

const keepDir = process.env.QUOIN_WALK_DIR;

const shoot = async (page, size, theme, step) => {
  if (!keepDir) return;
  mkdirSync(keepDir, { recursive: true });
  await page.screenshot({ path: join(keepDir, `${size}-${theme}-${step}.png`), animations: 'disabled', caret: 'hide' });
};

const filterBox = (page) => page.getByRole('searchbox', { name: 'Filter files' });
const filterClear = (page) => page.locator('.set-files').getByRole('button', { name: 'Clear filter', exact: true });
const matrixBar = (page) => page.locator('.matrix-filter');

for (const size of SIZES) {
  for (const theme of THEMES) {
    test.describe(`final walk at ${size.name} in the ${theme} theme`, () => {
      test.use({ viewport: { width: size.width, height: size.height }, colorScheme: theme, reducedMotion: 'reduce' });

      test('a folder and a recipe go from an empty page through Preview and Get to a zip', async ({ page }) => {
        const problems = await openApp(page);
        await expect(page.locator('.empty')).toBeVisible();
        await shoot(page, size.name, theme, '1-home');

        await openSet(page, BOOKS);
        await expect(page.locator('.set-file')).toHaveCount(BOOKS.length);
        await shoot(page, size.name, theme, '2-indexed');

        await give(page, RECIPE);
        await previewButton(page).click();
        await expect(matrix(page)).toBeVisible();
        const hidden = matrixBar(page).getByRole('status');
        await expect(hidden).toHaveText(/^\d+ unchanged rows? (is|are) hidden$/);
        await expect(matrixBar(page).getByRole('button', { name: 'Show unchanged rows' })).toBeVisible();
        await shoot(page, size.name, theme, '3-preview');

        const hiddenRows = await page.evaluate(() => window.__quoin.shell.matrix.grid.rowCount);
        await matrixBar(page).getByRole('button', { name: 'Show unchanged rows' }).click();
        await expect(matrixBar(page).getByRole('button', { name: 'Hide unchanged rows' })).toBeVisible();
        const shownRows = await page.evaluate(() => window.__quoin.shell.matrix.grid.rowCount);
        expect(shownRows).toBeGreaterThan(hiddenRows);
        await shoot(page, size.name, theme, '4-unchanged-shown');

        await filterBox(page).fill('xw_');
        await expect(page.locator('.set-file')).toHaveCount(3);
        await expect(filterClear(page)).toBeVisible();
        await shoot(page, size.name, theme, '5-filter');
        await filterClear(page).click();
        await expect(filterBox(page)).toHaveValue('');
        await expect(page.locator('.set-file')).toHaveCount(BOOKS.length);

        const head = matrix(page).locator('.grid-hcell').nth(1);
        await head.scrollIntoViewIfNeeded();
        await page.mouse.move(1, 1);
        await head.hover();
        await expect(page.locator('.tooltip.tip')).toBeVisible();
        await shoot(page, size.name, theme, '6-tooltip');
        await page.mouse.move(1, 1);
        await expect(page.locator('.tooltip.tip')).toHaveCount(0);

        const download = page.waitForEvent('download');
        await getButton(page).click();
        const entries = await zipOf(await download);
        expect([...entries.keys()].length).toBeGreaterThan(0);
        await expect(page.locator('.recipe-panel')).toBeVisible();
        await shoot(page, size.name, theme, '7-after-get');

        await page.reload();
        await openApp(page);
        await setUpSetState(page, 'running');
        await expect(page.locator('.set-bar')).toBeVisible();
        await shoot(page, size.name, theme, '8-run-bar');

        expect(problems).toEqual([]);
      });
    });
  }
}

for (const size of SIZES.filter((s) => s.width < 900)) {
  test.describe(`narrow layout at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' });

    test('a control that keyboard focus scrolls into view keeps its whole focus ring inside the scroller', async ({ page }) => {
      await openSet(page, BOOKS);
      const shell = page.locator('.set-shell');
      await shell.evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await page.evaluate(() => {
        const input = document.querySelector('.set-filter');
        input.scrollIntoView({ block: 'nearest' });
        input.focus({ preventScroll: true });
      });
      const gap = await page.evaluate(() => {
        const input = document.querySelector('.set-filter');
        const scroller = document.querySelector('.set-shell');
        const style = getComputedStyle(input);
        const ring = parseFloat(style.outlineWidth) + Math.max(0, parseFloat(style.outlineOffset));
        return input.getBoundingClientRect().top - ring - scroller.getBoundingClientRect().top;
      });
      expect(gap).toBeGreaterThanOrEqual(0);
    });

    test('the run bar with its progress and Cancel stays on screen while a run is going', async ({ page }) => {
      await openApp(page);
      await setUpSetState(page, 'running');
      const bar = page.locator('.set-runbar');
      await expect(bar).toBeVisible();
      await page.locator('.set-shell').evaluate((el) => {
        el.scrollTop = 0;
      });
      const box = await bar.boundingBox();
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    });

    if (size.width < 400) test('nothing of the next card shows between the run bar and the bottom of the scroller', async ({ page }) => {
      await openApp(page);
      await setUpSetState(page, 'running');
      await page.locator('.set-shell').evaluate((el) => {
        el.scrollTop = 0;
      });
      const covered = await page.evaluate(() => {
        const shell = document.querySelector('.set-shell').getBoundingClientRect();
        const bar = document.querySelector('.set-runbar').getBoundingClientRect();
        const x = bar.left + bar.width / 2;
        const found = [];
        for (let y = Math.ceil(bar.top) + 1; y < shell.bottom - 1; y += 2) {
          const el = document.elementFromPoint(x, y);
          found.push(!!(el && el.closest('.set-runbar')));
        }
        return found;
      });
      expect(covered.length).toBeGreaterThan(10);
      expect(covered.every(Boolean)).toBe(true);
    });
  });
}

for (const theme of THEMES) {
  test.describe(`controls in the ${theme} theme`, () => {
    test.use({ viewport: { width: 1280, height: 800 }, colorScheme: theme, reducedMotion: 'reduce' });

    test('a disabled primary button is not painted with the accent fill', async ({ page }) => {
      await openApp(page);
      await setUpSetState(page, 'ready');
      const [fill, accent] = await page.evaluate(() => {
        const button = [...document.querySelectorAll('.btn-primary')].find((b) => b.disabled);
        const probe = document.createElement('div');
        probe.style.background = 'var(--celadon)';
        document.body.append(probe);
        const swatch = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return [button ? getComputedStyle(button).backgroundColor : null, swatch];
      });
      expect(fill).not.toBeNull();
      expect(fill).not.toBe(accent);
    });

    test('the run bar track has one 1 px edge with at least 3:1 contrast against the page', async ({ page }) => {
      await openApp(page);
      await setUpSetState(page, 'running');
      const found = await page.evaluate(() => {
        const channels = (css) => css.match(/rgba?\(([^)]+)\)/)[1].split(',').slice(0, 3).map((v) => parseFloat(v));
        const luminance = (rgb) => {
          const [r, g, b] = rgb.map((v) => {
            const c = v / 255;
            return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          });
          return 0.2126 * r + 0.7152 * g + 0.0722 * b;
        };
        const track = getComputedStyle(document.querySelector('.set-bar'));
        const edge = channels(track.borderTopColor);
        const ground = channels(getComputedStyle(document.body).backgroundColor);
        const [hi, lo] = [luminance(edge), luminance(ground)].sort((a, b) => b - a);
        return { ratio: (hi + 0.05) / (lo + 0.05), width: track.borderTopWidth, shadow: track.boxShadow };
      });
      expect(found.width).toBe('1px');
      expect(found.shadow).toBe('none');
      expect(found.ratio).toBeGreaterThanOrEqual(3);
    });
  });
}

test.describe('tooltip in the dark theme', () => {
  test.use({ viewport: { width: 1280, height: 800 }, colorScheme: 'dark', reducedMotion: 'reduce' });

  test('the tooltip has an edge with at least 3:1 contrast against the page', async ({ page }) => {
    await openApp(page);
    await openSet(page, BOOKS);
    await give(page, RECIPE);
    await previewButton(page).click();
    await expect(matrix(page)).toBeVisible();
    const head = matrix(page).locator('.grid-hcell').nth(1);
    await head.scrollIntoViewIfNeeded();
    await page.mouse.move(1, 1);
    await head.hover();
    await expect(page.locator('.tooltip.tip')).toBeVisible();
    const found = await page.evaluate(() => {
      const channels = (css) => css.match(/rgba?\(([^)]+)\)/)[1].split(',').slice(0, 3).map((v) => parseFloat(v));
      const luminance = (rgb) => {
        const [r, g, b] = rgb.map((v) => {
          const c = v / 255;
          return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const tip = getComputedStyle(document.querySelector('.tooltip.tip'));
      const ground = channels(getComputedStyle(document.body).backgroundColor);
      const [hi, lo] = [luminance(channels(tip.borderTopColor)), luminance(ground)].sort((a, b) => b - a);
      return { width: parseFloat(tip.borderTopWidth), style: tip.borderTopStyle, ratio: (hi + 0.05) / (lo + 0.05) };
    });
    expect(found.width).toBeGreaterThanOrEqual(1);
    expect(found.style).toBe('solid');
    expect(found.ratio).toBeGreaterThanOrEqual(3);
  });
});

test.describe('result grid', () => {
  test.use({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });

  test('the column widths stay the same when the unchanged rows are shown and hidden', async ({ page }) => {
    await openApp(page);
    await openSet(page, BOOKS);
    await give(page, RECIPE);
    await previewButton(page).click();
    await expect(matrix(page)).toBeVisible();
    const widths = () => matrix(page).locator('.grid-hcell').evaluateAll((cells) => cells.map((c) => Math.round(c.getBoundingClientRect().width)));
    const hidden = await widths();
    await matrixBar(page).getByRole('button', { name: 'Show unchanged rows' }).click();
    await expect(matrixBar(page).getByRole('button', { name: 'Hide unchanged rows' })).toBeVisible();
    const shown = await widths();
    expect(shown).toEqual(hidden);
  });
});

for (const size of SIZES.filter((s) => s.width < 900)) {
  test.describe(`result grid at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' });

    test('the verdict column is on screen without scrolling the grid sideways', async ({ page }) => {
      await openApp(page);
      await openSet(page, BOOKS);
      await give(page, RECIPE);
      await previewButton(page).click();
      await expect(matrix(page)).toBeVisible();
      const gap = await page.evaluate(() => {
        const grid = document.querySelector('.set-result [role=grid]');
        const head = [...grid.querySelectorAll('.grid-hcell')].find((c) => c.textContent.startsWith('Would change'));
        return head ? grid.getBoundingClientRect().right - head.getBoundingClientRect().right : null;
      });
      expect(gap).not.toBeNull();
      expect(gap).toBeGreaterThanOrEqual(0);
    });
  });
}
