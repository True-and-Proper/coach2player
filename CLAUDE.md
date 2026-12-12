# Wristband Builder (Mason Football)

## What this is

`wristband-builder.html` is a single-file web app for Mason Comets football coaches. It builds QB wristband play cards (small cards a player wears on the arm) and a matching coaches card (a larger sideline sheet), then exports print-ready PDFs. Coaches use it on game days, often from a phone.

It deploys by overwriting one file at `masonfootball.org/tools/wristband-builder.html`. There is no server code, no login, and no database.

## The rule that cannot break

The wristband card is the source of truth.

A call number belongs to the slot, not to the play. When a coach yells "GREEN 12," the QB looks at slot 12 on the green card. If the coaches card shows a different play at Green 12, the wrong play gets run in a live game.

So:

- The coaches card never stores its own copy of a play's color or number. It looks both up live from the wristband state every time it renders or prints.
- Any change to data, drag behavior, sorting, or PDF output must keep the two cards in sync.
- If a change could let them drift apart, stop and raise it before writing code.

## Tech constraints

- One self-contained HTML file. HTML, CSS, and JavaScript are all inline.
- No build step, no framework, no bundler.
- Two CDN libraries: jsPDF (PDF export) and SortableJS (drag and drop). Confirm the exact versions in the file's `<head>` before touching them. Do not add another library without asking.
- State lives in memory. The only way to save work is Export Configuration (JSON) and Import Configuration.
- Must work on phones and desktops. Mobile is a real use case, not an afterthought.

## Confirmed behavior

These were decided on purpose over about 20 versions. Do not change them without asking Russell first.

### Cards and slots

- 1 to 3 cards. Each card has 1 to 3 columns and 8 to 12 rows per column. A typed value outside a range snaps to the nearest allowed one.
- Every slot shows as a numbered placeholder, even when empty, so a play can go straight into slot 15 with slots 1 to 14 still open.
- Slots are all the same size, on screen and in print.
- Changing rows or columns on a filled card asks for confirmation, because it renumbers everything.
- Default card size is 4.5" x 2". Other presets exist, plus a custom width and height in inches with decimals.
- Every card prints with bleed and trim marks. Default bleed is 0.125".
- There is an option to print plays in ALL CAPS.

### Colors

- Seven colors only: Blue, Green, Yellow, Red, Orange, White, Black. They are chosen to be clearly different from each other; a test checks that no two are close.
- Text color is picked automatically for contrast (near-black or white, whichever has the higher contrast ratio). Play names use one text color per card, so text never flips between dark and white from row to row.
- A white card uses light gray stripes, a light gray number badge and gray grid lines, because white has nothing to tint toward.
- The "Black" swatch is dark gray so number badges stay readable. Trim mark color adapts to the card color.

### Adding plays

- Plays are added by hand or by CSV upload (one play per line).
- New plays land in the Master Pool. Coaches drag them onto cards.
- Bulk Add fills slots row by row across columns, not down one column first. This keeps columns even and puts Left/Right paired plays side by side.
- A play is just a name. Run/pass categories and subcategories were built once and then removed. Do not bring them back.

### Drag and drop

- Each column is its own independent list. Dragging in one column never moves anything in another column.
- Dropping a play on a filled slot inserts it there and shifts the plays below it down. If the column is full, the bottom play goes back to the Master Pool. Nothing is ever lost.
- Empty slots cannot be picked up.
- The slot number is hidden on the item being dragged, because the number belongs to the slot.
- Text selection is disabled anywhere a drag can start.

### Sorting

- Randomize and A to Z are available per card. There is also Randomize All Cards.
- Randomize lays the shuffled plays out left to right, row by row. On a card that is not full, the open slots are along the bottom, never down the right side. Randomize All Cards and Add Random do the same.
- A to Z strips the words "Left" and "Right" before comparing, so mirrored plays sort next to each other. Ties break on the first number in the play name. Plays with no number sort last.

### Locking

- Locking is per card, not per slot.
- A locked card freezes its title, color, sorting, Clear, and all dragging in or out.
- Bulk Add, Randomize All, and resizing all skip locked cards.

### Other card actions

- Each card has a Clear button that sends its plays back to the Master Pool.
- Each card has its own preview.

### Coaches card

- Default sections are Card One, Card Two, Card Three, seeded from the wristband cards. Coaches can rename sections, drag plays between them, and add new sections.
- Every play row is tinted with its wristband card color, across the full row, and shows its wristband slot number. Neither ever changes on the coaches side.
- There is a title, a logo upload, a paper size setting, and a font size setting.
- "Fit on one page" puts plays first, hides the extras (calling scripts, charts, notes), and scales rows so everything lands on one sheet.

### Saving and exporting

- Export Configuration writes one JSON file with everything: plays, card layout, colors, titles, coaches sections, scripts, and settings. Import restores it exactly.
- When a new setting is added, add it to both the export and the import code. A setting that does not round-trip is a bug.
- The combined PDF is one file with wristbands first, then the coaches card, with a version stamp. It is one file on purpose: browsers block several automatic downloads at once.

## Print quality

Print layout is a top priority. Check PDF output by rendering it and measuring, not by reading the code and guessing.

Past bugs to watch for:

- Margins that looked uneven but measured even (a visual illusion, found by pixel measurement).
- Text clipped at the top of rows because of font ascender metrics.
- The merged download failing when the app tried to trigger more than one download.
- Text getting selected during a drag.

## Testing

Run tests before calling any change done.

1. Pull the inline script out of the HTML and run `node --check` on it for syntax.
2. Run the jsdom logic tests. Cover at least: cascade insert with overflow to the pool, per-column drag independence, per-card locking, Bulk Add fill order, A to Z with Left/Right stripping, config export then import, and wristband to coaches card sync.
3. Generate the PDFs and render them with `pdftoppm`. Look at the images. Check slot sizes, margins, clipping, and page count.

Keep tests in a `tests/` folder next to the HTML file. They never ship.

From `tests/`: `npm install` once, then `npm test` runs the syntax check and the jsdom logic tests, and `npm run pdf` writes sample PDFs to `tests/out` and renders them to PNG with `pdftoppm` (`brew install poppler`).

jsdom cannot test real finger or mouse dragging. When a change touches drag behavior, say plainly that it is untested on a real device and ask Russell to try it on his phone.

## How to work with Russell

- Plan before building on anything complex or structural. Share the plan and wait for a yes.
- Ask specific questions before a major change. Do not guess at football intent.
- Keep changes small and focused. One request, one change.
- Be honest about what is tested and what is not. Never hand over unverified work as finished.
- His feedback is short and direct. Take it literally and fix that exact thing.
- Use plain language in UI text and docs. No em dashes.

## Do not build unless asked

- Run/pass categories or down-and-distance subcategories.
- A formation legend.
- Extra tracking columns for a second coach. Russell will supply the columns later.

## First session checklist

This file was written from design decisions, not from the code. Before changing anything:

1. Read all of `wristband-builder.html`.
2. Compare it to this file. List every place they disagree.
3. Report the status of three items that were unfinished at last check: dragging a play from a coaches section into a Calling Script to duplicate it, graying out the extras (scripts, charts, notes), and whether a `tests/` folder exists at all.
4. Wait for Russell's answers, then update this file so it matches the real build.

## Reference material

Russell's original reference prints (QB cards, call sheet, and a game management chart) are flattened images, so exact dimensions cannot be measured from them. Ask him for measurements when print sizes matter.