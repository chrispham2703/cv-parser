"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";
import type { ParsedCv } from "@/lib/draft";
import { extractPdfText, type PdfError } from "@/lib/extract-pdf-text";
import type { ParseResponse } from "@/lib/parse-cv";
import { RawText } from "./raw-text";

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

type State =
  | { status: "empty" }
  | { status: "reading"; file: File }
  | { status: "unusable"; file: File; error: string }
  | { status: "ready"; file: File; text: string; error?: string }
  | { status: "parsing"; file: File; text: string };

export function UploadStep({ onParsed }: { onParsed: (cv: ParsedCv) => void }) {
  const [state, setState] = useState<State>({ status: "empty" });
  const [dragging, setDragging] = useState(false);
  const latestPick = useRef(0);

  // Leaving this screen cancels its work, like picking a newer file does.
  useEffect(() => {
    const picks = latestPick;
    return () => {
      picks.current++;
    };
  }, []);

  async function pickFile(file: File | undefined) {
    if (!file) return;
    const pick = ++latestPick.current;
    setState({ status: "reading", file });

    const result = await extractPdfText(file);
    // A newer file was picked while this one was loading.
    if (pick !== latestPick.current) return;
    setState(
      "text" in result
        ? { status: "ready", file, text: result.text }
        : { status: "unusable", file, error: PDF_ERRORS[result.error] },
    );
  }

  async function parse(file: File, text: string) {
    const pick = latestPick.current;
    setState({ status: "parsing", file, text });

    const result = await requestParse(text);
    // A newer file was picked while this one was being parsed.
    if (pick !== latestPick.current) return;
    if ("cv" in result) {
      onParsed({ cv: result.cv, warnings: result.warnings, rawText: text });
    } else {
      const error = PARSE_ERRORS[result.error];
      setState({ status: "ready", file, text, error });
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    pickFile(event.dataTransfer.files[0]);
  }

  const hasText = state.status === "ready" || state.status === "parsing";
  const error = "error" in state ? state.error : undefined;

  return (
    <div
      className="mx-auto max-w-2xl"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        // Ignore moves between elements inside the drop area.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setDragging(false);
        }
      }}
      onDrop={handleDrop}
    >
      <div className="text-center">
        <h1
          tabIndex={-1}
          className="text-3xl leading-tight text-balance outline-none sm:text-5xl"
        >
          Turn your CV into clear sections
        </h1>
        <p className="mt-4 text-lg text-balance text-muted">
          Upload a PDF, then check what we found.
        </p>
      </div>

      <div
        className={`mt-10 flex flex-col items-center gap-6 rounded-card border border-dashed px-5 py-10 text-center sm:px-10 sm:py-12 ${
          dragging ? "border-accent bg-accent/5" : "border-field bg-card"
        }`}
      >
        {state.status === "empty" ? (
          <div>
            <UploadIcon />
            <p className="mt-4 text-lg font-semibold">Drop your PDF here</p>
            <p className="mt-1 text-muted">or choose a file, up to 5 MB</p>
          </div>
        ) : (
          <div className="max-w-full">
            <p className="font-semibold wrap-anywhere">{state.file.name}</p>
            <p className="mt-1 text-sm text-muted">
              {formatSize(state.file.size)}
            </p>
          </div>
        )}

        {/* Never hidden, so screen readers announce each change. When it is
            empty, the negative margin cancels its gap. */}
        <div role="status" className="empty:-mt-6">
          {state.status === "reading" && <Busy>Reading your PDF…</Busy>}
          {state.status === "parsing" && (
            <Busy>Parsing, up to a minute…</Busy>
          )}
        </div>
        {error && (
          <p
            role="alert"
            className="w-full rounded-control border border-danger px-4 py-3 text-danger"
          >
            {error}
          </p>
        )}

        <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row-reverse">
          {hasText && (
            <button
              type="button"
              // Not "disabled", so keyboard focus is not lost.
              aria-disabled={state.status === "parsing"}
              onClick={() => {
                if (state.status === "ready") parse(state.file, state.text);
              }}
              className="btn bg-primary text-ink hover:bg-primary-hover aria-disabled:cursor-wait aria-disabled:bg-line"
            >
              {error ? "Try again" : "Parse CV"}
            </button>
          )}
          <label
            className={`btn relative has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent ${
              hasText
                ? "bg-secondary text-white hover:bg-ink"
                : "bg-primary text-ink hover:bg-primary-hover"
            }`}
          >
            {state.status === "empty" ? "Choose a PDF" : "Choose another PDF"}
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              onChange={(event) => {
                pickFile(event.target.files?.[0]);
                // Lets the user pick the same file again.
                event.target.value = "";
              }}
            />
          </label>
        </div>
      </div>

      <p className="mt-4 text-center text-sm leading-6 text-muted">
        When you click Parse CV, the text of your CV is sent to Groq, an outside
        AI service.
      </p>

      {hasText && (
        <div className="mt-8">
          <RawText text={state.text} />
        </div>
      )}
    </div>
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

function formatSize(bytes: number) {
  const kilobytes = Math.ceil(bytes / 1024);
  return kilobytes < 1024
    ? `${kilobytes} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function Busy({ children }: { children: string }) {
  return (
    <span className="flex items-center justify-center gap-3 text-muted">
      <span
        aria-hidden="true"
        className="size-5 shrink-0 animate-spin rounded-full border-2 border-line border-t-accent motion-reduce:animate-none"
      />
      {children}
    </span>
  );
}

function UploadIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="mx-auto size-10 text-accent"
    >
      <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
    </svg>
  );
}
