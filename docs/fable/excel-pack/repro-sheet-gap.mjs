import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openWorkbook } from '../../../src/core/workbook.js';
import { applyChangeSet, emptyChangeSet, selfCheck } from '../../../src/core/save.js';
import { runOnce } from '../../../src/core/m/engine.js';
import { addSheetsToPackage } from '../../../src/core/sheet/add-sheets.js';
const NOW = new Date('2026-11-14T10:00:00Z');
const bytes = new Uint8Array(readFileSync(fileURLToPath(new URL(`../../../tests/fixtures/external/${process.argv[2] || 'pq_simple.xlsx'}`, import.meta.url))));
const wb = await openWorkbook(bytes, process.argv[2] || 'pq_simple.xlsx');
const table = runOnce({ sectionText: 'section Section1;\r\n\r\nshared Result =\r\n#table({"Name","Score"},{{"Ann",1}});', queryName: 'Result', now: '2026-11-14T10:00:00.000Z', previewRows: 1 }).value;
const cs = emptyChangeSet();
cs.sheets.add.push({ name: 'Clean', table, culture: 'en-US' });
const out = await applyChangeSet(wb, cs, { now: NOW });
const back = await openWorkbook(out.bytes, 'out.xlsx');
const before = new Set(wb.pkg.zip.entries.map((e) => e.name));
const added = back.pkg.zip.entries.map((e) => e.name).filter((n) => !before.has(n));
const probe = wb.pkg.clone();
const written = await addSheetsToPackage(wb, probe, cs.sheets.add);
console.log('added parts', [...written.addedParts]);
const expected = () => ({ changes: cs, touched: new Set(written.touched), addedParts: new Set(written.addedParts), removedParts: new Set(), signatureRemoved: false, partTexts: written.texts, insertions: written.insertions });
let accepted = 0;
async function tamper(label, part, fn) {
  const pkg = back.pkg.clone();
  const t = await pkg.text(part);
  const next = fn(t.text);
  if (next === t.text) { console.log(label, '-> tamper did not apply'); return; }
  pkg.setText(part, next, t);
  const bad = await pkg.write({ now: NOW });
  try { await selfCheck(wb, bad, expected()); accepted += 1; console.log(label, '-> ACCEPTED by selfCheck (gap)'); }
  catch (e) { console.log(label, '-> rejected:', e.code, e.part || ''); }
}
await tamper('T0 workbook.xml: one space appended', 'xl/workbook.xml', (x) => x + ' ');
await tamper('T1 workbook.xml: switch to the 1904 date system', 'xl/workbook.xml', (x) => /<workbookPr/.test(x) ? x.replace(/<workbookPr/, '<workbookPr date1904="1"') : x.replace(/<sheets>/, '<workbookPr date1904="1"/><sheets>'));
await tamper('T2 workbook.xml: hide the first existing sheet', 'xl/workbook.xml', (x) => x.replace(/<sheet /, '<sheet state="hidden" '));
await tamper('T3 styles.xml: swap the first two cell formats', 'xl/styles.xml', (x) => { const m = x.match(/<cellXfs[^>]*>(<xf [^>]*?(?:\/>|>.*?<\/xf>))(<xf [^>]*?(?:\/>|>.*?<\/xf>))/s); return m ? x.replace(m[1] + m[2], m[2] + m[1]) : x; });
await tamper('T4 [Content_Types].xml: drop the Override of an existing part', '[Content_Types].xml', (x) => x.replace(/<Override PartName="\/xl\/theme\/theme1.xml"[^>]*\/>/, ''));
await tamper('T5 workbook.xml.rels: drop an existing relationship', 'xl/_rels/workbook.xml.rels', (x) => x.replace(/<Relationship Id="[^"]*" Type="[^"]*\/theme" Target="[^"]*"\/>/, ''));
await tamper('T6 workbook.xml: hide the new sheet that was added', 'xl/workbook.xml', (x) => x.replace(/<sheet name="Clean"/, '<sheet state="hidden" name="Clean"'));
await tamper('T7 workbook.xml: insert an extra defined name next to the new sheet', 'xl/workbook.xml', (x) => x.replace('</sheets>', '</sheets><definedNames><definedName name="Injected">1</definedName></definedNames>'));
await tamper('T8 styles.xml: change only the count of the cell formats', 'xl/styles.xml', (x) => x.replace(/(<cellXfs[^>]*count=")(\d+)/, (m, a, n) => `${a}${Number(n) + 7}`));
async function tamperPackage(label, fn) {
  const pkg = back.pkg.clone();
  await fn(pkg);
  const bad = await pkg.write({ now: NOW });
  try { await selfCheck(wb, bad, expected()); accepted += 1; console.log(label, '-> ACCEPTED by selfCheck (gap)'); }
  catch (e) { console.log(label, '-> rejected:', e.code, e.part || ''); }
}
const sheetPart = added[0];
const firstSheet = back.pkg.zip.entries.map((e) => e.name).find((n) => /^xl\/worksheets\/sheet1\.xml$/.test(n));
await tamper('T9 new sheet part: add a cell', sheetPart, (x) => x.replace('</sheetData>', '<row r="99"><c r="A99"><v>1</v></c></row></sheetData>'));
await tamper('T10 new sheet part: change a number in a cell', sheetPart, (x) => x.replace(/<v>(\d)/, (m, d) => `<v>${(Number(d) + 1) % 10}`));
await tamper('T11 docProps/app.xml: one space appended', 'docProps/app.xml', (x) => `${x} `);
await tamper('T12 an existing sheet: change a cell value', firstSheet, (x) => x.replace(/<v>(\d)/, (m, d) => `<v>${(Number(d) + 1) % 10}`));
await tamper('T13 workbook.xml.rels: add an extra relationship', 'xl/_rels/workbook.xml.rels', (x) => x.replace('</Relationships>', '<Relationship Id="rIdExtra" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://example.invalid/" TargetMode="External"/></Relationships>'));
await tamper('T14 [Content_Types].xml: add an extra Default extension', '[Content_Types].xml', (x) => x.replace(/<Default /, '<Default Extension="evil" ContentType="application/octet-stream"/><Default '));
await tamper('T15 workbook.xml: rename the new sheet', 'xl/workbook.xml', (x) => x.replace('<sheet name="Clean"', '<sheet name="Cleaned"'));
await tamper('T16 workbook.xml: give the new sheet the sheetId of the first sheet', 'xl/workbook.xml', (x) => { const ids = [...x.matchAll(/sheetId="(\d+)"/g)].map((m) => m[1]); return x.replace(new RegExp(`(<sheet name="Clean"[^>]*sheetId=")${ids[ids.length - 1]}"`), `$1${ids[0]}"`); });
await tamper('T17 workbook.xml.rels: point the new sheet at the first sheet part', 'xl/_rels/workbook.xml.rels', (x) => x.replace(`Target="worksheets/${sheetPart.split('/').pop()}"`, 'Target="worksheets/sheet1.xml"'));
await tamper('T18 styles.xml: add one more cell format and count it', 'xl/styles.xml', (x) => x.replace(/(<cellXfs[^>]*count=")(\d+)("[^>]*>)/, (m, a, n, b) => `${a}${Number(n) + 1}${b}<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyProtection="1"/>`));
await tamper('T19 styles.xml: add an attribute to the first existing cell format', 'xl/styles.xml', (x) => x.replace(/(<cellXfs[^>]*>\s*<xf )/, '$1applyProtection="1" '));
if (back.mashup) await tamper('T20 the query data part: one space appended', back.mashup.part, (x) => `${x} `);
await tamperPackage('T21 an existing part is removed', async (pkg) => pkg.remove('xl/theme/theme1.xml'));
await tamperPackage('T22 an undeclared part is added', async (pkg) => pkg.set('xl/media/undeclared.bin', new Uint8Array([1, 2, 3])));
await tamper('T23 [Content_Types].xml: the new sheet becomes a macro sheet', '[Content_Types].xml', (x) => x.replace(new RegExp(`(PartName="/${sheetPart.replace('/', '\\/')}" ContentType=")[^"]*`), '$1application/vnd.ms-excel.sheet.macroEnabled.main+xml'));
await tamper('T24 workbook.xml: the new sheet moves to the front', 'xl/workbook.xml', (x) => { const m = x.match(/<sheet name="Clean"[^>]*\/>/); return m ? x.replace(m[0], '').replace(/<sheets>/, `<sheets>${m[0]}`) : x; });
const vbaPart = back.pkg.zip.entries.map((e) => e.name).find((n) => /vbaProject\.bin$/.test(n));
const signaturePart = back.pkg.zip.entries.map((e) => e.name).find((n) => /vbaProjectSignature\.bin$/.test(n));
if (vbaPart) await tamperPackage('T25 the macro project: one byte appended', async (pkg) => pkg.set(vbaPart, Uint8Array.from([...(await pkg.bytes(vbaPart)), 0])));
if (vbaPart) await tamperPackage('T26 the macro project: the first byte changed', async (pkg) => { const b = Uint8Array.from(await pkg.bytes(vbaPart)); b[0] ^= 1; pkg.set(vbaPart, b); });
if (signaturePart) await tamperPackage('T27 the signature part is removed', async (pkg) => pkg.remove(signaturePart));
if (signaturePart) await tamperPackage('T28 the signature part: one byte appended', async (pkg) => pkg.set(signaturePart, Uint8Array.from([...(await pkg.bytes(signaturePart)), 0])));
console.log(accepted ? `${accepted} tampered outputs were accepted: the gap is open` : 'every tampered output was rejected: the gap is closed');
process.exitCode = accepted ? 1 : 0;
