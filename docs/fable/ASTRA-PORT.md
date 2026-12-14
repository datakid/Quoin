# Porting `astra` into `fable`

Source: `origin/astra` 5d547a0. It is not merged. Its good parts are rebuilt in the real tree; `source.zip`, the in-browser bundling, the CSP change, the service worker removal and the README cut are not taken.

Owner of every item: the integrator. The Guardian verifies (guard, integration specs) after the last item.

| # | Item | Files | State |
|---|---|---|---|
| P1 | A failed open keeps the open workbook or set; the file picker takes several files | `src/app/main.js`, `tests/e2e/open-files.spec.js` | done |
| P2 | `_xHHHH_` text: escaped when written, decoded when read | `src/core/sheet/sheet-xml.js`, `src/core/xml.js`, `tests/unit/sheet-escape.test.js` | done |
| P3 | New result workbooks: native table, frozen header, fitted column widths, green header | `src/core/export/xlsx.js`, `src/core/sheet/sheet-xml.js`, `tests/unit/export-table.test.js` | done |
| P4 | Selected queries into one workbook, one sheet each | `src/app/**`, `src/ui/**`, `styles/app.css`, `tests/e2e/results-workbook.spec.js` | done |
| P5 | Start screen: illustration, choose files, open folder, sample workbook, theme and shortcuts | `src/app/main.js`, `src/ui/**`, `styles/**`, `public/**`, `tests/e2e/start-screen.spec.js` | open |
| P6 | Lint, unit, guard, browser suite, baselines, CI | | open |

Rules: no code comments, no new branches, no native `title` or dialogs, strings in `src/ui/strings.js`, colours from tokens, CSP unchanged, `main` and `beta` untouched.
