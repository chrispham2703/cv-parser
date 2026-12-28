"use client";

import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import type { Cv } from "@/lib/cv-schema";
import {
  extractPdfText,
  type PdfError,
  type PdfResult,
} from "@/lib/extract-pdf-text";
import type { ParseResponse } from "@/lib/parse-cv";

const PDF_ERRORS: Record<PdfError, string> = {
  "not-pdf": "This file is not a PDF. Please choose a PDF.",
  "too-large": "This PDF is over 5 MB. Please choose a smaller one.",
  "no-text": "We found no text in this PDF. It may be a scan.",
  unreadable: "We couldn't open this PDF.",
};

type ParseErrorCode = Extract<ParseResponse, { error: string }>["error"];

const PARSE_ERRORS: Record<ParseErrorCode, string> = {
  "invalid-input": "There is no text to parse.",
  "too-long": "This CV is over 8,000 characters, which is too long to parse.",
  busy: "Too many requests right now. Try again in a minute.",
  "ai-failed": "We couldn't parse this CV. Please try again.",
};

export function PdfUpload() {
  const [pdf, setPdf] = useState<PdfResult | null>(null);
  const [reading, setReading] = useState(false);
  const [parsed, setParsed] = useState<ParseResponse | null>(null);
  const [parsing, setParsing] = useState(false);
  const latestPick = useRef(0);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const pick = ++latestPick.current;
    setPdf(null);
    setParsed(null);
    setParsing(false);
    setReading(Boolean(file));
    if (!file) return;

    const next = await extractPdfText(file);
    // A newer file was picked while this one was loading.
    if (pick !== latestPick.current) return;
    setPdf(next);
    setReading(false);
  }

  async function handleParse(text: string) {
    const pick = latestPick.current;
    setParsed(null);
    setParsing(true);

    const next = await requestParse(text);
    // A newer file was picked while this one was being parsed.
    if (pick !== latestPick.current) return;
    setParsed(next);
    setParsing(false);
  }

  return (
    <main>
      <input
        type="file"
        accept="application/pdf"
        aria-label="Choose a PDF"
        onChange={handleChange}
      />
      {reading && <p role="status">Reading your PDF…</p>}
      {pdf && "error" in pdf && <p role="alert">{PDF_ERRORS[pdf.error]}</p>}
      {pdf && "text" in pdf && (
        <>
          <p>
            When you click Parse CV, the text of your CV is sent to Groq, an
            outside AI service.
          </p>
          <button
            type="button"
            disabled={parsing}
            onClick={() => handleParse(pdf.text)}
          >
            Parse CV
          </button>
          {parsing && <p role="status">Parsing your CV…</p>}
          {parsed && "error" in parsed && (
            <p role="alert">{PARSE_ERRORS[parsed.error]}</p>
          )}
          {parsed && "cv" in parsed && <ParsedCv {...parsed} />}
          <h2>Raw text</h2>
          <pre>{pdf.text}</pre>
        </>
      )}
    </main>
  );
}

async function requestParse(text: string): Promise<ParseResponse> {
  try {
    const response = await fetch("/api/parse", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    return await response.json();
  } catch {
    // No connection, or a reply that is not ours.
    return { error: "ai-failed" };
  }
}

function ParsedCv({ cv, warnings }: Extract<ParseResponse, { cv: Cv }>) {
  const { contact } = cv;
  return (
    <>
      {warnings.length > 0 && (
        <div role="alert">
          <p>Please check these. We did not find them in your CV:</p>
          <ul>
            {warnings.map(({ path, value }) => (
              // The last part of the path is the field, such as "company".
              <li key={path}>
                {path.split(".").at(-1)}: {value}
              </li>
            ))}
          </ul>
        </div>
      )}
      <Section title="Contact">
        {[
          contact.name,
          contact.headline,
          contact.email,
          contact.phone,
          contact.location,
          ...contact.links,
          ...contact.notes,
        ]}
      </Section>
      <Section title="Summary">{[cv.summary]}</Section>
      <Section title="Experience">
        {cv.experience.map((job, i) => (
          <Entry
            key={i}
            facts={[job.title, job.company, job.start, job.end]}
            details={job.details}
          />
        ))}
      </Section>
      <Section title="Education">
        {cv.education.map((item, i) => (
          <Entry
            key={i}
            facts={[item.degree, item.school, item.start, item.end]}
            details={item.details}
          />
        ))}
      </Section>
      <Section title="Skills">{cv.skills}</Section>
      <Section title="Projects">
        {cv.projects.map((project, i) => (
          <Entry
            key={i}
            facts={[project.name, project.link, project.start, project.end]}
            details={project.details}
          />
        ))}
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode[] }) {
  const items = children.filter(Boolean);
  return (
    <section>
      <h2>{title}</h2>
      {items.length > 0 ? (
        <ul>
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      ) : (
        <p>Nothing found.</p>
      )}
    </section>
  );
}

function Entry({
  facts,
  details,
}: {
  facts: (string | null)[];
  details: string[];
}) {
  return (
    <>
      {facts.filter(Boolean).join(" | ")}
      <ul>
        {details.map((detail, i) => (
          <li key={i}>{detail}</li>
        ))}
      </ul>
    </>
  );
}
