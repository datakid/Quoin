# Decisions

Each entry records a place where the build differs from `docs/QUOIN_SPEC.md`, or where the spec left a choice open, with the reason.

## 1. A small XML scanner instead of `DOMParser`

The spec names `DOMParser` for XML. Quoin uses its own scanner in `src/core/xml.js`. Reasons: it runs in Node, so every part of the core is unit-tested without a browser; it records the byte span of every element and attribute, so edits are made as text splices and everything else in the part stays byte-for-byte identical (declaration, namespaces, attribute order, `mc:Ignorable`); and the same tokenizer streams large sheets. DOCTYPE and ENTITY are rejected before parsing, as the spec requires.

## 2. Operator precedence of `meta`

The spec's precedence list puts `meta` lowest. The official M grammar puts it between unary and multiplicative operators, and `as` and `is` below equality. The parser follows the official grammar, because queries written for Excel assume it.

## 3. `pq.trailing` and `pq.version` are warnings

Spec DM-1 says trailing bytes give an error, while S-4 and T-PQ-5 say reading still works and only writing is blocked. The parser records a warning, reading proceeds, and writeback refuses. Length overflow still throws `pq.length`.

## 4. Edits are trimmed at both ends

A query's expression span excludes surrounding whitespace, so a trailing newline typed in the editor cannot be stored. The editor text is trimmed at both ends before it is compared or written, and a difference in whitespace alone is not an edit. If the edit ends inside a `//` comment, a line break is added before the member's closing `;`, otherwise the terminator would become part of the comment.

## 5. Binding requests re-run the query

The spec has the worker pause and wait for a file. A synchronous interpreter cannot wait without `SharedArrayBuffer`, which needs cross-origin isolation headers that static hosts rarely send. The interpreter stops with a `NeedBinding` signal, the host asks for the file, and the run starts again with the binding in place. The result is the same for the user.

## 6. Time values

Date-times and durations hold their ticks as `BigInt`, because 100 ns ticks since year 1 exceed 2^53. Dates hold a day count and times hold ticks within a day as numbers.

## 7. Final partial OVBA chunk

A final chunk shorter than 4096 bytes that does not compress below 4096 bytes cannot be written as a raw chunk without zero padding. Source text never behaves like this, but the writer decompresses its own output and compares it with the input, and refuses to write if they differ.

## 8. Fonts

Atkinson Hyperlegible Next and Commit Mono come from the `@fontsource` packages (SIL Open Font License). The licence texts are in `public/fonts/`.

## 9. Fixtures

The spec asks for fixtures made in real Excel. No Excel was available. The fixtures are real Excel-saved files from public repositories (see `tests/fixtures/external/NOTICE.md`) plus synthetic variants produced by `tests/fixtures/generators/build.js`. Synthetic files are marked as such in `tests/fixtures/workbooks/README.md`. F-MIXED has three modules, not four.

## 10. Browser coverage

The spec asks for Chromium, Firefox, and WebKit. Only Chromium was available. The code uses standard APIs only (`CompressionStream`, `DecompressionStream`, module workers, `<dialog>`), but Firefox and WebKit runs are outstanding.

## 11. `frame-ancestors`

Browsers ignore `frame-ancestors` in a meta tag and log a console error. The meta policy omits it; `_headers` carries the full policy.

## 12. Rounding functions

`Number.RoundUp`, `RoundDown`, `RoundTowardZero` and `RoundAwayFromZero` are directed (ceiling, floor, truncate, away from zero), matching their documented examples. `RoundingMode.AwayFromZero` inside `Number.Round` rounds halves away from zero, which is how it is used in practice. The default mode is `ToEven`, as documented, and is on the list of things to confirm in Excel.

## 13. Cells in tables may hold unevaluated values

Table cells can hold lazy values so that one failing cell does not fail the table. `cell()` forces them. Any code that reads a table cell goes through it.

## 14. Not built

The lexer fuzz test runs 1,000 seeds of 4 KB and a few seeds of 1 MB, not 1,000 seeds of 1 MB.

## 15. What counts as a change

Query text is compared after trimming both ends through `normalizeQueryText` in `src/core/pq/section.js`; the session and the writer share that one function. VBA module text is compared exactly, without trimming, because leading whitespace and trailing blank lines are significant in a module.

## 16. Identity

The name stays quoin. The mark is a square ring with a solid sodium block replacing the bottom-right corner (`public/mark.svg`, `public/mark-dark.svg`, `public/favicon.svg`, `public/icon-maskable.svg`). The app embeds the mark with `<img>`, which cannot inherit `currentColor`, so there are two files with the ring in ink and in bone, and `src/ui/mark.js` swaps the `src` when the theme (explicit choice or system scheme) changes. `favicon.svg` is the only file with a `<style>` element: an SVG used as a favicon is a separate document, so the page policy does not apply to it, and the block inside follows the operating system colour scheme.

## 17. Palette and tokens

`styles/tokens.css` holds the ground, sodium, cobalt, minium and patina sets from `docs/next/02_IDENTITY.md`. Differences from that document, each forced by the contrast test or by the existing code:
- `--tide` is gone; its two roles fold into `--cobalt-ink` and `--cobalt-soft`.
- `--marker` is new: the selected-row bar. Sodium on the light grounds is about 1.5:1, so light uses the dark gold of `--sodium-ink` and dark uses sodium.
- `--readout-alert` is new: error text on the inverted status strip, which is dark in both themes, so `--minium-ink` cannot be used there.
- Dark `--line-strong` is `#5B6760` instead of `#4A544E` to reach 3:1 on both dark grounds.
- Radii are rounder than the document (8, 12, 16 and 22 px) and a pill radius is added; `--font-code` keeps Commit Mono; type tokens keep their existing split of size and line height.
- The sodium fill of the primary button is not paired for boundary contrast: the label is paired at well above 4.5:1 and the button is identified by its text.

## 18. Layout below 1024 px

The rail becomes a sheet opened from an Items button in the item header; selecting an item closes it. Below 700 px the wordmark and file size are hidden; below 640 px the Code and Result switch is shown and the Run bar stays visible in both panes. The grid rows of the main column are assigned explicitly so that a visible information strip cannot push the editor into the wrong row.

## 19. Visual baselines

`tests/__visual__` holds 36 baselines (nine states, two sizes, two themes) from Chromium on Linux with reduced motion and the status strip masked where it shows a duration. They are not platform-suffixed, so a different operating system will show small font-rendering differences; regenerate them with `npx playwright test tests/e2e/visual.spec.js --update-snapshots` after checking the screenshots by eye.

## 20. One line differ

`src/core/diff.js` holds the longest-common-subsequence matcher that `module-source.js` already used to place hidden `Attribute` lines, now shared with the Changes view and the printed diff. Above four million line pairs the middle of the text is not matched and shows as removed and added; the shared prefix and suffix are always matched.

## 21. Saving

When the browser offers `showSaveFilePicker` the workbook is written through it, read back from the handle and compared byte for byte before the status says it was saved; a mismatch is reported as `write.verify` and nothing is called saved. If the chosen entry is the file that was dropped in (known only when the browser gives a handle for a drop), a dialog asks before the original is replaced. Elsewhere the file goes through an `<a download>` and the status says only that it was downloaded. The feature is detected, never inferred from the user agent.

When a digital signature is removed on save, the rewritten `[Content_Types].xml` is written first and the signature parts and `vbaProject.bin.rels` are dropped; every other entry keeps its position and its original compressed bytes.

## 22. Printing: we own the pagination

A browser cannot repeat a footer row at the bottom of every printed page, cannot print page numbers (CSS margin boxes are not implemented in any shipping browser), cannot report the page count and cannot read the paper or orientation chosen in the print dialog. quoin therefore builds the pages itself: `src/core/print/layout.js` decides how many rows fit (pure, unit-tested in Node), `src/ui/print-render.js` builds one `.print-page` element per page with its own running head, repeated rows and a `Page N of M` foot, and the browser only has to put each element on one sheet.

- Lengths in the layout are integers in tenths of a millimetre. A page element is 0.5 mm shorter than the sheet so that rounding never pushes a blank page behind it.
- `@page` cannot read a custom property or a class. Paper and orientation are twelve named pages (`@page a4-landscape { size: A4 landscape; margin: 0 }`) selected through the `page` property on `.print-page`; margins are padding on the page element, so they are exact. A browser that ignores the `page` property prints on the default sheet and the panel says that the print dialog can override the choice.
- One stylesheet, `styles/print.css`, linked for all media: the preview on screen and the printed output share the same classes.
- Chosen rows per page win over the fit calculation. When the chosen number cannot fit at full height, the rows of that table are drawn smaller and the panel says by how much; nothing is clipped.
- Repeated first rows and last rows are taken out of the body and drawn on every page; row numbers stay true. The header is a real `<thead>`.
- Wide tables are split into column bands, printed band by band, each with the index column and the chosen sticky columns.
- Code is wrapped in `src/core/print/code-lines.js`; a wrapped continuation has a blank gutter and a hanging indent, so numbers stay true. Printed pages use light-theme colours on white paper whatever the app theme is.
- Above 20,000 rows the preview asks first and above 200,000 rows it refuses; both limits are in `src/core/limits.js`. Pages are built 25 at a time between animation frames.
- A print started from the browser menu without the preview (`beforeprint`) prints the open item's code, or its result when every row is already in memory.
- Fit columns to width is not offered; scale (60 to 140 percent) and column bands cover the same need.

## 23. Not built, so nobody tries it later

No PDF library in the app (the browser's Save as PDF is the supported route and G-6 forbids a dependency); no control over the file name of a printed PDF; no duplex, tray, copies or printer choice; no CSS margin boxes; no replacement for the browser's own headers and footers (the panel tells the user to turn them off).

## 24. Workbench: how editing and running behave

- One engine worker, sequential members inside a batch (`evaluateMany` shares upstream work inside the run). Parallel workers (D-2) are not attempted: dependent queries make a single worker faster, not slower.
- The engine refuses to run any query while one query in the M section does not parse. The batch asks once and offers *Run anyway*; a query that cannot resolve at run time is skipped with a dialog, and the rest continue.
- The navigator is virtualised: rows render in a window (more than 10, fewer than 80) with `aria-setsize` carrying the true total. Counts, not windows, are asserted in tests.
- A query with an error-severity problem shows the error bead and counts under *Errors* in the navigator even before it is ever run; an error problem always wins over the run status.
- Structural edits (view-to-step inserts, moves, bypasses) mark the query stale and its transitive downstream stale; *Run stale* (Ctrl+Shift+Enter) runs exactly that set. Step-level reruns after a structural edit run only up to the edited step.
- The step cursor (F10 / Shift+F10) shows a stored step result without a new run; breakpoints are not built — M is lazy and the cursor is the honest equivalent.
- The *Evaluate steps* run stores per-step results; a plain run does not. The Steps panel beads, deltas and peek all read the step store.
- The column header menu's Sort entries of a stored table result are a view operation like Filter and Hide: the worker sorts the stored table, the chip says `sorted by Age ↑`, one sort column at a time (a second sort replaces the first), the query text is untouched and *Clear view* restores the order. Nulls come first ascending and last descending, ties keep the source order, exactly as `Table.Sort` does (unit-tested against the engine). *Add as steps* writes the view as filters, then one `Table.Sort`, then the column removal, the order the worker applies them. The grid's own display sort is kept for results with no stored table and its 200 000 row limit and reason stay.
- A navigator row shows `N off` (accessible name `N steps bypassed`) when its query has bypassed steps. The count is computed only for the rows that are painted, memoised by the query text, and refreshed after the debounced steps refresh, never per keystroke.
- A step is bypassed only if nothing reads it, and that includes the expression after `in`. The step model lists the references in that expression (`body.refs`); rename, delete, bypass, put back, duplicate, insert with rewiring and move rewrite them by position, quoted or not, and a name that an inner function or `each` shadows is not a reference. A delete or bypass that cannot rewire (the step does not read the one before it) is refused with the reason instead of leaving a dangling name.
- On screens narrower than 640 px the status line wraps to at most two lines and ends in an ellipsis. The bar keeps its one-line height (two lines of `--t-2xs-lh` fit inside `--h-ctl`, and touch screens have more), so nothing jumps when a long message appears. The whole text stays in the live region, so a screen reader still gets all of it. The items sit in one `.status-flow` wrapper because a line clamp needs a box with a single block child: it is `display: contents` on wide screens, so the desktop flex row is unchanged, and a block on narrow ones. A third item that does not fit is hidden by design.
- Selects keep the native `<select>` as the control: its value, label, keyboard handling, accessible role and `selectOption` in the tests all stay. Only the list that opens is ours. `installSelectMenus` (`src/ui/select-menu.js`, installed at boot, so every select including future ones is covered) takes over a left click, Enter, Space, F4 and Alt+Down on a single select and shows a `role="listbox"` list with the same options, the current one ticked. The select keeps focus and carries `aria-haspopup`, `aria-expanded`, `aria-controls` and `aria-activedescendant`. Arrows, Home, End, Page keys, typing, Enter and Alt+Up choose or move, Escape closes only the list (a dialog around it stays open), Tab keeps the highlighted option and moves on; a click outside, a scroll, a resize and losing focus close it. A choice sets `selectedIndex` and fires `input` and then `change`, once. A modal dialog makes everything outside it inert, so a list for a select inside a dialog is a child of that dialog; otherwise it is a child of `body`. Multiple selects and `size` above 1 stay native.
- The closed select is drawn by us too (`appearance: none`, an arrow made of two CSS gradients, `--ink-2`, with room for it at the end). Component rules must not reset it with a `background` or `padding` shorthand, which is what `print.css` did for the print panel: use `background-color` and leave `padding-inline-end` alone. Under forced colours the select falls back to the native look. `select-style.spec.js` checks every select on screen in every visual state, the filter dialog and the print preview.
- The `.diff` rule (width, collapsed borders, code font) belongs to the two diff tables and is scoped to `table.diff`. The compare chip and its dot carry a `diff` modifier class, and the unscoped rule made the dot 100 % wide, which stretched the chip across the status bar on desktop as well.
- The visual tests print a fixed duration (`12 ms`) in the result line before the screenshot. The real duration changes the width of the line by a digit from run to run and moves the verdict chip beside it, which made `06-result-differs` fail in about half of the repeated runs.

## 25. Not built in the workbench phase, so nobody tries it later

- **Executing VBA** (G-4, D-3). VBA is read, parsed, linked, edited and saved; never run. *Run these queries* resolves the macro's query references and runs those queries.
- **Adding, renaming or deleting queries and query groups** (D-4): DataMashup metadata and workbook parts are out of bounds for this phase.
- **A visual query designer.** The grid's *Add as a step* and *Insert view steps* are the whole UI-generates-code surface.
- **An M formatter.** Re-serialising M risks changing semantics and destroys the user's formatting; quoin rewrites only the lines it must.
- **A cross-run value cache.** Sharing upstream work happens inside a batch; cross-run caching needs invalidation the engine does not track.
- **Parallel workers** (D-2).
- **Breakpoints.** M is lazy; the step cursor is the equivalent.
- **Persisting new state** (layout, pane sizes, last selection) — D-1 stays *No* until the owner says otherwise.
- **AI features, network sources, live data refresh** (G-2).
