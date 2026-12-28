"use client";

import { useEffect, useRef, useState } from "react";
import type { Draft } from "@/lib/draft";
import { EditStep } from "./edit-step";
import { UploadStep } from "./upload-step";

export type ParsedCv = Omit<Draft, "version">;

export function CvApp() {
  const [parsed, setParsed] = useState<ParsedCv | null>(null);
  const main = useRef<HTMLElement>(null);
  const isFirstScreen = useRef(true);

  // When the screen changes, start at its heading. Not on the first load.
  useEffect(() => {
    if (isFirstScreen.current) {
      isFirstScreen.current = false;
      return;
    }
    window.scrollTo(0, 0);
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [parsed]);

  return (
    <>
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-heading text-xl font-bold text-heading">
            CV Editor
          </p>
          <Steps current={parsed ? 2 : 1} />
        </div>
      </header>
      <main ref={main} className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16">
        {parsed ? (
          <EditStep parsed={parsed} onUploadAnother={() => setParsed(null)} />
        ) : (
          <UploadStep onParsed={setParsed} />
        )}
      </main>
    </>
  );
}

function Steps({ current }: { current: 1 | 2 }) {
  const pill =
    "flex min-h-8 items-center rounded-full border px-2.5 text-xs font-medium tracking-tight sm:min-h-9 sm:px-4 sm:text-sm sm:tracking-normal";
  const isCurrent = "border-accent bg-accent text-white";
  const isNotCurrent = "border-line text-muted";

  return (
    <nav aria-label="Steps">
      <ol className="flex flex-wrap gap-1 sm:gap-2">
        <li
          aria-current={current === 1 ? "step" : undefined}
          className={`${pill} ${current === 1 ? isCurrent : "border-line text-success"}`}
        >
          {current > 1 && (
            // No room for the tick on a small phone.
            <span aria-hidden="true" className="mr-1.5 hidden sm:inline">
              ✓
            </span>
          )}
          Upload
          {current > 1 && <span className="sr-only"> (done)</span>}
        </li>
        <li
          aria-current={current === 2 ? "step" : undefined}
          className={`${pill} ${current === 2 ? isCurrent : isNotCurrent}`}
        >
          Review and edit
        </li>
        <li className={`${pill} ${isNotCurrent}`}>Export: Coming soon</li>
      </ol>
    </nav>
  );
}
