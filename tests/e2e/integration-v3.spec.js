import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { openWorkbook } from '../../src/core/workbook.js';
import { readZip } from '../../src/core/zip-read.js';
import { Package } from '../../src/core/opc.js';
import { indexWorkbook } from '../../src/batch/index/file-index.js';
import { REPORT_COLUMNS } from '../../src/batch/execute/collect.js';
import { ext, fx, openApp, loadFile, dropTree, waitForSet, item, editor, runButton, openDownload, status, saveDownload, skipOnEngines } from './helpers.js';
import { NEW_M, inject, give, openSet, previewButton, getButton, matrix, zipOf, csvOf, b64 } from './fable-batch.js';
import { root } from '../unit/helpers.js';

const require = createRequire(import.meta.url);
const axeSource = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

const FILE = 'pq_vba_complex.xlsm';
const OTHER = 'pq_simple.xlsx';
const MIXED = 'mixed.xlsm';
const books = [[MIXED, fx(MIXED)], [OTHER, ext(OTHER)], [FILE, ext(FILE)]];
const ORIGIN = 'http://localhost:5173';

const row = (page, name) => page.locator('.set-file', { hasText: name });
const rowButton = (page, name) => row(page, name).getByRole('button');
const allFiles = (page) => page.getByRole('button', { name: 'All files' });
const dot = (page, name) => page.locator(`[role=treeitem][data-name="${name}"] .dot-loaded, [role=treeitem][data-name="${name}"] .dot-conn`);
const dockTab = (page, name) => page.locator('.dock-tabs').getByRole('tab', { name: new RegExp(`^${name}`) });
const stepRows = (page) => page.locator('.step-row');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

const watch = (page) => {
  const seen = [];
  page.on('request', (r) => seen.push(r.url()));
  return () => {
    const manifest = JSON.parse(readFileSync(join(root, 'asset-manifest.json'), 'utf8'));
    const allowed = new Set(manifest.files.map((f) => new URL(f, `${ORIGIN}/`).pathname));
    allowed.add('/sw.js');
    allowed.add('/asset-manifest.json');
    return seen.filter((u) => {
      if (u.startsWith('blob:') || u.startsWith('data:')) return false;
      const url = new URL(u);
      return url.origin !== ORIGIN || !allowed.has(url.pathname);
    });
  };
};

async function enterSetFile(page, name = FILE, files = books) {
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openSet(page, files);
  await rowButton(page, name).click();
  await expect(page.locator('.workspace')).toHaveCount(1);
  await expect(page.locator('.topbar .file-name')).toHaveText(name);
  return problems;
}

const editRaw = async (page) => {
  await item(page, 'RawInput').click();
  const q = await editor(page).inputValue();
  await editor(page).fill(`${q}\n// note`);
  return q;
};

const REFRESH_FLAG = ' refreshOnLoad="1"';

const entriesOf = async (bytes, withoutFlag = false) => {
  const pkg = new Package(readZip(new Uint8Array(bytes)));
  const out = new Map();
  for (const name of pkg.names()) {
    let data = await pkg.bytes(name);
    if (withoutFlag && name === 'xl/connections.xml') data = Buffer.from(Buffer.from(data).toString('utf8').replaceAll(REFRESH_FLAG, ''), 'utf8');
    out.set(name, sha(data));
  }
  return out;
};

const differingParts = async (before, after) => {
  const a = await entriesOf(before);
  const b = await entriesOf(after, true);
  const names = new Set([...a.keys(), ...b.keys()]);
  return [...names].filter((n) => a.get(n) !== b.get(n)).sort();
};

const partText = async (bytes, name) => Buffer.from(await new Package(readZip(new Uint8Array(bytes))).bytes(name)).toString('utf8');

const saveEdited = async (page, testInfo, file) => {
  await openDownload(page);
  const target = join(testInfo.outputPath('dl'), file);
  await saveDownload(page, page.locator('.popover .btn-primary'), target);
  return readFileSync(target);
};

const queryText = async (bytes, file, name) => {
  const wb = await openWorkbook(new Uint8Array(bytes), file);
  return wb.queries.find((q) => q.name === name).original;
};

const reopen = (entries, path) => indexWorkbook(entries.get(path), { id: 'x', name: path.split('/').pop(), relPath: path, size: entries.get(path).length });

async function audit(page, label, bad) {
  await page.evaluate(axeSource);
  const result = await page.evaluate(() => window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'] }, rules: { region: { enabled: false } } }));
  for (const v of result.violations) bad.push(`${label}: ${v.id} (${v.impact}) ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
}

test('integration 1: rename a step, download on the fallback path, and every part except the DataMashup is byte-identical', async ({ page }, testInfo) => {
  await page.addInitScript(() => {
    delete window.showSaveFilePicker;
  });
  await page.setViewportSize({ width: 1400, height: 900 });
  const problems = await openApp(page);
  const external = watch(page);
  await loadFile(page, ext(OTHER));
  const first = page.locator('[role=treeitem][data-type=query]').first();
  const name = await first.getAttribute('data-name');
  await first.click();
  await expect(stepRows(page)).toHaveCount(3);
  await stepRows(page).nth(1).focus();
  await page.keyboard.press('F2');
  await page.locator('.step-rename').fill('Typed');
  await page.keyboard.press('Enter');
  await expect(stepRows(page).nth(1)).toContainText('Typed');
  const out = await saveEdited(page, testInfo, 'renamed.xlsx');
  const input = readFileSync(ext(OTHER));
  const changed = await differingParts(input, out);
  expect(changed).toHaveLength(1);
  expect(changed[0]).toMatch(/^customXml\/item\d+\.xml$/);
  expect(await partText(out, 'xl/connections.xml')).toContain(REFRESH_FLAG);
  expect(await queryText(out, 'renamed.xlsx', name)).toContain('Typed = Table.TransformColumnTypes(Source');
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

test('integration 2: a set file opens in the full workspace and All files returns to the set with its state kept', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const external = watch(page);
  const problems = await openSet(page, books);
  await expect(page.locator('.set-file')).toHaveCount(3);
  await expect(page.locator('.set-file .set-badge')).toHaveText(['Ready', 'Ready', 'Ready']);
  await page.getByRole('searchbox', { name: 'Filter files' }).fill('pq');
  await expect(page.locator('.set-file')).toHaveCount(2);
  await rowButton(page, FILE).click();
  await expect(page.locator('.workspace')).toHaveCount(1);
  await expect(page.locator('.nav-list [role=treeitem][data-type=query]').first()).toBeVisible();
  await item(page, 'RawInput').click();
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(stepRows(page).first()).toBeVisible();
  await dockTab(page, 'Problems').click();
  await expect(page.locator('.dock-panel[data-panel=problems]')).toBeVisible();
  await expect(page.locator('.status-problems')).toBeVisible();
  await dockTab(page, 'Graph').click();
  await expect(page.locator('.dock-panel[data-panel=graph] .graph-node').first()).toBeVisible();
  await dockTab(page, 'Queue').click();
  await expect(page.locator('.dock-panel[data-panel=queue]')).toBeVisible();
  await dockTab(page, 'Result').click();
  await editor(page).focus();
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.grid-cell:not(.grid-index)').first()).toHaveText('HELLO WORLD!');
  await allFiles(page).click();
  await expect(page.locator('.workspace')).toHaveCount(0);
  await expect(page.locator('.set-shell')).toHaveAttribute('data-mode', 'set');
  await expect(page.getByRole('searchbox', { name: 'Filter files' })).toHaveValue('pq');
  await expect(page.locator('.set-file')).toHaveCount(2);
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

test('integration 3: an edit inside a set file turns the query and its downstream stale and Run stale runs exactly those', async ({ page }) => {
  const external = watch(page);
  const problems = await enterSetFile(page);
  await expect(page.locator('.nav-list [role=treeitem][data-type=query]').first()).toBeVisible();
  await page.keyboard.press('Control+Alt+Enter');
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'ok');
  await item(page, 'RawInput').click();
  await editor(page).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.type('\n// touched');
  await expect(dot(page, 'RawInput')).toHaveAttribute('data-status', 'stale');
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'stale');
  await page.keyboard.press('Control+Shift+Enter');
  await expect(status(page)).toContainText('2 ran');
  await expect(dot(page, 'RawInput')).toHaveAttribute('data-status', 'ok');
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'ok');
  await page.keyboard.press('Control+Shift+Enter');
  await expect(status(page)).toContainText('No queries to run');
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

const MACRO = [
  'Option Explicit',
  'Public Sub RefreshSales()',
  '  With ThisWorkbook',
  '    .Connections("Query - FinalTable").Refresh',
  '    .Connections("Query - RawInput").Refresh',
  '    .Connections("Query - Ghost").Refresh',
  '    .Connections("Query - " & name).Refresh',
  '  End With',
  'End Sub',
  'Public Sub Other()',
  '  x = 1',
  'End Sub'
].join('\r\n');

const refreshes = (page, name) => page.locator('.outline-proc')
  .filter({ has: page.locator('.step-name', { hasText: new RegExp(`\\b${name}\\b`) }) })
  .locator('.outline-links:not(.outline-calls)');

test('integration 4: macro links inside a set file list the queries a procedure refreshes and Run these queries runs the resolvable ones', async ({ page }) => {
  const external = watch(page);
  const problems = await enterSetFile(page);
  await item(page, 'Sheet1').click();
  await editor(page).fill(MACRO);
  const links = refreshes(page, 'RefreshSales');
  await expect(links).toBeVisible();
  await expect(links.locator('.outline-link').nth(0)).toHaveText('FinalTable');
  await expect(links.locator('.outline-link').nth(1)).toHaveText('RawInput');
  await expect(links).toContainText('Not in this workbook: Ghost');
  await expect(links).toContainText('1 call cannot be resolved');
  await expect(refreshes(page, 'Other')).toHaveCount(0);
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'never');
  await links.getByRole('button', { name: 'Run these queries' }).click();
  await expect(dot(page, 'RawInput')).toHaveAttribute('data-status', 'ok');
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'ok');
  await expect(status(page)).toContainText('Queries refreshed by RefreshSales');
  await expect(dot(page, 'fGetNamedRange')).not.toHaveAttribute('data-status', 'ok');
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

test('integration 5: after an edit in one file is discarded on the way back, a recipe previews and gets the whole set with a 17-column report', async ({ page }) => {
  const external = watch(page);
  const problems = await enterSetFile(page);
  await editRaw(page);
  await expect(row(page, FILE).locator('.set-badge')).toHaveText('Edited');
  await allFiles(page).click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Discard and go back' }).click();
  await expect(row(page, FILE).locator('.set-badge')).toHaveText('Ready');
  await give(page, inject({ target: 'query', op: 'add', name: 'Added', text: NEW_M }));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent('download'), getButton(page).click()]);
  const entries = await zipOf(download);
  expect([...entries.keys()].sort()).toEqual([`books/${MIXED}`, `books/${OTHER}`, `books/${FILE}`, 'report.csv']);
  const rows = csvOf(entries.get('report.csv'));
  expect(REPORT_COLUMNS).toHaveLength(17);
  expect(rows[0]).toEqual(REPORT_COLUMNS);
  for (const path of [`books/${MIXED}`, `books/${OTHER}`, `books/${FILE}`]) {
    const after = await reopen(entries, path);
    expect(after.status, path).toBe('ready');
    expect(after.queries.map((q) => q.name), path).toContain('Added');
  }
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

test('integration 6: with unsaved edits in a set file, a dropped folder is refused and a dropped workbook warns first and keeps the edits until the person agrees', async ({ page }) => {
  await enterSetFile(page);
  await editRaw(page);
  await dropTree(page, [{ name: 'more', children: [{ name: 'again.xlsx', data: b64(ext(OTHER)) }] }]);
  await expect(status(page)).toContainText('That is a folder.');
  await expect(page.locator('.workspace')).toHaveCount(1);
  await dropTree(page, [{ name: 'again.xlsx', data: b64(ext(OTHER)) }]);
  const dlg = page.locator('dialog[open]');
  await expect(dlg).toContainText('Opening another file discards 1 unsaved change.');
  await page.keyboard.press('Escape');
  await expect(page.locator('.workspace')).toHaveCount(1);
  await expect(editor(page)).toHaveValue(/\/\/ note$/);
  await dropTree(page, [{ name: 'again.xlsx', data: b64(ext(OTHER)) }]);
  await page.locator('dialog[open]').getByRole('button', { name: 'Discard and open' }).click();
  await expect(page.locator('.topbar .file-name')).toHaveText('again.xlsx');
});

test('integration 7: every file the app loads is in the asset manifest and after the first load the app starts offline', async ({ page, context, browserName }) => {
  skipOnEngines(test, browserName, ['webkit'], 'Playwright WebKit fails page.reload after setOffline(true) with an internal error, so offline start is not exercised in WebKit');
  const external = watch(page);
  await openApp(page);
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return reg.active.state;
  });
  await page.waitForFunction(async () => (await caches.keys()).length > 0);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await page.reload();
  await page.waitForSelector('.dropzone');
  await dropTree(page, [{ name: 'books', children: books.map(([name, path]) => ({ name, data: b64(path) })) }]);
  await waitForSet(page);
  await rowButton(page, FILE).click();
  await item(page, 'RawInput').click();
  await runButton(page).click();
  await expect(page.locator('.grid-cell:not(.grid-index)').first()).toHaveText('HELLO WORLD!');
  await context.setOffline(false);
  expect(external()).toEqual([]);
});

const AUDITED = ['light', 'dark'];
const SIZES = [{ width: 375, height: 800 }, { width: 768, height: 900 }, { width: 1280, height: 800 }];

for (const theme of AUDITED) {
  for (const size of SIZES) {
    test(`integration 8: no axe violations on the set screen and every workspace panel at ${size.width}px in the ${theme} theme`, async ({ page }) => {
      const bad = [];
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize(size);
      await openApp(page);
      await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
      await dropTree(page, [{ name: 'books', children: books.map(([name, path]) => ({ name, data: b64(path) })) }]);
      await waitForSet(page);
      await audit(page, `${theme} ${size.width} set screen`, bad);
      await rowButton(page, FILE).click();
      await page.waitForSelector('.workspace');
      const toggle = page.locator('.rail-toggle:visible, .rail-toggle-wide:visible').first();
      if ((await toggle.count()) > 0 && (await toggle.getAttribute('aria-expanded')) === 'false') await toggle.click();
      await item(page, 'RawInput').click();
      await runButton(page).click();
      await expect(page.locator('.grid-cell:not(.grid-index)').first()).toBeVisible();
      await audit(page, `${theme} ${size.width} result table`, bad);
      const evaluate = page.getByRole('button', { name: 'Evaluate steps' });
      if (await evaluate.isVisible()) {
        await evaluate.click();
        await expect(stepRows(page).first()).toBeVisible();
        await audit(page, `${theme} ${size.width} steps panel`, bad);
      }
      for (const tab of ['Problems', 'Graph', 'Find', 'Queue']) {
        if (!(await dockTab(page, tab).isVisible())) continue;
        await dockTab(page, tab).click();
        await audit(page, `${theme} ${size.width} ${tab}`, bad);
      }
      expect(bad).toEqual([]);
    });
  }
}

test('integration 9: run-mode shortcuts, result table shortcuts and editor shortcuts do not intercept each other', async ({ page }) => {
  await enterSetFile(page);
  await item(page, 'RawInput').click();
  const query = 'let\n    Source = #table({"N","T"}, {{1,"a"},{2,"b"},{3,"c"}})\nin\n    Source';
  await editor(page).fill(query);
  await editor(page).focus();
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.grid-cell[role=gridcell]')).toHaveCount(6);
  await page.locator('.grid').first().focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.grid').first()).toHaveAttribute('aria-activedescendant', 'gc-1-1');
  await page.keyboard.press('Control+a');
  const copied = await page.evaluate(() => {
    const dt = new DataTransfer();
    const copy = new ClipboardEvent('copy', { clipboardData: dt, cancelable: true, bubbles: true });
    document.querySelector('.grid').dispatchEvent(copy);
    return (copy.clipboardData || dt).getData('text/plain');
  });
  expect(copied).toBe('1\ta\n2\tb\n3\tc');
  await expect(editor(page)).toHaveValue(query);
  await expect(status(page)).not.toContainText('Nothing to run');
  await editor(page).focus();
  await page.keyboard.press('Control+a');
  const selected = await editor(page).evaluate((el) => el.selectionEnd - el.selectionStart);
  expect(selected).toBe(query.length);
  await page.keyboard.press('End');
  await page.keyboard.type('\n// again');
  await page.keyboard.press('Control+Enter');
  await expect(page.locator('.grid-cell[role=gridcell]')).toHaveCount(6);
});

test('integration 10: the acceptance beats of the workbench hold when the workbook is opened from a set row', async ({ page }) => {
  const external = watch(page);
  const problems = await enterSetFile(page);
  await expect(page.locator('.nav-list [role=treeitem][data-type=query]').first()).toBeVisible();
  await expect(dot(page, 'FinalTable')).toHaveAttribute('data-status', 'never');
  await page.keyboard.press('Control+Alt+Enter');
  await expect(status(page)).toContainText('2 ran');
  await expect(dot(page, 'fGetNamedRange')).toHaveAttribute('data-status', 'skipped');
  await item(page, 'FinalTable').click();
  await expect(page.locator('.grid-hcell').first()).toBeVisible();
  expect(await page.locator('.grid-hcell .hname').allTextContents()).toContain('Now');
  await item(page, 'RawInput').click();
  await editor(page).fill('let\n  a = Missing + 1\nin a');
  await expect(page.locator('.status-problems')).toContainText(/Problems [1-9]/);
  await page.locator('.status-problems').click();
  const rowProblem = page.locator('.problems-panel .problem-row', { hasText: 'Missing' });
  await expect(rowProblem).toContainText('RawInput');
  await expect(rowProblem).toContainText('is not a query, a step or a library function');
  await openDownload(page);
  await expect(page.getByRole('button', { name: 'Review changes' })).toBeVisible();
  await page.keyboard.press('Escape');
  expect(external()).toEqual([]);
  expect(problems).toEqual([]);
});

const OPS = [
  ['rename', async (page) => {
    await stepRows(page).nth(1).focus();
    await page.keyboard.press('F2');
    await page.locator('.step-rename').fill('Typed');
    await page.keyboard.press('Enter');
  }, (t) => {
    expect(t).toContain('Typed = Table.TransformColumnTypes(Source');
    expect(t).toContain('Table.AddColumn(Typed,');
  }],
  ['bypass', async (page) => {
    await stepRows(page).nth(1).focus();
    await page.keyboard.press('b');
    await expect(stepRows(page).nth(1)).toHaveClass(/is-bypassed/);
  }, (t) => {
    expect(t).toContain('Table.AddColumn(Source,');
  }],
  ['duplicate', async (page) => {
    await stepRows(page).nth(2).focus();
    await page.keyboard.press('Control+d');
    await expect(stepRows(page)).toHaveCount(4);
  }, (t) => {
    expect(t).toContain('#"Added Custom (2)" = Table.AddColumn(#"Added Custom"');
  }],
  ['delete', async (page) => {
    await stepRows(page).nth(2).focus();
    await page.keyboard.press('Delete');
    await expect(stepRows(page)).toHaveCount(2);
  }, (t) => {
    expect(t).not.toContain('Table.AddColumn');
  }],
  ['move', async (page) => {
    await stepRows(page).nth(2).focus();
    await page.keyboard.press('Alt+Shift+ArrowUp');
    const apply = page.locator('.step-preview').getByRole('button', { name: 'Apply' });
    await expect(apply).toBeVisible();
    await apply.click();
  }, (t) => {
    expect(t.indexOf('#"Added Custom" =')).toBeLessThan(t.indexOf('#"Changed Type" ='));
  }]
];

for (const [op, act, check] of OPS) {
  test(`integration 11: ${op} a step in a set file, save, and the file reads back with only the DataMashup changed`, async ({ page }, testInfo) => {
    const problems = await enterSetFile(page, OTHER);
    const first = page.locator('.nav-list [role=treeitem][data-type=query]').first();
    const name = await first.getAttribute('data-name');
    await first.click();
    await expect(stepRows(page)).toHaveCount(3);
    await act(page);
    const out = await saveEdited(page, testInfo, `${op}.xlsx`);
    const changed = await differingParts(readFileSync(ext(OTHER)), out);
    expect(changed).toHaveLength(1);
    expect(changed[0]).toMatch(/^customXml\/item\d+\.xml$/);
    check(await queryText(out, `${op}.xlsx`, name));
    const second = await indexWorkbook(new Uint8Array(out), { id: 'x', name: `${op}.xlsx`, relPath: `${op}.xlsx`, size: out.length });
    expect(second.status).toBe('ready');
    expect(problems).toEqual([]);
  });
}

test('integration 12: tabs, the dock, find, completion and Sources work inside a set file and a recipe still previews afterwards', async ({ page }) => {
  const sources = [['csv-query.xlsx', fx('csv-query.xlsx')], ...books];
  const external = watch(page);
  const problems = await enterSetFile(page, FILE, sources);
  const tabs = page.locator('.tabstrip').getByRole('tab');
  await page.locator('.nav-list [role=treeitem][data-name="RawInput"]').dblclick();
  await expect(page.locator('.tab[data-key="query:RawInput"]')).toHaveAttribute('data-preview', 'false');
  await page.locator('.nav-list [role=treeitem][data-name="FinalTable"]').click();
  await expect(tabs).toHaveCount(2);
  const names = await page.locator('.dock-tabs').getByRole('tab').evaluateAll((els) => els.map((e) => e.dataset.tab));
  expect(names).toEqual(['result', 'pinned', 'compare', 'find', 'problems', 'references', 'queue', 'graph', 'changes']);
  for (const tab of names) {
    await page.locator(`.dock-tabs [data-tab="${tab}"]`).click();
    await expect(page.locator(`.dock-panel[data-panel=${tab}]`)).toBeVisible();
  }
  await item(page, 'RawInput').click();
  await page.keyboard.press('Control+Shift+f');
  await expect(page.locator('#dock-panel-find')).toBeVisible();
  await page.locator('.find-input').first().fill('RawInput');
  await expect(page.locator('#dock-panel-find .find-status')).toContainText('matches');
  await editor(page).fill('let a = Table.Fir');
  await editor(page).focus();
  await page.keyboard.press('Control+End');
  await page.keyboard.press('Control+Space');
  await expect(page.locator('.autocomplete')).toBeVisible();
  await expect(page.locator('.autocomplete [role=option]').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await allFiles(page).click();
  await page.locator('dialog[open]').getByRole('button', { name: /^Discard/ }).click();
  await waitForSet(page);
  await rowButton(page, 'csv-query.xlsx').click();
  await expect(page.locator('.workspace')).toHaveCount(1);
  await item(page, 'Sales').click();
  await editor(page).fill('Table.Combine({Csv.Document(File.Contents("a.csv")), Csv.Document(File.Contents("b.csv")), Csv.Document(File.Contents("c.csv"))})');
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.getByRole('menuitem', { name: 'Sources\u2026' }).click();
  const dlg = page.getByRole('dialog', { name: 'Sources' });
  await expect(dlg.locator('.source-row')).toHaveCount(3);
  await dlg.getByRole('button', { name: 'Close' }).click();
  await allFiles(page).click();
  await page.locator('dialog[open]').getByRole('button', { name: /^Discard/ }).click();
  await waitForSet(page);
  await give(page, inject({ target: 'query', op: 'add', name: 'Added', text: NEW_M }));
  await previewButton(page).click();
  await expect(matrix(page)).toBeVisible();
  expect(external()).toEqual([]);
  expect(problems.filter((p) => !/scroll-linked positioning effect/.test(p))).toEqual([]);
});

const driveChoices = async (page, scope) => {
  const triggers = scope.locator('button.choice');
  const n = await triggers.count();
  let driven = 0;
  for (let i = 0; i < n; i++) {
    const trigger = triggers.nth(i);
    if (!(await trigger.isVisible())) continue;
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await page.keyboard.press('Escape');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await trigger.click();
    const options = page.locator('.choice-list [role=option]');
    const pick = options.nth((await options.count()) > 1 ? 1 : 0);
    const label = (await pick.textContent()).trim();
    await pick.click();
    await expect(trigger).toContainText(label);
    driven += 1;
  }
  return driven;
};

const srcFiles = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  return statSync(p).isDirectory() ? srcFiles(p) : [p];
});

test('integration 13: every list the workbench draws opens and picks by keyboard and by pointer, and no native select exists', async ({ page }) => {
  const native = srcFiles(join(root, 'src')).filter((p) => /\.m?js$/.test(p) && /<select|h\(\s*['"]select['"]|createElement\(\s*['"]select['"]/.test(readFileSync(p, 'utf8')));
  expect(native).toEqual([]);
  await enterSetFile(page, OTHER);
  const query = [
    'let',
    '    Source = #table({"Name", "Age", "City"}, {{"Ann", 30, "Oslo"}, {"Bob", 25, "Rome"}, {"Cy", 30, "Oslo"}}),',
    '    Typed = Table.TransformColumnTypes(Source, {{"Age", Int64.Type}})',
    'in',
    '    Typed'
  ].join('\n');
  await item(page, 'StudentResults').click();
  await editor(page).fill(query);
  await page.getByRole('button', { name: 'Evaluate steps' }).click();
  await expect(page.locator('.bead-ok')).toHaveCount(2);
  let total = await driveChoices(page, page.locator('.workspace'));
  const header = page.locator('.dock-panel[data-panel=result] .grid-hcell', { hasText: 'City' }).first();
  await header.click();
  await page.getByRole('menuitem', { name: 'Filter\u2026' }).click();
  const filter = page.getByRole('dialog', { name: 'Filter City' });
  await filter.getByRole('radio', { name: 'Condition' }).check();
  total += await driveChoices(page, filter);
  await page.keyboard.press('Escape');
  await header.click();
  await page.getByRole('menuitem', { name: 'Add as a step\u2026' }).click();
  const add = page.getByRole('dialog', { name: 'Add a step for City' });
  await expect(add).toBeVisible();
  total += await driveChoices(page, add);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Print' }).click();
  await expect(page.locator('.print-root')).toBeVisible();
  total += await driveChoices(page, page.locator('.print-root'));
  await page.keyboard.press('Escape');
  expect(total).toBeGreaterThanOrEqual(3);
  expect(await page.locator('select').count()).toBe(0);
});
