"use client";

import { use, useEffect, useRef, useState } from "react";
import { browser } from "react-dom";
import type { Cv } from "@/lib/cv-schema";
import {
  clearDraft,
  loadDraft,
  saveDraft,
  type Draft,
  type ParsedCv,
} from "@/lib/draft";
import { EditStep } from "./edit-step";
import { Header } from "./header";
import { ReplaceStep } from "./replace-step";
import { SavedCvNotice } from "./saved-cv-notice";
import { UploadStep } from "./upload-step";

type Screen = "upload" | "replace" | "edit";

// Holds the draft and decides which screen to show.
export function CvApp() {
  use(browser("The saved CV is in localStorage, which the server can't read."));

  const [loaded] = useState(loadDraft);
  const [isUnreadable, setIsUnreadable] = useState(
    loaded.status === "unreadable",
  );
  const [draft, setDraft] = useState(
    loaded.status === "loaded" ? loaded.draft : null,
  );
  const [screen, setScreen] = useState<Screen>(draft ? "edit" : "upload");
  // A newly parsed CV, waiting for the user to replace the saved one.
  const [waiting, setWaiting] = useState<ParsedCv | null>(null);
  // The CV as it was in the last PDF. Every edit makes a new object, so this
  // is the current CV only until the next edit.
  const [exportedCv, setExportedCv] = useState<Cv | null>(null);
  const [isSaved, setIsSaved] = useState(true);
  const [clearFailed, setClearFailed] = useState(false);
  const [clearCount, setClearCount] = useState(0);
  const main = useFocusOnNewScreen(`${screen}-${clearCount}`);

  // The only place that changes the draft, so every change is saved.
  function update(next: Draft) {
    setDraft(next);
    setIsSaved(saveDraft(next));
  }

  function open(parsed: ParsedCv) {
    update({ version: 1, ...parsed });
    setIsUnreadable(false);
    setWaiting(null);
    setScreen("edit");
  }

  function handleParsed(parsed: ParsedCv) {
    if (!draft) return open(parsed);
    setWaiting(parsed);
    setScreen("replace");
  }

  function handleClear() {
    const isCleared = clearDraft();
    setClearFailed(!isCleared);
    if (!isCleared) return;
    setDraft(null);
    setIsUnreadable(false);
    setClearCount(clearCount + 1);
    setScreen("upload");
  }

  function backToDraft() {
    setWaiting(null);
    setScreen("edit");
  }

  const isExported = draft !== null && draft.cv === exportedCv;
  const editStep = isExported ? 3 : 2;

  return (
    <>
      <Header currentStep={screen === "edit" ? editStep : 1} />
      <main
        ref={main}
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-16"
      >
        {screen === "upload" && (
          <>
            <UploadStep onParsed={handleParsed} />
            <SavedCvNotice
              hasDraft={draft !== null}
              isSaved={isSaved}
              isUnreadable={isUnreadable}
              clearFailed={clearFailed}
              onOpen={backToDraft}
              onClear={handleClear}
            />
          </>
        )}
        {screen === "replace" && waiting && (
          <ReplaceStep
            isSaved={isSaved}
            onReplace={() => open(waiting)}
            onKeep={backToDraft}
          />
        )}
        {screen === "edit" && draft && (
          <EditStep
            draft={draft}
            isSaved={isSaved}
            clearFailed={clearFailed}
            onChange={(cv) => update({ ...draft, cv })}
            onDownloaded={setExportedCv}
            onUploadAnother={() => setScreen("upload")}
            onClear={handleClear}
          />
        )}
      </main>
    </>
  );
}

// When the screen changes or is cleared, start at its heading. Not on the
// first load.
function useFocusOnNewScreen(screen: string) {
  const main = useRef<HTMLElement>(null);
  const previous = useRef(screen);
  useEffect(() => {
    if (previous.current === screen) return;
    previous.current = screen;
    window.scrollTo(0, 0);
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, [screen]);
  return main;
}
