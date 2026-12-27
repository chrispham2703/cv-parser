"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  extractPdfText,
  type PdfError,
  type PdfResult,
} from "@/lib/extract-pdf-text";

const ERROR_MESSAGES: Record<PdfError, string> = {
  "not-pdf": "This file is not a PDF. Please choose a PDF.",
  "too-large": "This PDF is over 5 MB. Please choose a smaller one.",
  "no-text": "We found no text in this PDF. It may be a scan.",
  unreadable: "We couldn't open this PDF.",
};

export function PdfUpload() {
  const [result, setResult] = useState<PdfResult | null>(null);
  const [loading, setLoading] = useState(false);
  const latestPick = useRef(0);

  async function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    const pick = ++latestPick.current;
    setResult(null);
    setLoading(Boolean(file));
    if (!file) return;

    const next = await extractPdfText(file);
    // A newer file was picked while this one was loading.
    if (pick !== latestPick.current) return;
    setResult(next);
    setLoading(false);
  }

  return (
    <main>
      <input
        type="file"
        accept="application/pdf"
        aria-label="Choose a PDF"
        onChange={handleChange}
      />
      {loading && <p role="status">Reading your PDF…</p>}
      {result && "error" in result && (
        <p role="alert">{ERROR_MESSAGES[result.error]}</p>
      )}
      {result && "text" in result && <pre>{result.text}</pre>}
    </main>
  );
}
