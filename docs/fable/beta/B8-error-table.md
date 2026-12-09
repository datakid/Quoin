# B8: the README error table against ERRORS (written 2026-12-09 against fable c578a3d; ERRORS last changed in U9, 6de871b)

Generated from `ERRORS` in `src/ui/strings.js`. Rows are README.md line numbers. 43 rows say words the code no longer says; the right text is the second column of the table below. One code is missing from the table, and the count is off.

| README line | Code | Right text |
| --- | --- | --- |
| 148 | `file.tooLarge` | This file is too large to open safely. It is over 200 MB, or it holds more data than Quoin can handle once opened. |
| 152 | `file.xlsb` | Binary workbooks (.xlsb) are not supported. Save a copy as .xlsx or .xlsm in Excel. |
| 154 | `file.lockFile` | Skipped. This is the temporary file Excel keeps while a workbook is open. |
| 165 | `pq.none` | This workbook has no Power Query queries, and Quoin cannot create the first one. Nothing was changed. |
| 168 | `xml.doctype` | This workbook contains XML features that Quoin does not open. Open it in Excel, save a copy and try that copy. |
| 169 | `pq.format` | The query data in this workbook is damaged or in a form Quoin cannot change. Nothing was changed. |
| 170 | `vba.unreadable` | Could not read the macros (the VBA project). |
| 171 | `vba.locked` | The macros in this workbook are locked in Excel, so Quoin cannot change them. Nothing was changed. |
| 172 | `vba.codepage` | This character is not in the character set (code page {cp}) the macros are stored in, so it cannot be saved. |
| 174 | `vba.surrogate` | Line {line}, column {col}: this is half of a symbol (such as an emoji), which cannot be saved. Remove it or use the whole symbol. |
| 175 | `vba.encoding` | Line {line}, column {col}: {char} is not in the character set (code page {cp}) the macros are stored in, so it cannot be saved. Replace or remove it. |
| 181 | `m.timeout` | Stopped: the {s}-second time limit was reached. |
| 183 | `m.depth` | Stopped: this needed more steps than Quoin allows. If the query calls itself, make sure it ends. If you searched with a pattern, make the pattern simpler. |
| 185 | `zip.method` | This file uses a compression method Quoin does not read. Open it in Excel and save a copy. |
| 186 | `zip.zip64` | This file uses ZIP64 storage, which Quoin does not read. Open it in Excel and save a copy. |
| 196 | `check.vba` | The saved file did not match the edits, so nothing was downloaded. Use Copy details and report them. |
| 196 | `check.query` | The saved file did not match the edits, so nothing was downloaded. Use Copy details and report them. |
| 196 | `check.part` | The saved file did not match the edits, so nothing was downloaded. Use Copy details and report them. |
| 197 | `xml.parse` | A part of the workbook is not valid XML and could not be read. Open the file in Excel, save a copy and try that copy. |
| 206 | `skip.noMatchingUnit` | No sheet or table in this file matches the scope. The file was left as it is. |
| 210 | `refused.moduleKind` | This module cannot be removed here. Only standard modules and class modules can be removed; the code of a sheet or of ThisWorkbook can be edited but not removed. Nothing was changed. |
| 211 | `refused.noMacros` | This file has no macro project, and Quoin cannot create one. Nothing was changed. |
| 213 | `refused.loaded` | This query's results are in the workbook (in a table or a connection), so it cannot be removed. Nothing was changed. |
| 215 | `refused.renameLoaded` | This query's results are in the workbook (in a table or a connection), so it cannot be renamed. Nothing was changed. |
| 219 | `refused.inPlaceHeld` | Writing in place is not available yet. Nothing was written. |
| 220 | `refused.excelComputeHeld` | Letting Excel compute on open is not available yet. Nothing was written. |
| 221 | `skip.missingColumn` | A column or field this query reads is not in this sheet or table, so it was skipped. The other sheets and tables are not affected. |
| 222 | `unit.parse` | The query could not be parsed for this sheet or table. Nothing was written. |
| 223 | `unit.error` | The query failed for this sheet or table. Nothing was written. |
| 224 | `unit.notTable` | The query returned a value of type {detail}, not a table, so there is nothing to write for this sheet or table. |
| 225 | `unit.binding` | The query needs the source {detail}, which Quoin cannot open itself when it runs on many files. Nothing was written. |
| 226 | `unit.nameCollision` | The sheet {detail} has the same name as a table or query in the workbook, so Quoin cannot read it. Nothing was written. |
| 227 | `unit.missing` | The sheet or table {detail} is no longer in the file. Nothing was written for it. |
| 228 | `scope.headerOnSheets` | The option to use only sheets with a header row works on tables, not sheets. Turn it off or scope the recipe to tables. |
| 229 | `scope.needsInspect` | Quoin is still reading some files to find their data sheets. Wait, then preview again. |
| 231 | `output.nameTaken` | This output has the same name as a table in the workbook, so later sheets and tables cannot read it. This one was written. |
| 232 | `output.range` | The output range must be a cell address such as A1, or left empty. Nothing was changed. |
| 233 | `align.sourceChanged` | The version that every file should match has changed. Preview again. |
| 234 | `align.unreadable` | The version that every file should match could not be read. Nothing was changed. |
| 235 | `align.noSource` | No file in this set holds the version that every file should match. Add the file that has it. |
| 236 | `verify.readBack` | The result did not read back the same as what was written, so it was not saved. |
| 237 | `pool.failed` | Quoin stopped working on this file before it finished, so nothing was written for it. Run it again. |
| 240 | `verify.planDrift` | Not saved. The output differs from its preview. Report this file. |

Missing row, after line 218:

| `refused.cellInvalid` | A cell or a column name holds text that a sheet cannot store. Nothing was written. |

Line 144, the count: with that row the table lists 125 codes (the 124 keys of `ERRORS` without the three `.row` variants, plus `unit.missingColumn`).

Line 221: `unit.missingColumn` has no entry in `ERRORS` (`errorMessage` gives "The file could not be read."). The row that reaches the report is `skip.missingColumn` (`transform.js:125`), and its reason is the query's own error message. Right: keep only `skip.missingColumn` in that row, with the text in the table above.
