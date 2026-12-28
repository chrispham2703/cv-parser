# Upload a PDF and show its text

**Status:** approved

## Problem

Users have their CV as a PDF, but the app can't read its text yet. Done means a valid PDF shows its raw text on screen, and there are clear, tested errors for a file that is not a PDF, is over 5 MB, or has no text. Out of scope: splitting into sections, calling AI, styling.

## Options

| Option | For | Against |
| --- | --- | --- |
| **`pdfjs-dist` in the browser (chosen)** | No upload limit; the CV stays on the device; parses in a Web Worker, so the page stays responsive | We set up the worker and join the text ourselves; large download (~1.8 MB before compression) |
| `unpdf` in the browser | One call returns the text; no worker setup | Parses on the main thread, so a big CV can freeze the page; states Node 24+, and our CI runs 22 |
| Parse on the server | Nothing extra to download | Vercel's 4.5 MB default is below our 5 MB limit; the CV leaves the device |

**Why:** reading in the browser was already decided because of the Vercel limit. `pdfjs-dist` is Mozilla's PDF.js, which `unpdf` also wraps. We use its `legacy` build because it supports older browsers and is the build PDF.js recommends for Node, where our tests run.

## Files

- `lib/extract-pdf-text.ts` (new): checks the file, returns its text or an error code. No React.
- `app/pdf-upload.tsx` (new): Client Component with the file input, loading state, text and error messages.
- `app/page.tsx` (edit): replace the starter content with the upload component.
- `__tests__/extract-pdf-text.test.ts` (new), plus small PDFs in `__tests__/fixtures/`, including a fake CV.
- `package.json` and lockfile (edit): add `pdfjs-dist`.

**Data model changes:** none. The file and text live in component state and are gone on refresh.

## Steps from file to text

1. The user picks a file. Clear the previous text and error.
2. Look for `%PDF-` in the first 1 KB. Missing: `not-pdf`. File names and MIME types can be wrong, so we don't rely on them.
3. Check `file.size`. Over 5 MB (5 × 1024 × 1024 bytes): `too-large`. Exactly 5 MB is allowed.
4. Load `pdfjs-dist` with `import()`, so it downloads only when needed and never runs during prerendering.
5. Read each page in order and join its text, keeping line breaks and a blank line between pages. PDF.js returns the gap between two columns as a blank item with a width. One wider than 15 units becomes a tab, so the columns can be told apart.
6. Only whitespace: `no-text`. Otherwise, show the text.

## What could go wrong

| Failure | Handling |
| --- | --- |
| Scanned CV (images only) | `no-text`: "We found no text in this PDF. It may be a scan." |
| Damaged or password-protected PDF | Fourth code, `unreadable`: "We couldn't open this PDF." |
| Lines run across two columns | A tab marks the gap, and the prompt explains it (see `parse-cv.md`). A gap of 15 units or less is still read as a space |
| Worker fails to load under Turbopack | Tested in Chrome: the worker loads in both `next dev` and a production build. If it ever fails, PDF.js falls back to the main thread with only a console warning |
| Worker and library versions differ | Load both from the same installed package |
| Second file picked while the first is loading | Ignore the older result |

## Test plan

Vitest in Node, calling `extractPdfText` with real `File` objects:

- Text file renamed to `.pdf` gives `not-pdf`
- PDF header padded to 5 MB + 1 byte gives `too-large`; exactly 5 MB does not
- Blank PDF gives `no-text`
- Valid two-page PDF returns its text in page order; damaged PDF gives `unreadable`
- Two-column PDF has a tab between its columns; single-column PDFs have no tabs

By hand, in a production build: a real CV, plus each error message. The tests don't cover the component or the worker.

## Decisions from review

1. 5 MB means 5 × 1024 × 1024 bytes.
2. Damaged and password-protected PDFs share one `unreadable` message.
3. The screen is checked by hand; no component tests.
4. The CV fixture is fake, never a real person's.
