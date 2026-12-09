import { h } from '../dom.js';
import { Grid } from '../grid.js';
import { S, errorMessage } from '../strings.js';

const VERDICT_CLASS = { changed: 'status-good', unchanged: 'status-neutral', skipped: 'status-neutral', refused: 'status-neutral', cancelled: 'status-neutral', failed: 'status-bad', 'not-released': 'status-bad' };

const VERDICT_TEXT = { changed: S.matrixYes, unchanged: S.matrixNo, skipped: S.matrixSkipped, refused: S.matrixRefused, failed: S.matrixFailed, cancelled: S.matrixCancelled, 'not-released': S.matrixNotReleased };

const NARROW = '(max-width: 899px)';

const WIDE_ORDER = [0, 1, 2, 3, 4, 5, 6, 7];

const NARROW_ORDER = [0, 4, 1, 2, 3, 5, 6, 7];

const NARROW_FILE_WIDTH = 150;

const SIZE_SAMPLE = 50;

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
    this.toggle = h('button', { class: 'btn matrix-filter-toggle', type: 'button', onclick: () => this.flip() });
    this.bar = h('div', { class: 'matrix-filter', hidden: true }, this.count, this.toggle);
    host.append(this.bar);
    this.narrowQuery = typeof matchMedia === 'function' ? matchMedia(NARROW) : null;
    this.onNarrowChange = () => this.relayout();
    if (this.narrowQuery) this.narrowQuery.addEventListener('change', this.onNarrowChange);
    this.verdictColumn = 4;
    this.grid = new Grid(host, {
      onActive: (r) => {
        const source = this.visible[this.grid.order ? this.grid.order[r] : r];
        if (source === undefined || source === this.selected) return;
        this.selected = source;
        if (this.onSelectRow) this.onSelectRow(source);
      },
      cellClass: (r, c) => (c === this.verdictColumn ? VERDICT_CLASS[this.verdicts[this.visible[r]]] || '' : '')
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
    const narrow = Boolean(this.narrowQuery && this.narrowQuery.matches);
    const order = narrow ? NARROW_ORDER : WIDE_ORDER;
    this.verdictColumn = order.indexOf(4);
    const names = [S.matrixFile, S.matrixUnit, S.matrixAction, S.matrixCompute, this.mode === 'preview' ? S.matrixWouldChange : S.matrixChanged, S.matrixReason, S.matrixOldHash, S.matrixNewHash];
    const arrange = narrow ? (row) => order.map((k) => row[k]) : (row) => row;
    this.grid.setData({
      columns: order.map((k) => text(names[k])),
      rowCount: this.visible.length,
      rows: this.visible.map((i) => arrange(this.data[i])),
      sizeRows: this.data.slice(0, SIZE_SAMPLE).map(arrange),
      widths: narrow ? [NARROW_FILE_WIDTH] : null
    });
    this.bar.hidden = unchanged === 0;
    this.count.textContent = this.showUnchanged || unchanged === 0 ? '' : S.matrixHiddenCount(unchanged);
    this.toggle.textContent = this.showUnchanged ? S.matrixHideUnchanged : S.matrixShowUnchanged;
  }

  relayout() {
    const hadSelection = this.selected !== -1;
    this.redraw();
    if (hadSelection && this.onSelectRow) this.onSelectRow(-1);
  }

  flip() {
    this.showUnchanged = !this.showUnchanged;
    if (this.onToggle) this.onToggle(this.showUnchanged);
    const hadSelection = this.selected !== -1;
    this.redraw();
    if (hadSelection && this.onSelectRow) this.onSelectRow(-1);
  }

  destroy() {
    if (this.narrowQuery) this.narrowQuery.removeEventListener('change', this.onNarrowChange);
    this.grid.destroy();
    this.grid.el.remove();
    this.bar.remove();
  }
}
