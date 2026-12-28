"use client";

import { useEffect, useRef, useState } from "react";
import type { BuildResult } from "@/lib/cv-pdf";
import type { Cv } from "@/lib/cv-schema";
import { pdfFileName } from "@/lib/cv-to-print";

const FONTS = {
  regular: "/fonts/Inter-Regular.ttf",
  bold: "/fonts/Inter-Bold.ttf",
};

const CANT_LOAD =
  "We couldn't load the PDF maker. Check your connection and try again.";

// What happened, and which CV was on screen then. After an edit it no longer
// applies.
type Outcome = { cv: Cv; error: string | null };

export function DownloadButton({
  cv,
  note,
  onDownloaded,
}: {
  cv: Cv;
  note: string | null;
  onDownloaded: (cv: Cv) => void;
}) {
  const [isWorking, setIsWorking] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  // The CV can be edited while the PDF is being made.
  const latestCv = useRef(cv);
  useEffect(() => {
    latestCv.current = cv;
  }, [cv]);
  const current = !isWorking && outcome?.cv === cv ? outcome : null;

  async function handleClick() {
    if (isWorking) return;
    setIsWorking(true);
    const error = await downloadPdf(cv);
    setIsWorking(false);
    setOutcome({ cv: latestCv.current, error });
    if (!error) onDownloaded(cv);
  }

  return (
    <>
      <div className="order-last w-full sm:order-none sm:w-auto sm:min-w-0 sm:flex-1 sm:text-right">
        {/* Always in the page, so screen readers announce each change. */}
        <p
          role="status"
          className={`wrap-anywhere ${current?.error ? "text-danger" : "text-success"}`}
        >
          {isWorking && <span className="text-muted">Making your PDF…</span>}
          {current && (current.error ?? "✓ Downloaded")}
        </p>
        {note && !isWorking && !current && (
          <p id="download-note" className="text-amber-text">
            {note}
          </p>
        )}
      </div>
      <button
        type="button"
        aria-disabled={isWorking}
        aria-describedby="download-note"
        onClick={handleClick}
        className="btn shrink-0 bg-primary text-base text-ink hover:bg-primary-hover aria-disabled:cursor-wait aria-disabled:bg-line"
      >
        Download PDF
      </button>
    </>
  );
}

// Makes and downloads the file. Returns the message to show if it fails.
async function downloadPdf(cv: Cv): Promise<string | null> {
  // The library is large, so it is only loaded here.
  const library = await import("@/lib/cv-pdf").catch(() => null);
  if (!library) return CANT_LOAD;

  let result: BuildResult;
  try {
    result = await library.buildPdf(cv, FONTS);
  } catch {
    return "We couldn't make your PDF. Your CV is still here.";
  }
  if ("pdf" in result) {
    saveFile(result.pdf, pdfFileName(cv.contact.name));
    return null;
  }
  switch (result.error) {
    case "empty":
      return "Your CV is empty. Add something first.";
    case "no-font":
      return CANT_LOAD;
    case "missing-letters":
      return `The PDF can't show these characters: ${shorten(result.letters)}. Remove them and try again.`;
  }
}

// A CV in another alphabet can have hundreds of missing letters.
function shorten(letters: string[]) {
  const more = letters.length - 10;
  return letters.slice(0, 10).join(" ") + (more > 0 ? ` and ${more} more` : "");
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  // Give the browser time to start the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
