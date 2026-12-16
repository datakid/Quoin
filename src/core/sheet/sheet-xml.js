import { kindOf } from '../m/values.js';
import { cellValue, serialOf, exportText } from '../export/cells.js';
import { indexToCol } from '../cells.js';
import { escapeText } from '../xml.js';
import { getCulture } from '../m/culture.js';
import { MAX_ROWS, MAX_COLS } from '../export/limits.js';
import { QuoinError } from '../errors.js';
import { MAX_CELL_TEXT, LONE_SURROGATE } from './grid.js';

const ESCAPE_LOOKALIKE = /_(?=x[0-9A-Fa-f]{4}_)/g;
const CONTROL_CHAR = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g;
const escapeControl = (c) => `_x${c.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}_`;

export function textCell(ref, text, style) {
  const s = style ? ` s="${style}"` : '';
  const space = /^\s|\s$|\n/.test(text) ? ' xml:space="preserve"' : '';
  return `<c r="${ref}" t="inlineStr"${s}><is><t${space}>${escapeText(text.replace(ESCAPE_LOOKALIKE, '_x005F_').replace(CONTROL_CHAR, escapeControl)).replace(/\r/g, '&#13;')}</t></is></c>`;
}

function fitted(text) {
  if (text.length > MAX_CELL_TEXT && [...text].length > MAX_CELL_TEXT) throw new QuoinError('refused.cellTooLong', `a cell holds more than ${MAX_CELL_TEXT} characters`);
  if (LONE_SURROGATE.test(text)) throw new QuoinError('refused.cellInvalid', 'a cell holds an unpaired UTF-16 half');
  return text;
}

const WIDTH_SAMPLE = 1000;
const WIDTH_MIN = 9;
const WIDTH_MAX = 60;
const KIND_WIDTHS = { date: 10, datetime: 19, datetimezone: 19, time: 8, duration: 10, logical: 5 };
const FROZEN_HEADER = '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>';

const longestLine = (text) => (text.includes('\n') ? text.split('\n').reduce((n, line) => Math.max(n, line.length), 0) : text.length);

const columnsXml = (names, longest) => `<cols>${names.map((name, i) => `<col min="${i + 1}" max="${i + 1}" width="${Math.min(WIDTH_MAX, Math.max(WIDTH_MIN, longest[i] + 2, longestLine(name) + 4))}" customWidth="1"/>`).join('')}</cols>`;

export function tableCellRows(table, cultureName, styles, row0 = 0, col0 = 0, longest = null) {
  const c = getCulture(cultureName);
  const styleByKind = { date: styles.date, datetime: styles.datetime, datetimezone: styles.datetime, time: styles.time, duration: styles.duration };
  const cols = Math.min(table.columns.length, MAX_COLS - col0);
  const rows = Math.min(table.rowCount, MAX_ROWS - 1 - row0);
  const out = [{ row: row0 + 1, cells: table.columns.slice(0, cols).map((n, i) => ({ col: col0 + i, xml: textCell(`${indexToCol(col0 + i)}${row0 + 1}`, fitted(n), styles.header) })) }];
  for (let r = 0; r < rows; r++) {
    const rowNumber = row0 + r + 2;
    const cells = [];
    for (let ci = 0; ci < cols; ci++) {
      const ref = `${indexToCol(col0 + ci)}${rowNumber}`;
      const cv = cellValue(table.cols[ci][r]);
      if (!cv.ok) {
        cells.push({ col: col0 + ci, xml: `<c r="${ref}" t="e"><v>#VALUE!</v></c>` });
        continue;
      }
      const v = cv.v;
      const k = kindOf(v);
      if (k === 'null') continue;
      if (longest && r < WIDTH_SAMPLE) longest[ci] = Math.max(longest[ci], KIND_WIDTHS[k] || longestLine(k === 'number' ? String(v) : exportText(v, c)));
      if (k === 'number') {
        if (Number.isFinite(v)) cells.push({ col: col0 + ci, xml: `<c r="${ref}"><v>${v}</v></c>` });
        else cells.push({ col: col0 + ci, xml: `<c r="${ref}" t="e"><v>#NUM!</v></c>` });
      } else if (k === 'logical') cells.push({ col: col0 + ci, xml: `<c r="${ref}" t="b"><v>${v ? 1 : 0}</v></c>` });
      else if (styleByKind[k]) {
        const serial = k === 'duration' ? Number(v.ticks) / 864000000000 : serialOf(v);
        cells.push({ col: col0 + ci, xml: `<c r="${ref}" s="${styleByKind[k]}"><v>${serial}</v></c>` });
      } else cells.push({ col: col0 + ci, xml: textCell(ref, fitted(exportText(v, c))) });
    }
    out.push({ row: rowNumber, cells });
  }
  return out;
}

export function sheetXml(table, cultureName, styles, { frozen = true } = {}) {
  if (table.columns.length > MAX_COLS || table.rowCount > MAX_ROWS - 1) throw new QuoinError('refused.tooLarge', 'the table has more rows or columns than a sheet holds');
  const cols = table.columns.length;
  const longest = new Array(cols).fill(0);
  const parts = tableCellRows(table, cultureName, styles, 0, 0, longest).map((r) => `<row r="${r.row}">${r.cells.map((cell) => cell.xml).join('')}</row>`);
  const head = cols ? `${frozen ? FROZEN_HEADER : ''}${columnsXml(table.columns.slice(0, cols), longest)}` : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${head}<sheetData>${parts.join('')}</sheetData></worksheet>`;
}
