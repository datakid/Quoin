import { h } from '../dom.js';
import { openDialog } from '../dialogs.js';
import { S, stopWords } from '../strings.js';
import { sheetNameBase } from '../../core/sheet/names.js';

export function resultsBookDialog({ items, run, stop, save, remember }) {
  const T = S.book;
  const results = new Map();
  let phase = 'idle';
  let stopAsked = false;

  const all = h('input', { type: 'checkbox' });
  const rows = items.map((item) => {
    const check = h('input', { type: 'checkbox', checked: item.checked, disabled: item.fn });
    const sheet = h('input', { type: 'text', maxlength: '31', autocomplete: 'off', spellcheck: 'false', 'aria-label': T.sheetNameFor(item.name), value: item.sheet });
    const note = h('span', { class: 'book-note item-meta' });
    const el = h('li', { class: 'book-row', 'data-query': item.name },
      h('label', { class: 'check book-name' }, check, h('span', null, item.name), item.edited ? h('span', { class: 'chip' }, T.edited) : null),
      sheet,
      note);
    sheet.hidden = item.fn;
    return { item, check, sheet, note, el };
  });
  const usable = rows.filter((r) => !r.item.fn);
  const picked = () => usable.filter((r) => r.check.checked);
  const ready = () => picked().filter((r) => results.has(r.item.name));

  const status = h('p', { class: 'book-status', role: 'status' });
  const runBtn = h('button', { class: 'btn btn-primary', type: 'button' });
  const saveBtn = h('button', { class: 'btn btn-primary', type: 'button' }, T.save);
  const stopBtn = h('button', { class: 'btn', type: 'button' }, T.stop);
  const closeBtn = h('button', { class: 'btn btn-quiet', type: 'button' }, T.close);

  const dlg = h('dialog', { class: 'wide results-book', 'aria-labelledby': 'book-title' },
    h('h2', { id: 'book-title' }, T.title),
    h('p', null, T.body),
    h('div', { class: 'book-head' },
      h('label', { class: 'check' }, all, T.selectAll),
      h('span', { class: 'item-meta' }, T.sheetName)),
    h('ul', { class: 'book-list' }, ...rows.map((r) => r.el)),
    status,
    h('div', { class: 'dialog-actions' }, closeBtn, stopBtn, runBtn, saveBtn));

  const keep = () => remember(new Map(rows.map((r) => [r.item.name, { checked: r.check.checked, sheet: r.sheet.value }])));

  function sync() {
    const busy = phase !== 'idle';
    const n = picked().length;
    const done = ready().length;
    all.checked = usable.length > 0 && n === usable.length;
    all.indeterminate = n > 0 && n < usable.length;
    all.disabled = busy || !usable.length;
    for (const r of rows) {
      r.check.disabled = busy || r.item.fn;
      r.sheet.disabled = busy || !r.check.checked;
      r.el.classList.toggle('off', !r.check.checked);
    }
    runBtn.textContent = results.size ? T.runAgain : T.run;
    runBtn.classList.toggle('btn-primary', !done);
    runBtn.hidden = busy;
    runBtn.disabled = !n;
    saveBtn.hidden = busy || !done;
    stopBtn.hidden = phase !== 'running';
  }

  function reset() {
    results.clear();
    for (const r of rows) r.note.textContent = r.item.fn ? T.isFunction : '';
  }

  function chosen() {
    reset();
    status.textContent = T.chosen(picked().length, usable.length);
    sync();
    keep();
  }

  all.addEventListener('change', () => {
    for (const r of usable) r.check.checked = all.checked;
    chosen();
  });
  for (const r of rows) {
    r.check.addEventListener('change', chosen);
    r.sheet.addEventListener('input', keep);
    r.sheet.addEventListener('change', () => {
      if (!r.sheet.value.trim()) r.sheet.value = sheetNameBase(r.item.name);
      keep();
    });
  }

  runBtn.addEventListener('click', async () => {
    const list = picked();
    const byName = new Map(list.map((r) => [r.item.name, r]));
    let finished = 0;
    let broken = '';
    reset();
    stopAsked = false;
    phase = 'running';
    sync();
    status.textContent = T.running;
    stopBtn.focus();
    const outcome = await run([...byName.keys()], {
      onStart(name) {
        const r = byName.get(name);
        if (stopAsked) queueMicrotask(stop);
        if (!r) return;
        r.note.textContent = T.running;
        status.textContent = T.progress(finished + 1, list.length, name);
      },
      onMember(name, state, event) {
        const r = byName.get(name);
        if (!r) return;
        finished++;
        if (event.status === 'parse-error') {
          broken = (event.error && event.error.message) || '';
          r.note.textContent = '';
          return;
        }
        const table = state === 'ok' && event.resultId && event.result && event.result.kind === 'table';
        if (table) results.set(name, event.resultId);
        if (table) r.note.textContent = T.rows(event.rowCount);
        else if (state === 'ok') r.note.textContent = T.notTable;
        else r.note.textContent = T.leftOut((event.error && event.error.message) || stopWords(event.code));
      }
    });
    phase = 'idle';
    if (outcome.status === 'ok') {
      status.textContent = broken ? T.syntax(broken) : results.size ? T.ready(results.size, list.length) : T.none;
    } else {
      reset();
      status.textContent = outcome.status === 'declined' ? T.chosen(list.length, usable.length) : outcome.status === 'cancelled' ? T.stopped : T.unfinished;
    }
    sync();
    if (dlg.open) (results.size ? saveBtn : runBtn).focus();
  });

  saveBtn.addEventListener('click', async () => {
    const list = ready();
    const byName = new Map(list.map((r) => [r.item.name, r]));
    phase = 'saving';
    sync();
    status.textContent = T.building;
    const out = await save(list.map((r) => ({ key: r.item.name, name: r.sheet.value.trim() || r.item.name, resultId: results.get(r.item.name) })));
    phase = 'idle';
    for (const w of out.written || []) {
      const r = byName.get(w.key);
      if (r) r.note.textContent = T.onSheet(w.sheet, w.rows);
    }
    for (const f of out.failed || []) {
      const r = byName.get(f.key);
      if (!r) continue;
      if (f.code === 'evicted') results.delete(f.key);
      if (f.code === 'not-table') r.note.textContent = T.notTable;
      else r.note.textContent = T.leftOut(f.code === 'evicted' ? T.lost : T.reasons[f.code] || T.reasons.failed);
    }
    status.textContent = out.name ? T.saved(out.written.length, out.name) : T.saveFailed;
    sync();
    if (dlg.open) (saveBtn.hidden ? runBtn : saveBtn).focus();
  });

  const halt = () => {
    stopAsked = true;
    stop();
  };
  stopBtn.addEventListener('click', halt);
  closeBtn.addEventListener('click', () => dlg.close());
  dlg.addEventListener('close', () => {
    keep();
    if (phase === 'running') halt();
  });

  reset();
  status.textContent = T.chosen(picked().length, usable.length);
  sync();
  openDialog(dlg);
  return dlg;
}
