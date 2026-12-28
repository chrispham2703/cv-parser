# CV Editor

[![CI](https://github.com/chrispham2703/cv-parser/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/chrispham2703/cv-parser/actions/workflows/ci.yml)

**Live app:** https://cv-parser-eight.vercel.app

Upload an old CV as a PDF, check the sections the app found, fix them, and download a clean new PDF. English and Vietnamese CVs both work.

## Run it locally

You need Node 22 and a free [Groq API key](https://console.groq.com/keys).

```bash
git clone https://github.com/chrispham2703/cv-parser.git
cd cv-parser
npm ci
cp .env.example .env.local   # then add your GROQ_API_KEY
npm run dev
```

Open http://localhost:3000. To try it without a real CV, use the made-up ones in `__tests__/fixtures/`.

Tests don't need a key, because the AI is stubbed:

```bash
npm test
npm run lint
npx next typegen && npx tsc --noEmit
```

## How it works

```mermaid
flowchart LR
  A[PDF file] -->|PDF.js| B[Raw text]
  B -->|POST /api/parse| C[Groq AI]
  C --> D[Zod checks the shape]
  D --> E[Compare facts with the raw text]
  E --> F[Editor]
  F -->|every change| G[(localStorage)]
  F -->|react-pdf| H[New PDF]

  subgraph Server
    C
    D
    E
  end
```

Everything outside the "Server" box runs in the browser.

| Step | Where | Main files |
| --- | --- | --- |
| Read the PDF | Browser | `lib/extract-pdf-text.ts`, `app/upload-step.tsx` |
| Split it into sections | Server | `app/api/parse/route.ts`, `lib/parse-cv.ts`, `lib/cv-schema.ts` |
| Check the AI's facts | Server | `lib/find-unsupported.ts` |
| Edit and save | Browser | `app/cv-app.tsx`, `lib/edit-cv.ts`, `lib/draft.ts` |
| Export | Browser | `lib/cv-pdf.tsx`, `app/download-button.tsx` |

All steps share one data shape, `CvSchema`. The parser fills it, the editor changes it, and the PDF prints it.

## Key decisions and trade-offs

**Read the PDF in the browser, not on the server.** The brief allows 5 MB, but a Vercel Function accepts 4.5 MB by default, so a valid 4.8 MB CV would fail. The file also never leaves the user's device. The cost is a larger download, so PDF.js only loads when a file is picked.

**Don't trust the AI.** The prompt asks it to copy text exactly, but a prompt is only a request. So there are two checks in code:

1. **Shape:** Zod checks that every section is there. A bad shape is retried once, then shown as an error.
2. **Facts:** the name, email, phone, companies and schools are compared with the raw text. If the CV says `0400 123 456` and the AI returns `0400 123`, that field gets a warning.

**Groq's free tier.** It can follow a strict JSON schema. I didn't use Gemini's free tier, because Google uses that data to improve its products, and CVs hold personal details. The page tells users that their text goes to Groq before they click.

**localStorage, not a database.** The brief asks for edits to survive a reload. A database would also need accounts and more care with personal data. The cost: a CV stays in one browser, and anyone using that browser can open it. There is a button to clear it.

**Ask before losing work.** Removing an entry, replacing a saved CV and clearing data all ask first. If the browser refuses to save, the app says "Not saved" instead of pretending.

**Build the new PDF in the browser.** The CV isn't sent anywhere a second time. The font is embedded so Vietnamese letters print correctly. If the font lacks a letter, the app names it instead of printing a wrong one.

**Warn only when sure.** An end date is an error only when it is certainly before the start. `Jul 2024` to `2024` could be right, so it passes.

The full reasoning, with the options I didn't choose, is in [`docs/`](docs): one design doc per feature, written before its code.

## Tests and deployment

- **Unit tests:** PDF errors, schema, prompt settings and retry, fact checks, dates, saving, editing and the PDF template.
- **Integration tests:** `POST /api/parse` from request to checked CV, with Groq stubbed, for three made-up CVs and every error.
- **Read-back tests:** the app's own PDF reader opens the exported PDF and must find every field, such as "Nguyễn Thị Hoa".
- **CI:** GitHub Actions runs install, lint, typecheck and all tests on every push and pull request. `main` is protected, so a failing check blocks the merge.
- **CD:** merging to `main` deploys to Vercel.

The tests can't show how well the real AI reads a CV, so I also tried different layouts by hand.

## Known limits

- CVs over 8,000 characters are rejected with a message, because of the free tier's limit per minute.
- The free tier allows 100 requests a day for the whole app, and there is no limit per visitor yet.
- Text that fits no section, such as awards, can be left out. Project subtitles and skill group names can be too. The raw text stays visible below the editor, so users can copy it back.
- Links hidden behind words in the PDF are not read, only the visible text.
- Scanned CVs are not supported. The app explains this instead of failing silently.
- Date checks don't understand Vietnamese dates such as `Tháng 7/2025`. They are kept as written.

## What I would do next

1. Support longer CVs, by splitting the text or using a paid tier.
2. Limit requests per visitor, so one person can't use up the day.
3. Add browser tests with Playwright. I check the screens by hand today.
4. Give extra sections, such as awards and languages, a place in the editor.
