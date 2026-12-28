# Export the CV as a PDF

**Status:** approved

## Problem

Users have fixed their CV but have no file to send. Done means:

- One click downloads a real PDF with selectable text, containing exactly what the user edited.
- Vietnamese letters render correctly.
- A long CV flows onto more pages without cut lines. Empty sections and blank lines are skipped.

One clean single-column A4 template. **Decided:** the PDF is built in the browser, so the CV is not sent anywhere again. Out of scope: other templates, a preview, Word files.

## Which library

I made the same long Vietnamese CV with each one and read it back with our `extractPdfText`. All three embedded the font and kept every word. Sizes are minified and gzipped, without fonts.

| | `@react-pdf/renderer` 4.9.2 | `pdfmake` 0.3.16 | `jspdf` 4.2.1 |
| --- | --- | --- | --- |
| How you write it | React components | one big object | draw each line at x, y |
| React 19 | listed as supported | does not use React | does not use React |
| Page breaks | automatic | automatic | we write them |
| Size | 476 KB | 329 KB | 255 KB |
| Test PDF | 17 KB | 28 KB | 72 KB |

**Recommended: `@react-pdf/renderer`** (MIT). The template is ordinary React, so it is the easiest to read and explain, and it handles page breaks. It is the largest, so it loads only when the user clicks Download. `jspdf` would make us write the page breaks, the hardest part. The browser's own print dialog needs no library, but it is not one click.

## Files

- `lib/cv-to-print.ts` (new): pure functions that trim text, drop blank lines, empty entries and empty sections, and make the file name.
- `lib/cv-pdf.tsx` (new): the template, and `buildPdf(cv, fonts)`, which returns the PDF, or an error: `empty`, `no-font` or `missing-letters`.
- `app/download-button.tsx` (new): loads `lib/cv-pdf.tsx` on click, then shows loading, errors and the download.
- `public/fonts/` (new): `Inter-Regular.ttf`, `Inter-Bold.ttf`, `LICENSE.txt`.
- `lib/cv-checks.ts` (edit): counts the errors and writes the note beside the button.
- `app/edit-step.tsx`, `app/save-status.tsx`, `app/cv-app.tsx`, `app/steps.tsx` (edit): put the button in the bar that stays at the top, remember which CV was exported, and replace "Coming soon".
- `package.json` (edit): one new dependency, `@react-pdf/renderer`.

## Font

Inter 4.1, as on the page. Its licence, SIL Open Font License 1.1, allows embedding and shipping it if the licence file stays with it. We host the files, so nothing is requested from Google. They are 412 and 420 KB (about 200 KB each gzipped), and only the letters used go into the PDF. The smaller Google version lacks letters such as `ł` and `→`. The library needs one file per weight, in TTF or WOFF, not a variable font.

## From click to file

1. Take the CV on screen, not the saved copy, so it works even when the browser refuses to save.
2. Clean it with `lib/cv-to-print.ts`. The order is the same as in the editor. Section names are in English. Links and contact notes share one line under the contact details. Parser warnings and raw text are never printed.
3. Check that the font has every letter, then build the PDF and download it.

**File name:** `Nguyễn Thị Hoa - CV.pdf`. Characters that file systems refuse (`\ / : * ? " < > |`) are removed. With no name, it is `CV.pdf`.

## What the user sees

| State | Screen |
| --- | --- |
| Ready | Amber "Download PDF" button, the only primary one on the editor |
| Working | "Making your PDF…"; a second click does nothing |
| Done | "Downloaded", announced to screen readers. This and the messages below stay until the next edit or click |
| Library or font did not load | "We couldn't load the PDF maker. Check your connection and try again." |
| Building failed | "We couldn't make your PDF. Your CV is still here." |
| Nothing to print | "Your CV is empty. Add something first." |
| Letters missing from the font | "The PDF can't show these characters: 你 😀. Remove them and try again." No file is made. It names at most ten |

**When the CV still has errors:** the download still works, as saving does, because our checks can be wrong. A note beside the button says "1 error and 2 details still need checking". There is no extra confirmation. It replaces the box that counted the warnings, so the count is shown once.

**Steps bar:** there is no separate Export screen. "Export" becomes the current step once a PDF is made, and an edit makes "Review and edit" current again.

## What could go wrong

My trial found these, and each fix below worked:

- **Missing letters turn into junk without an error** (`你好` became `` `} ``). So we check first, using the font the library has loaded.
- **Bullets left alone at the bottom of a page** (15 of 30 layouts). Put the bullet inside the text: 0 of 30. Forbidding a split is worse, because an item longer than a page loses its end.
- **Headings and titles left alone at the bottom** (11 of 30). `minPresenceAhead` keeps room for the next lines, even when they wrap. A heading also needs `wrap={false}`, or it can split from the line under it and skip that rule.
- **English words get hyphens the user did not type.** Turning this off cuts off long links. So only words over 40 characters may break, with no hyphen added. Short words need the same "no hyphen" setting, or a hyphen appears where a line with `|` wraps.

Checked in step 2: in a production build, Chrome and WebKit (Safari's engine) both make the PDF, and nothing is requested from another site. The download itself still needs a check in Safari, in step 3.

## Tests

- **Read back (required):** build a PDF from the Vietnamese fixture, read it with `extractPdfText`, and find "Nguyễn Thị Hoa".
- **Read back, content:** every field of each fake CV is in the text (ignoring line breaks), and an edited value replaces the old one.
- **Read back, long CV:** more than one page, every item once, no page ending in a lone bullet or heading, and a long link unchanged. Lines with `|` are compared whole, at 40 lengths, and headings and titles at 43 page positions.
- **Unit, cleaning:** blank lines, spaces only, empty entry, empty section, empty CV.
- **Unit, file name:** Vietnamese, refused characters, no name.
- **Unit, missing letters:** finds `你` and `😀`, accepts all Vietnamese letters.
- **By hand:** "Export" becomes current after a download and goes back after an edit; look at the PDF, copy text from it, use the keyboard only, go offline and click, at 360px and desktop, in Chrome and Safari.

## Build order

1. `lib/cv-to-print.ts` with tests. No new dependency.
2. Library, font and template, with the read-back tests. Prove it works in a Next.js build.
3. The button, its states and the steps bar.

## Known limits

- Half of a broken emoji is not caught by the letter check, and prints as a wrong character, such as `=`.
- A name with one very long word in wide letters can run off the page. Forty capital `W`s do; normal names are not affected.

## Decisions from review

1. `@react-pdf/renderer` may be added.
2. Errors only show a note. They never block the download.
3. If the font lacks a letter, stop and name it. No file is made.
4. The button is on the editor. "Export" stays in the steps bar, as described above.
5. Section names are always in English.
6. Contact notes are printed.
