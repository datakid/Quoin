import { writeZip } from '../zip-write.js';
import { utf8Encode } from '../bytes.js';
import { sheetXml } from '../sheet/sheet-xml.js';
import { NameBook } from '../sheet/names.js';
import { escapeAttr } from '../xml.js';
import { indexToCol } from '../cells.js';

export { MAX_ROWS, MAX_COLS } from './limits.js';

const ROOT_RELS = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
const STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd\\ hh:mm:ss"/><numFmt numFmtId="165" formatCode="[h]:mm:ss"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF236A54"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="6"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="14" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="21" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

export const STANDARD_STYLES = { date: 1, datetime: 2, time: 3, duration: 4, header: 5 };

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const REL_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

const SHEET_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
const TABLE_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.table+xml';
const override = (part, type) => `<Override PartName="/${part}" ContentType="${type}"/>`;

const contentTypes = (n, tables) => `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${Array.from({ length: n }, (_, i) => override(`xl/worksheets/sheet${i + 1}.xml`, SHEET_TYPE)).join('')}${tables.map((t) => override(`xl/tables/table${t.id}.xml`, TABLE_TYPE)).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;

const workbookXml = (names) => `${XML_HEAD}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${REL_NS}"><bookViews><workbookView/></bookViews><sheets>${names.map((name, i) => `<sheet name="${escapeAttr(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`;

const workbookRels = (n) => `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${Array.from({ length: n }, (_, i) => `<Relationship Id="rId${i + 1}" Type="${REL_NS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${n + 1}" Type="${REL_NS}/styles" Target="styles.xml"/></Relationships>`;

function canBeTable({ header, rows }) {
  if (!header || !header.length || !rows) return false;
  const seen = new Set();
  return header.every((name) => {
    const key = name.toLowerCase();
    if (!name.trim() || name.length > 255 || /[\u0000-\u001F]|_x[0-9A-Fa-f]{4}_/.test(name) || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function tableXml({ id, header, rows }) {
  const ref = `A1:${indexToCol(header.length - 1)}${rows + 1}`;
  return `${XML_HEAD}<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="${id}" name="Table${id}" displayName="Table${id}" ref="${ref}" totalsRowShown="0"><autoFilter ref="${ref}"/><tableColumns count="${header.length}">${header.map((name, i) => `<tableColumn id="${i + 1}" name="${escapeAttr(name)}"/>`).join('')}</tableColumns><tableStyleInfo name="TableStyleMedium4" showFirstColumn="0" showLastColumn="0" showRowStripes="1" showColumnStripes="0"/></table>`;
}

const sheetRels = (id) => `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL_NS}/table" Target="../tables/table${id}.xml"/></Relationships>`;

const withTablePart = (xml) => xml.replace('</worksheet>', `<tableParts xmlns:r="${REL_NS}" count="1"><tablePart r:id="rId1"/></tableParts></worksheet>`);

export async function workbookFromSheets(sheets, { now } = {}) {
  const enc = (name, text) => ({ name, data: utf8Encode(text) });
  const tables = [];
  const sheetEntries = sheets.flatMap((s, i) => {
    const part = `xl/worksheets/sheet${i + 1}.xml`;
    if (!canBeTable(s)) return [enc(part, s.xml)];
    const table = { id: tables.length + 1, header: s.header, rows: s.rows };
    tables.push(table);
    return [enc(part, withTablePart(s.xml)), enc(`xl/worksheets/_rels/sheet${i + 1}.xml.rels`, sheetRels(table.id)), enc(`xl/tables/table${table.id}.xml`, tableXml(table))];
  });
  return writeZip([
    enc('[Content_Types].xml', contentTypes(sheets.length, tables)),
    enc('_rels/.rels', ROOT_RELS),
    enc('xl/workbook.xml', workbookXml(sheets.map((s) => s.name))),
    enc('xl/_rels/workbook.xml.rels', workbookRels(sheets.length)),
    enc('xl/styles.xml', STYLES),
    ...sheetEntries
  ], now ? { now } : undefined);
}

const sheetOf = (name, table, culture) => ({ name, xml: sheetXml(table, culture, STANDARD_STYLES), header: table.columns, rows: table.rowCount });

export async function tableToXlsx(table, culture = 'en-US', { now } = {}) {
  return workbookFromSheets([sheetOf('Result', table, culture)], { now });
}

export async function tablesToXlsx(tables, culture = 'en-US', options = {}) {
  const entries = tables.map((t) => (t && t.table ? t : { name: 'Result', table: t }));
  const book = new NameBook();
  return workbookFromSheets(entries.map((e) => sheetOf(entries.length === 1 && e.name === 'Result' ? 'Result' : book.sheet(e.name), e.table, culture)), options);
}

export async function bookToXlsx(entries, culture = 'en-US', options = {}) {
  const book = new NameBook();
  const sheets = [];
  const written = [];
  const failed = [];
  for (const e of entries) {
    try {
      const sheet = sheetOf(e.name, e.table, culture);
      sheet.name = book.sheet(e.name);
      sheets.push(sheet);
      written.push({ key: e.key, sheet: sheet.name, rows: e.table.rowCount });
    } catch (error) {
      failed.push({ key: e.key, code: (error && error.code) || 'failed' });
    }
  }
  return { bytes: sheets.length ? await workbookFromSheets(sheets, options) : null, written, failed };
}
