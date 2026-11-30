import { h } from '../dom.js';
import { Grid } from '../grid.js';
import { S, errorMessage } from '../strings.js';

const VERDICT_CLASS = { changed: 'status-good', unchanged: 'status-neutral', skipped: 'status-neutral', refused: 'status-neutral', cancelled: 'status-neutral', failed: 'status-bad', 'not-released': 'status-bad' };

const VERDICT_TEXT = { changed: S.matrixYes, unchanged: S.matrixNo, skipped: S.matrixSkipped, refused: S.matrixRefused, failed: S.matrixFailed, cancelled: S.matrixCancelled, 'not-released': S.matrixNotReleased };

const VERDICT_COLUMN = 4;

export class ResultMatrix {
  constructor(host, { mode = 'report', onSelectRow = null, showUnchanged = false, onToggle = null } = {}) {
    this.mode = mode;
    this.verdicts = [];
    this.data = [];
    this.visible = [];
    this.selected = -1;
    this.showUnchanged = showUnchanged;
    this.onSelectRow = onSelectRow;
    this.onToggle = onToggle;
    this.count = h('span', { class: 'matrix-filter-count', role: 'status' });
    this.toggle = h('button', { class: 'btn matrix-filter-toggle', type: 'button', 'aria-pressed': 'false', onclick: () => this.flip() });
    this.bar = h('div', { class: 'matrix-filter', hidden: true }, this.count, this.toggle);
    host.append(this.bar);
    this.grid = new Grid(host, {
      onActive: (r) => {
        const source = this.visible[this.grid.order ? this.grid.order[r] : r];
        if (source === undefined || source === this.selected) return;
        this.selected = source;
        if (this.onSelectRow) this.onSelectRow(source);
      },
      cellClass: (r, c) => (c === VERDICT_COLUMN ? VERDICT_CLASS[this.verdicts[this.visible[r]]] || '' : '')
    });
    this.grid.el.setAttribute('aria-label', S.matrixLabel);
  }

  setRows(rows) {
    this.verdicts = rows.map((r) => r.verdict);
    this.data = rows.map((r) => [`${r.folder}${r.file}`, r.unit, r.action, r.compute, VERDICT_TEXT[r.verdict] || r.verdict, r.reason || (r.reason_code ? errorMessage(r.reason_code) : ''), r.old_hash, r.new_hash]);
    this.redraw();
  }

  redraw() {
    const unchanged = this.verdicts.filter((v) => v === 'unchanged').length;
    this.visible = this.verdicts.map((v, i) => i).filter((i) => this.showUnchanged || this.verdicts[i] !== 'unchanged');
    this.selected = -1;
    const text = (name) => ({ name, type: 'text' });
    const columns = [text(S.matrixFile), text(S.matrixUnit), text(S.matrixAction), text(S.matrixCompute), text(this.mode === 'preview' ? S.matrixWouldChange : S.matrixChanged), text(S.matrixReason), text(S.matrixOldHash), text(S.matrixNewHash)];
    this.grid.setData({ columns, rowCount: this.visible.length, rows: this.visible.map((i) => this.data[i]) });
    this.bar.hidden = unchanged === 0;
    this.count.textContent = this.showUnchanged || unchanged === 0 ? '' : S.matrixHiddenCount(unchanged);
    this.toggle.textContent = this.showUnchanged ? S.matrixHideUnchanged : S.matrixShowUnchanged;
    this.toggle.setAttribute('aria-pressed', String(this.showUnchanged));
  }

  flip() {
    this.showUnchanged = !this.showUnchanged;
    if (this.onToggle) this.onToggle(this.showUnchanged);
    const hadSelection = this.selected !== -1;
    this.redraw();
    if (hadSelection && this.onSelectRow) this.onSelectRow(-1);
  }

  destroy() {
    this.grid.destroy();
    this.grid.el.remove();
    this.bar.remove();
  }
}
