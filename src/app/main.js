import { h, clear, svg } from '../ui/dom.js';
import { S, errorMessage, fmt } from '../ui/strings.js';
import { formatsFor } from '../ui/formats.js';
import { markImg, syncMarks, watchMarks } from '../ui/mark.js';
import { hasFilePicker, writeThroughPicker } from './file-save.js';
import { openPrintPreview, printWithoutPreview } from '../ui/print-preview.js';
import { buildRegistry } from './app-commands.js';
import { openPalette } from '../ui/wb/palette.js';
import { outlineModule } from '../core/vba/outline.js';
import { stepsOf } from '../core/wb/steps.js';
import { summariesFor } from './change-summary.js';
import { installSelectMenus } from '../ui/select-menu.js';
import { settingsDialog, shortcutsDialog, detailsDialog, changesDialog, confirmDialog, menu, popover } from '../ui/dialogs.js';
import { Session } from './session.js';
import { Workbench } from './workbench.js';
import { PRESET_ORDER } from '../core/wb/layout-presets.js';
import { queryFile, moduleFile, zipFiles, sanitizeFileName } from '../core/export/files.js';
import { QuoinError } from '../core/errors.js';

const DEFAULTS = { theme: 'system', density: 'comfortable', culture: 'en-US', timeoutS: 30, rowCap: 1000000, csvGuard: true, useUpstream: false, countRows: true, autoRunSteps: false, followCaret: true };

function loadTheme() {
  try {
    const t = window.localStorage.getItem('quoin.theme');
    return t === 'light' || t === 'dark' ? t : 'system';
  } catch {
    return 'system';
  }
}

function applyDensity(d) {
  document.documentElement.classList.toggle('density-compact', d === 'compact');
}

function applyTheme(t) {
  if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
  else document.documentElement.removeAttribute('data-theme');
  syncMarks();
  try {
    if (t === 'system') window.localStorage.removeItem('quoin.theme');
    else window.localStorage.setItem('quoin.theme', t);
  } catch {
    return;
  }
}

function saveBytes(bytes, name, mime) {
  const blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const STATUS_INTERVAL_MS = 500;
const WORKBOOK_MIMES = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xlsm: 'application/vnd.ms-excel.sheet.macroEnabled.12',
  xltx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.template',
  xltm: 'application/vnd.ms-excel.template.macroEnabled.12'
};
const OPENABLE_NAME = /\.(xlsx|xlsm|xltx|xltm|xls|xlsb|ods)$/i;

class Status {
  constructor(el, alertEl) {
    this.el = el;
    this.alertEl = alertEl;
    this.state = { run: null, compare: null, culture: 'en-US', note: '', edits: 0, flags: [], counts: '', alertText: '' };
    this.sig = null;
    this.lastAt = -Infinity;
    this.timer = null;
    this.zw = false;
    this.flush();
  }

  set(partial) {
    if (partial.note && partial.note === this.state.note) this.zw = !this.zw;
    Object.assign(this.state, partial);
    this.schedule();
  }

  describe() {
    const st = this.state;
    const f = formatsFor(st.culture);
    const bits = [];
    let alert = st.alertText || '';
    if (st.run) {
      if (st.run.cancelled) bits.push(S.cancelled);
      else if (st.run.fn) bits.push(S.functionStatus);
      else if (st.run.error) alert = alert || S.errorStatus(st.run.error);
      else if (st.run.rows !== undefined) bits.push(S.runStatus(st.run.rows, st.run.secs, f.integer.format(st.run.rows)));
      else bits.push(S.valueStatus(st.run.secs));
    }
    const items = [{ text: [st.counts, ...bits].filter(Boolean).join(' · ') || ' ' }];
    const c = st.compare;
    if (c) {
      if (c.disabled) items.push({ text: ` · ${c.disabled === 'time' ? S.compareTime : S.compareRandom}` });
      else if (c.reason === 'columns') items.push({ text: ` · ${S.compareColumns}` });
      else if (c.matches) items.push({ text: ` · ${S.matchesCache}`, dot: 'ok' });
      else items.push({ text: ` · ${c.reason === 'rows' ? S.rowCountDiffers(f.integer.format(c.got), f.integer.format(c.expected)) : S.cellsDiffer(f.integer.format(c.count))}`, dot: 'diff' });
    }
    if (st.flags && st.flags.includes('non-deterministic')) items.push({ text: ` · ${S.nonDeterministic}` });
    if (st.note) items.push({ text: ` · ${st.note}${this.zw ? '\u200b' : ''}` });
    items.push({ spacer: true });
    if (st.edits) items.push({ text: S.itemsEdited(st.edits) });
    if (st.culture && st.culture !== 'en-US') items.push({ text: ` · ${st.culture}` });
    return { items, alert };
  }

  schedule() {
    const { items, alert } = this.describe();
    if (alert !== this.alertEl.textContent) this.alertEl.textContent = alert;
    this.syncIdle(items, alert);
    if (JSON.stringify(items) === this.sig) return;
    const wait = STATUS_INTERVAL_MS - (performance.now() - this.lastAt);
    if (wait <= 0) this.flush();
    else if (!this.timer) {
      this.timer = setTimeout(() => {
        this.timer = null;
        this.flush();
      }, wait);
    }
  }

  flush() {
    const { items, alert } = this.describe();
    if (alert !== this.alertEl.textContent) this.alertEl.textContent = alert;
    const sig = JSON.stringify(items);
    if (sig === this.sig) return;
    this.sig = sig;
    this.lastAt = performance.now();
    clear(this.el);
    const flow = h('span', { class: 'status-flow' });
    for (const it of items) {
      if (it.spacer) flow.append(h('span', { class: 'spacer' }));
      else if (it.dot) flow.append(h('span', { class: `chip ${it.dot}` }, h('span', { class: `status-dot ${it.dot}` }), it.text.replace(/^ · /, '')));
      else flow.append(h('span', null, it.text));
    }
    this.el.append(flow);
    this.syncIdle(items, alert);
  }

  syncIdle(items, alert) {
    const idle = !alert && items.every((it) => it.spacer || !it.text || !it.text.trim());
    if (this.el.parentElement) this.el.parentElement.classList.toggle('is-idle', idle);
  }
}


const GLYPHS = {
  search: [['circle', { cx: '7', cy: '7', r: '4.5' }], ['path', { d: 'M10.2 10.2 14 14' }]],
  print: [['path', { d: 'M5 6V2.5h6V6' }], ['rect', { x: '2.5', y: '6', width: '11', height: '5.5', rx: '1' }], ['path', { d: 'M5 9.5h6v4H5z' }]]
};

function glyph(name) {
  const box = svg('svg', { viewBox: '0 0 16 16', width: '16', height: '16', fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'aria-hidden': 'true' }, ...GLYPHS[name].map(([tag, attrs]) => svg(tag, attrs)));
  return h('span', { class: 'glyph' }, box);
}

export class App {
  constructor(root) {
    this.root = root;
    this.settings = { ...DEFAULTS, theme: loadTheme() };
    this.faultInject = ['localhost', '127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).get('selfcheck') === 'fail';
    this.session = new Session();
    this.build();
    this.bindGlobal();
  }

  build() {
    this.registry = buildRegistry(this);
    this.fileHead = h('span', { class: 'fn-head' });
    this.fileTail = h('span', { class: 'fn-tail' });
    this.fileName = h('span', { class: 'file-name', hidden: true }, this.fileHead, this.fileTail);
    this.fileMeta = h('span', { class: 'file-meta item-meta', hidden: true });
    this.paletteBtn = h('button', { class: 'palette-trigger', type: 'button', hidden: true, 'aria-keyshortcuts': 'Control+K Meta+K', onclick: () => this.openPalette() }, glyph('search'), h('span', { class: 'palette-placeholder' }, S.palette.trigger), h('span', { class: 'kbd', 'aria-hidden': 'true' }, S.palette.kbd));
    this.printBtn = h('button', { class: 'btn btn-quiet print-button', type: 'button', hidden: true, 'aria-label': S.print, title: S.print, onclick: () => this.openPrint() }, glyph('print'));
    this.changesBtn = h('button', { class: 'btn btn-secondary changes-button', type: 'button', hidden: true, 'aria-disabled': true, title: S.downloadNone, onclick: () => this.ws && this.ws.openChangesTab() }, h('span', { class: 'changes-label' }, S.changesN(0)));
    this.changesSplit = h('button', { class: 'btn btn-secondary split-chevron changes-split', type: 'button', hidden: true, 'aria-label': S.download, title: S.download, 'aria-haspopup': 'menu', 'aria-expanded': false, onclick: () => this.openChangesMenu() }, '\u2304');
    this.runSlot = h('span', { class: 'run-slot', hidden: true });
    this.moreBtn = h('button', { class: 'btn btn-quiet more-button', type: 'button', hidden: true, 'aria-label': S.more, title: S.more, 'aria-haspopup': 'menu', 'aria-expanded': false, onclick: () => this.openMore() }, '\u22ef');
    this.topbar = h('header', { class: 'topbar' },
      h('h1', { class: 'brand' }, markImg('brand-mark', 28), h('span', { class: 'wordmark' }, S.appName)),
      this.fileName, this.fileMeta, h('span', { class: 'spacer' }), this.paletteBtn, this.changesBtn, this.changesSplit, this.printBtn, this.runSlot, this.moreBtn);
    this.input = h('input', { type: 'file', class: 'sr-only', accept: '.xlsx,.xlsm,.xltx,.xltm,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', tabindex: '-1', 'aria-label': S.chooseFile });
    this.input.addEventListener('change', () => {
      if (this.input.files && this.input.files[0]) this.openFile(this.input.files[0]);
      this.input.value = '';
    });
    this.mainEl = h('main', { class: 'content' });
    this.mainEl.style.minHeight = '0';
    this.mainEl.style.display = 'grid';
    this.statusEl = h('div', { class: 'status-main', id: 'status', role: 'status', 'aria-live': 'polite' });
    this.alertEl = h('div', { class: 'status-alert', id: 'alert', role: 'alert' });
    this.problemsBtn = h('button', { class: 'status-problems', type: 'button', hidden: true, onclick: () => this.ws && this.ws.openProblems() }, S.problems.count(0));
    this.barEl = h('div', { class: 'statusbar' }, this.statusEl, this.alertEl, this.problemsBtn);
    this.status = new Status(this.statusEl, this.alertEl);
    this.root.append(this.input, this.topbar, this.mainEl, this.barEl);
    this.root.classList.add('app');
    this.showEmpty();
  }

  showEmpty(message) {
    clear(this.mainEl);
    this.ws = null;
    this.fileName.hidden = true;
    this.fileMeta.hidden = true;
    this.problemsBtn.hidden = true;
    this.paletteBtn.hidden = true;
    this.printBtn.hidden = true;
    this.changesBtn.hidden = true;
    this.changesSplit.hidden = true;
    this.runSlot.hidden = true;
    this.moreBtn.hidden = false;
    this.zone = h('div', { class: 'dropzone' }, h('p', { class: 'item-meta' }, S.emptyPrompt), h('button', { class: 'btn btn-primary', type: 'button', onclick: () => this.input.click() }, S.chooseFile));
    this.mainEl.append(h('div', { class: 'empty' }, h('div', { class: 'empty-inner' },
      markImg('mark', 64),
      h('h2', null, S.tagline),
      message ? h('div', { class: 'message error', role: 'alert' }, message) : null,
      this.zone,
      h('p', { class: 'footnote' }, S.emptyFoot))));
  }

  bindGlobal() {
    this.installPrintFallback();
    this.dragDepth = 0;
    const setOver = (on) => {
      if (this.zone) this.zone.classList.toggle('is-over', on);
    };
    const hasFiles = (ev) => !ev.dataTransfer || Array.from(ev.dataTransfer.types || []).includes('Files');
    window.addEventListener('dragenter', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      this.dragDepth++;
      setOver(true);
    });
    window.addEventListener('dragover', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      if (ev.dataTransfer) ev.dataTransfer.dropEffect = 'copy';
      setOver(true);
    });
    window.addEventListener('dragleave', (ev) => {
      if (!hasFiles(ev)) return;
      this.dragDepth = Math.max(0, this.dragDepth - 1);
      if (this.dragDepth === 0) setOver(false);
    });
    window.addEventListener('drop', (ev) => {
      if (!hasFiles(ev)) return;
      ev.preventDefault();
      this.dragDepth = 0;
      setOver(false);
      this.handleDrop(ev.dataTransfer);
    });
    this.leaveGuard = (ev) => {
      ev.preventDefault();
      ev.returnValue = S.unsavedLeave;
    };
    this.guarding = false;
    window.addEventListener('keydown', (ev) => this.onKey(ev));
  }

  refuse(text) {
    if (this.ws) this.status.set({ alertText: text });
    else this.showEmpty(text);
  }

  handleDrop(dt) {
    if (!dt) return;
    const first = dt.items && dt.items[0];
    const handle = first && typeof first.getAsFileSystemHandle === 'function' ? first.getAsFileSystemHandle().catch(() => null) : null;
    const files = [...(dt.files || [])];
    const items = [...(dt.items || [])];
    const folder = items.some((it) => it.kind === 'file' && typeof it.webkitGetAsEntry === 'function' && (it.webkitGetAsEntry() || {}).isDirectory);
    if (folder) this.refuse(S.dropFolder);
    else if (files.length > 1) this.refuse(S.dropOne);
    else if (files.length === 1) this.openFile(files[0], handle);
  }

  async openPrint() {
    if (!this.ws || this.printView) return;
    await openPrintPreview(this, this.printBtn);
  }

  installPrintFallback() {
    window.addEventListener('beforeprint', () => {
      if (this.printView || !this.ws) return;
      this.tempPrint = printWithoutPreview(this);
      if (this.tempPrint) document.body.append(this.tempPrint);
    });
    window.addEventListener('afterprint', () => {
      if (this.tempPrint) {
        this.tempPrint.remove();
        this.tempPrint = null;
      }
    });
  }

  syncDownload() {
    const n = this.session.editCount;
    this.changesBtn.setAttribute('aria-disabled', String(n === 0));
    if (n === 0) this.changesBtn.setAttribute('title', S.downloadNone);
    else this.changesBtn.removeAttribute('title');
    this.changesBtn.querySelector('.changes-label').textContent = S.changesN(n);
  }

  syncLeaveGuard() {
    const dirty = this.session.editCount > 0;
    if (dirty === this.guarding) return;
    this.guarding = dirty;
    if (dirty) window.addEventListener('beforeunload', this.leaveGuard);
    else window.removeEventListener('beforeunload', this.leaveGuard);
  }

  onKey(ev) {
    if (this.printView) return;
    if (ev.key !== 'Escape' && document.querySelector('dialog[open]')) return;
    const cmd = this.registry.dispatch(ev, this);
    if (!cmd) return;
    const r = cmd.run(this, ev);
    if (cmd.id !== 'shortcuts' && r !== false) ev.preventDefault();
  }

  openShortcuts() {
    shortcutsDialog([...this.registry.sheet(), ...S.shortcutNotes]);
  }

  openPalette(initial = '') {
    const ws = this.ws;
    const lineOf = (text, at) => text.slice(0, at).split(/\r\n|\r|\n/).length;
    let procs = null;
    const source = {
      items: () => (ws ? ws.items() : []),
      commands: () => this.registry.list(this),
      procedures: () => {
        if (procs) return procs;
        procs = [];
        if (ws) {
          for (const m of this.session.modules) {
            const kind = m.kind === 'standard' || m.kind === 'class' ? m.kind : 'document';
            for (const p of outlineModule(this.session.textOf({ type: 'module', name: m.name }), { moduleKind: kind }).procedures) procs.push({ name: p.name, module: m.name, line: p.startLine });
          }
        }
        return procs;
      },
      steps: () => {
        if (!ws || !ws.item || ws.item.type !== 'query') return [];
        const text = ws.editor.getText();
        return stepsOf(text, 0).steps.map((st) => ({ name: st.name, line: lineOf(text, st.span.start) }));
      }
    };
    openPalette(source, {
      initial,
      onItem: (item) => ws.select(item),
      onCommand: (c) => {
        const cmd = this.registry.get(c.id);
        if (cmd && cmd.run) cmd.run(this);
      },
      onProcedure: (p) => {
        ws.select({ type: 'module', name: p.module });
        ws.editor.goto(p.line, 1);
      },
      onStep: (st) => ws.editor.goto(st.line, 1),
      onLine: (n) => ws.editor.goto(n, 1)
    });
  }

  async openFile(file, handlePromise) {
    if (!OPENABLE_NAME.test(file.name)) {
      this.refuse(S.dropType);
      return;
    }
    if (this.session.editCount > 0 && !(await confirmDialog({ title: S.discardTitle, body: S.discardBody(this.session.editCount), confirmLabel: S.discard }))) return;
    const next = new Session();
    this.status.set({ run: null, compare: null, note: '', edits: 0, counts: '', alertText: '' });
    try {
      await next.open(file);
    } catch (e) {
      const code = e instanceof QuoinError ? e.code : 'read';
      this.showEmpty(errorMessage(code));
      return;
    }
    next.sourceHandle = handlePromise ? await handlePromise : null;
    this.session = next;
    this.settings = { ...this.settings };
    clear(this.mainEl);
    this.ws = new Workbench(this.mainEl, this.session, this.settings, this.status, { runSlot: this.runSlot });
    this.ws.onEdit(() => {
      this.status.set({ edits: this.session.editCount });
      this.syncDownload();
      this.syncLeaveGuard();
    });
    this.ws.onSave = (bytes, name, mime) => saveBytes(bytes, name, mime);
    this.ws.readoutEl = this.barEl;
    this.ws.onProblems = (counts) => {
      const n = counts.error + counts.warning + counts.info;
      this.problemsBtn.textContent = S.problems.count(n);
      this.problemsBtn.classList.toggle('has-errors', counts.error > 0);
      this.problemsBtn.hidden = false;
    };
    this.syncDownload();
    this.syncLeaveGuard();
    const dot = file.name.lastIndexOf('.');
    const split = dot > 0 ? dot : file.name.length;
    this.fileHead.textContent = file.name.slice(0, split);
    this.fileTail.textContent = file.name.slice(split);
    this.fileName.hidden = false;
    this.fileMeta.textContent = S.fileMeta(file.size);
    this.fileMeta.hidden = false;
    this.paletteBtn.hidden = false;
    this.printBtn.hidden = false;
    this.changesBtn.hidden = false;
    this.changesSplit.hidden = false;
    this.runSlot.hidden = false;
    this.moreBtn.hidden = false;
    this.status.set({ counts: S.fileCounts(next.queries.length, next.modules.length) });
    this.ws.renderRail();
    this.ws.selectFirst();
    this.ws.focusRail();
    this.announceWarnings();
    document.title = S.titleWithApp(file.name);
  }

  announceWarnings() {
    const w = this.session.wb.warnings.map((x) => x.code);
    if (w.length) this.status.set({ note: `${S.noticePrefix}${[...new Set(w)].join(', ')}` });
  }

  showDetails() {
    const wb = this.session.wb;
    detailsDialog([
      [S.filePrefix, wb.fileName],
      [S.fileSize, S.sizeKb(this.session.size)],
      [S.fileFormat, wb.format],
      [S.fileSheets, String(wb.sheets.length)],
      [S.fileTables, String(wb.tables.length)],
      [S.fileQueries, String(wb.queries.length)],
      [S.fileModules, String(this.session.modules.length)]
    ]);
  }

  openMore() {
    const ws = this.ws;
    const count = this.session ? this.session.editCount : 0;
    const wide = ws ? ws.presetsAvailable() : false;
    const theme = this.settings.theme === 'dark' ? S.themeDark : this.settings.theme === 'light' ? S.themeLight : S.themeSystem;
    const density = this.settings.density === 'compact' ? S.densityCompact : S.densityComfortable;
    if (!ws) {
      menu(this.moreBtn, [
        { label: S.moreOpenFile, run: () => this.input.click() },
        { label: S.moreTheme(theme), run: () => {
          const next = this.settings.theme === 'system' ? 'light' : this.settings.theme === 'light' ? 'dark' : 'system';
          Object.assign(this.settings, { theme: next });
          applyTheme(next);
        } },
        { label: S.moreDensity(density), run: () => {
          const next = this.settings.density === 'comfortable' ? 'compact' : 'comfortable';
          Object.assign(this.settings, { density: next });
          applyDensity(next);
        } },
        { label: S.settings, run: () => this.openSettings() },
        { label: S.moreShortcuts, run: () => this.openShortcuts() },
        { label: S.moreAbout, run: () => this.openAbout() }
      ]);
      return;
    }
    menu(this.moreBtn, [
      { label: S.moreOpenFile, run: () => this.input.click() },
      { label: S.moreDetails, run: () => this.showDetails() },
      { label: S.moreFind, run: () => ws.openFind(false) },
      { heading: true, label: S.moreLayout },
      { label: S.moreTheme(theme), run: () => {
        const next = this.settings.theme === 'system' ? 'light' : this.settings.theme === 'light' ? 'dark' : 'system';
        Object.assign(this.settings, { theme: next });
        applyTheme(next);
      } },
      { label: S.moreDensity(density), run: () => {
        const next = this.settings.density === 'comfortable' ? 'compact' : 'comfortable';
        Object.assign(this.settings, { density: next });
        applyDensity(next);
      } },
      ...PRESET_ORDER.map((id) => ({ label: S.presets[id], run: () => ws.applyPreset(id), disabled: !wide })),
      { heading: true, label: S.sourcesUi.title },
      { label: S.menuSources, run: () => ws.openSources() },
      { label: S.settings, run: () => this.openSettings() },
      { label: S.moreShortcuts, run: () => this.openShortcuts() },
      { label: S.moreAbout, run: () => this.openAbout() },
      { heading: true, label: S.moreChanges },
      { label: S.moreRevert, run: () => ws.revertAllConfirmed(), disabled: !count }
    ]);
  }

  openChangesMenu() {
    const count = this.session ? this.session.editCount : 0;
    menu(this.changesSplit, [
      { label: S.moreReview(count), run: () => this.openChanges(), disabled: count === 0 },
      { label: S.saveCopy, run: () => this.openExport() },
      { label: S.download, run: () => this.openDownload(), disabled: count === 0 }
    ]);
  }

  openAbout() {
    detailsDialog([[S.appName, S.aboutBody]]);
  }

  openSettings() {
    settingsDialog(this.settings, (next) => {
      Object.assign(this.settings, next);
      applyTheme(next.theme);
      applyDensity(next.density);
      if (this.ws) this.ws.grid.remeasure();
      this.status.set({ culture: next.culture });
      if (this.ws) {
        this.ws.settings = this.settings;
        this.ws.applyCulture();
        this.ws.refreshSteps();
      }
    });
  }

  openDownload() {
    const s = this.session;
    if (s.editCount === 0) return;
    const qn = s.queryEdits.size;
    const mn = s.moduleEdits.size;
    const signed = !!(s.wb.vba && s.wb.vba.signed) && mn > 0;
    const refresh = h('input', { type: 'checkbox', id: 'dl-refresh', checked: true });
    const ack = h('input', { type: 'checkbox', id: 'dl-ack' });
    const msg = h('p', { class: 'warn', role: 'alert', hidden: true });
    const blocked = s.vbaProblems();
    const firstBlocked = blocked.size ? [...blocked][0] : null;
    const structure = (this.ws ? this.ws.structureRows(s.moduleEdits) : []).slice(0, 5);
    const go = h('button', { class: 'btn btn-primary', type: 'button', disabled: qn + mn === 0 || signed || blocked.size > 0 }, S.download);
    const content = h('div', { class: 'popover-body' },
      h('p', null, qn + mn === 0 ? S.downloadNone : S.changedSummary(qn, mn)),
      qn ? h('label', { class: 'check', for: 'dl-refresh' }, refresh, S.refreshOnOpen) : null,
      qn ? h('p', { class: 'note' }, S.cacheNote) : null,
      firstBlocked ? h('p', { class: 'warn', role: 'alert' }, S.vbaBlocked(firstBlocked[0], errorMessage(firstBlocked[1][0].code, firstBlocked[1][0]))) : null,
      structure.length ? h('div', { class: 'note structure-note' }, h('p', null, S.structure.title(structure.length)), h('ul', { class: 'structure-list' }, ...structure.map((p) => h('li', null, `${p.item.name}: ${S.problem[p.code] ? S.problem[p.code](p.args) : p.code}`)))) : null,
      signed ? h('p', { class: 'warn' }, S.signedNote) : null,
      signed ? h('label', { class: 'check', for: 'dl-ack' }, ack, S.understand) : null,
      msg,
      h('div', { class: 'dialog-actions' }, h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => {
        pop.close();
        this.openChanges();
      } }, S.reviewChanges), go));
    const pop = popover(this.changesSplit, content, null, S.download);
    ack.addEventListener('change', () => {
      go.disabled = !ack.checked || qn + mn === 0 || blocked.size > 0;
    });
    go.addEventListener('click', async () => {
      go.disabled = true;
      try {
        const res = await s.download({ refreshOnLoad: refresh.checked, acknowledgeSignature: ack.checked, faultInject: this.faultInject });
        const saved = await this.saveWorkbook(res.bytes);
        if (!saved) {
          go.disabled = false;
          return;
        }
        pop.close();
      } catch (e) {
        const code = e instanceof QuoinError ? e.code : 'write.selfcheck';
        msg.hidden = false;
        clear(msg);
        msg.append(code.startsWith('m.parse') ? e.message.replace(/^m\.parse: /, '') : errorMessage(code === 'vba.codepage' ? 'vba.codepage' : code, { cp: e.part || '' }), ' ', h('button', { class: 'btn btn-quiet', type: 'button', onclick: () => navigator.clipboard && navigator.clipboard.writeText(`${code} ${e.message}`) }, S.copyDetails));
        go.disabled = false;
      }
    });
    (qn + mn === 0 ? content : go).focus && go.focus();
  }

  async saveWorkbook(bytes) {
    const s = this.session;
    const name = s.suggestedName();
    const mime = WORKBOOK_MIMES[name.slice(name.lastIndexOf('.') + 1)] || WORKBOOK_MIMES.xlsx;
    if (hasFilePicker()) {
      const out = await writeThroughPicker({
        bytes,
        name,
        mime,
        extension: name.slice(name.lastIndexOf('.') + 1),
        description: S.workbookFileType,
        sourceHandle: s.sourceHandle,
        confirmReplace: (n) => confirmDialog({ title: S.replaceTitle, body: S.replaceBody(n), confirmLabel: S.replaceConfirm, cancelLabel: S.chooseAnotherName })
      });
      if (!out) return false;
      this.status.set({ note: S.savedTo(out.name) });
      return true;
    }
    saveBytes(bytes, name, mime);
    this.status.set({ note: S.downloaded(name) });
    return true;
  }

  openChanges() {
    const changes = this.session.changes();
    const names = new Set([...changes.queries.keys(), ...changes.modules.keys()]);
    const moduleKind = (n) => {
      const m = this.session.module(n);
      return m && (m.kind === 'standard' || m.kind === 'class') ? m.kind : 'document';
    };
    const problems = (this.ws ? this.ws.problemRows : []).filter((p) => names.has(p.item.name) && (p.severity === 'error' || p.severity === 'warning'));
    if (this.ws) {
      const seen = new Set(problems.map((p) => `${p.code}:${p.item.name}:${p.line}`));
      for (const p of this.ws.structureRows(this.session.moduleEdits)) {
        if (names.has(p.item.name) && !seen.has(`${p.code}:${p.item.name}:${p.line}`)) problems.push(p);
      }
    }
    changesDialog(changes, {
      summaries: summariesFor(changes, moduleKind),
      problems,
      onRevertAll: async () => {
        const n = this.session.editCount;
        const ok = await confirmDialog({ title: S.revertAllTitle, body: S.revertAllBody(n), confirmLabel: S.revertAll });
        if (!ok) {
          this.openChanges();
          return;
        }
        this.ws.revertAll();
        this.status.set({ note: S.revertedAll });
      }
    });
  }

  async exportResult(format, ext) {
    const res = await this.ws.runner.export(format, { guard: this.settings.csvGuard });
    if (res.error || !res.bytes) return;
    saveBytes(res.bytes, sanitizeFileName(this.ws.item.name, ext), res.mime);
  }

  codeFiles(kind) {
    const s = this.session;
    const files = [];
    if (kind === 'queries' || kind === 'all') for (const q of s.queries) files.push({ ...queryFile(q.name, s.textOf({ type: 'query', name: q.name })), name: `queries/${queryFile(q.name, '').name}` });
    if (kind === 'modules' || kind === 'all') {
      const cp = s.wb.vba && s.wb.vba.project ? s.wb.vba.project.codePage : 1252;
      for (const m of s.modules) files.push({ ...moduleFile(m, s.composeModule(m.name), cp), name: `modules/${moduleFile(m, '', cp).name}` });
    }
    return files;
  }

  openExport() {
    const ws = this.ws;
    const item = ws.item;
    const s = this.session;
    const tbl = ws.hasTableResult;
    const entries = [
      { heading: true, label: S.exportResult },
      { label: S.exportCsv, run: () => this.exportResult('csv', '.csv'), disabled: !tbl },
      { label: S.exportCsvBom, run: () => this.exportResult('csvbom', '.csv'), disabled: !tbl },
      { label: S.exportTsv, run: () => this.exportResult('tsv', '.tsv'), disabled: !tbl },
      { label: S.exportJson, run: () => this.exportResult('json', '.json'), disabled: !ws.hasValueResult },
      { label: S.exportXlsx, run: () => this.exportResult('xlsx', '.xlsx'), disabled: !tbl },
      { heading: true, label: S.exportCode },
      { label: S.exportQuery, run: () => this.saveCode(item), disabled: !item || item.type !== 'query' },
      { label: S.exportQueries, run: () => this.saveZip('queries'), disabled: !s.queries.length },
      { label: S.exportModule, run: () => this.saveCode(item), disabled: !item || item.type !== 'module' },
      { label: S.exportModules, run: () => this.saveZip('modules'), disabled: !s.modules.length },
      { label: S.exportEverything, run: () => this.saveZip('all'), disabled: !s.queries.length && !s.modules.length },
      { heading: true, label: S.print },
      { label: S.printPreviewTitle, run: () => this.openPrint() },
      { heading: true, label: S.exportSettings },
      { check: this.settings.csvGuard, id: 'guard', label: S.csvGuardLabel, onToggle: (v) => {
        this.settings.csvGuard = v;
      } }
    ];
    menu(this.changesSplit, entries);
  }

  saveCode(item) {
    const s = this.session;
    if (item.type === 'query') {
      const f = queryFile(item.name, s.textOf(item));
      saveBytes(f.data, f.name, 'text/plain');
    } else {
      const m = s.module(item.name);
      const cp = s.wb.vba.project.codePage;
      const f = moduleFile(m, s.composeModule(item.name), cp);
      saveBytes(f.data, f.name, 'text/plain');
    }
  }

  async saveZip(kind) {
    const files = this.codeFiles(kind);
    const bytes = await zipFiles(files);
    const base = (this.session.wb.fileName || 'workbook').replace(/\.[^.]*$/, '');
    saveBytes(bytes, sanitizeFileName(`${base} ${kind === 'all' ? 'code' : kind}.zip`, '.zip'), 'application/zip');
  }
}

export function boot() {
  applyTheme(loadTheme());
  watchMarks();
  installSelectMenus();
  const root = document.getElementById('app');
  const app = new App(root);
  window.__quoin = app;
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => undefined);
  }
  return app;
}

export { fmt };
