# Review and edit the CV

**Status:** approved

## Problem

The parser can be wrong, so users must review and fix the CV. Done means:

- Every field can be edited. Jobs, education and projects can be added, removed (after a simple confirmation) and moved with up/down buttons.
- Edits survive a reload. There is a "Saved" indicator and a button to clear saved data.
- Inline errors for a bad email or an end date before the start. Parser warnings show next to their field.
- The page is designed, not unstyled (see Page).

No database and no new dependencies. Drag to reorder and building the export itself are out of scope.

## Files

- `lib/draft.ts` (new): the saved shape, and load, save and clear.
- `lib/cv-checks.ts` (new): email and date checks, and one move function shared by all three lists.
- `lib/edit-cv.ts` (new): pure functions that change the CV (add, remove, move, update) and match warnings to fields.
- `app/cv-app.tsx` (new): holds the draft, saves every change and shows the right screen.
- `app/header.tsx`, `app/steps.tsx`, `app/section.tsx` (new): the page frame, steps bar, and section cards and list.
- `app/upload-step.tsx` (new, replaces `app/pdf-upload.tsx`): drop zone, reading, parsing.
- `app/edit-step.tsx` (new): the editor page, made of `contact-section.tsx`, `entry-section.tsx` (one list), `entry-form.tsx` (one entry) and `field.tsx` (label, input, error and warning).
- `app/confirm-button.tsx`, `app/save-status.tsx`, `app/replace-step.tsx`, `app/saved-cv-notice.tsx` (new): confirmations, the save indicator, and the choices about a saved CV.
- `app/raw-text.tsx` (new): the collapsed raw text, used on both screens.
- `app/page.tsx`, `app/layout.tsx`, `app/globals.css` (edit): loading state, page title, fonts, theme tokens, no dark mode.

## Data

`localStorage["cv-draft"]` holds `{ version: 1, cv, warnings, rawText }`. The raw text is shown in a collapsed panel, so users can spot text the parser dropped. `cv` uses the existing `CvSchema`, which does not change.

- **Load:** parse the JSON and check it with Zod. If it fails, show the upload step with "We couldn't read your saved CV", and keep the old data until a new CV is saved or the user clears it.
- **Save:** on every change, even with errors, so no work is lost. If the browser refuses, show "Not saved". If it blocks storage completely, the app still works, but nothing is kept.
- **Reading it safely:** the server has no `localStorage`, so the app renders only in the browser with `use(browser())` inside `<Suspense>`, as the Next.js docs advise.
- **Lists** (details, skills, links, notes) are text boxes with one item per line. Blank lines are kept, so Export must skip them. An empty field is saved as `null`.
- **Warnings** match by field and value, not position. They follow a job when it moves, and go away when the value is edited.
- **New upload:** the saved CV is replaced only after the new one parses, and only after the user confirms.

## Comparing dates

Dates stay as typed. For checking only, each one becomes a range of months:

| Text | First month | Last month |
| --- | --- | --- |
| `Jul 2025`, `July 2025`, `07/2025`, `2025-07` | Jul 2025 | Jul 2025 |
| `2024` | Jan 2024 | Dec 2024 |
| `Present`, empty or anything else | not compared | not compared |

Show an error only when the **last** month of the end is before the **first** month of the start. So `Jul 2024` to `2024` is fine, and `Jul 2025` to `2024` is an error. `Present` needs no special rule: an end with no limit can never be before the start. We never flag a date just because we can't read it, and that includes Vietnamese forms like `Tháng 7/2025`.

## Page

- **Name:** the app is called "CV Editor". The style is inspired by vietmentorabroad.com, but we never use their logo, name or photos.
- **Fonts:** Literata 700 for headings and Inter for the rest, through `next/font` with the Vietnamese subset.
- **Shape:** 12px corners on controls, 16px on cards, pill-shaped steps, thin borders, no shadows or gradients. Light only.
- **Colours:** Tailwind theme tokens in `app/globals.css`. Contrast is the lower of the values on a card and on the page.

| Use | Colour | Contrast |
| --- | --- | --- |
| Page / card / thin borders | `#F4F5F6` / `#FFFFFF` / `#ECECEC` | decoration only |
| Text / headings / secondary text | `#131313` / `#1C2024` / `#4A5568` | 17.0 / 15.0 / 6.9 |
| Primary button, hover (text `#131313`) | `#FFB22C`, `#E0981A` | 10.3, 7.7 |
| Secondary button (white text) | `#525256` | 7.8 |
| Amber text and warnings, also on the warning background `#FFF7EA` (our choice) | `#9A5704` | 5.2 |
| Small accents and focus ring | `#7C3BED` | 5.2 |
| Success | `#1E764D` | 5.1 |
| Input borders (our choice, at least 3:1) | `#7A828C` | 3.6 |
| Errors (our choice) | `#B42318` | 6.0 |

- **Steps:** Upload > Review and edit > Export, always at the top, with the current one marked. Export says "Coming soon" and can't be opened yet.
- **Upload:** a drop zone around a normal file input, so it works by keyboard. It shows the file name and size, and keeps the note that text goes to Groq.
- **Edit:** on desktop, the section list stays beside the form. On small screens it sits above it. No sideways scroll from 360px.
- **Access:** 44px controls, visible focus, errors and warnings shown with words as well as colour, a label on every input, and errors linked to their input. Buttons name their entry, such as "Move Web Developer up". Focus stays sensible after adding, moving or removing.
- **States:** each has a design: nothing uploaded, reading, parsing, parse failed, empty section, and saved data unreadable.

## Tests

- **Unit, dates:** every row of the table, both examples above, equal dates, and upper or lower case.
- **Unit, email:** good, bad, and empty (no error).
- **Unit, move:** up, down, and no change at either end.
- **Unit, editing:** add, remove, move and update leave the original CV unchanged; text to list and back; warnings follow an entry and stop counting after an edit.
- **Unit, draft** (stubbed `localStorage`): save then load; nothing saved; broken JSON; wrong shape; storage refused or blocked; clear.
- **By hand in Chrome:** keyboard only, 360px and desktop widths, reload, and every state. No component tests, as decided for the upload page.

## Build order

1. `lib/draft.ts` and `lib/cv-checks.ts` with their tests. Nothing changes on screen.
2. New look, steps and drop zone. Results are still read-only.
3. The editor: fields, entries, errors, warnings, saving and clearing.

## Known limits

- Two open tabs overwrite each other; the last change wins.
- Saved data stays in that browser, readable by anyone who uses it, until cleared.

## Decisions from review

1. Export will make a PDF and gets its own doc later. Until then the step says "Coming soon".
2. The raw text is saved in the draft and shown in a collapsed panel.
3. There is no button to hide a warning. It goes away when the value is edited.
4. Jobs, education and projects can all be moved, with one shared move function.
5. Removing an entry asks for a simple confirmation.
6. Light mode only.
