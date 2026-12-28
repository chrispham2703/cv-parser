import { countErrors, openIssuesNote } from "@/lib/cv-checks";
import type { Cv } from "@/lib/cv-schema";
import type { Draft } from "@/lib/draft";
import { countOpenWarnings } from "@/lib/edit-cv";
import { ConfirmButton } from "./confirm-button";
import { ContactSection } from "./contact-section";
import { DownloadButton } from "./download-button";
import { EntrySection } from "./entry-section";
import { ListField, TextField } from "./field";
import { RawText } from "./raw-text";
import { SaveBar } from "./save-status";
import { Section, SectionNav } from "./section";

export function EditStep({
  draft,
  isSaved,
  clearFailed,
  onChange,
  onDownloaded,
  onUploadAnother,
  onClear,
}: {
  draft: Draft;
  isSaved: boolean;
  clearFailed: boolean;
  onChange: (cv: Cv) => void;
  onDownloaded: (cv: Cv) => void;
  onUploadAnother: () => void;
  onClear: () => void;
}) {
  const { cv, warnings, rawText } = draft;
  const note = openIssuesNote(
    countErrors(cv),
    countOpenWarnings(cv, warnings),
  );
  const editor = { cv, warnings, onChange };

  return (
    <>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            tabIndex={-1}
            className="text-3xl leading-tight outline-none sm:text-4xl"
          >
            Review your CV
          </h1>
          <p className="mt-3 text-lg text-muted">
            Compare it with your PDF and fix what is wrong.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadAnother}
          className="btn bg-secondary text-white hover:bg-ink"
        >
          Upload another CV
        </button>
      </div>

      <div className="mt-6">
        <SaveBar isSaved={isSaved}>
          <DownloadButton cv={cv} note={note} onDownloaded={onDownloaded} />
        </SaveBar>
        <div className="mt-6 grid gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
          <SectionNav />
          <div className="flex min-w-0 flex-col gap-6">
            <ContactSection {...editor} />
            <Section title="Summary">
              <TextField
                id="summary"
                label="About you"
                multiline
                value={cv.summary}
                onChange={(summary) => onChange({ ...cv, summary })}
              />
            </Section>
            <EntrySection list="experience" {...editor} />
            <EntrySection list="education" {...editor} />
            <Section title="Skills">
              <ListField
                id="skills"
                label="Your skills"
                items={cv.skills}
                onChange={(skills) => onChange({ ...cv, skills })}
              />
            </Section>
            <EntrySection list="projects" {...editor} />
            <RawText text={rawText} />

            <div className="flex flex-col items-start gap-4 border-t border-line pt-6">
              <p className="text-sm leading-6 text-muted">
                Your CV is saved only in this browser. Anyone who uses this
                browser can open it.
              </p>
              <ConfirmButton
                label="Clear saved data"
                question="Delete your saved CV and all edits?"
                confirmLabel="Yes, delete"
                onConfirm={onClear}
              />
              {clearFailed && (
                <p role="alert" className="text-danger">
                  Your browser refused to clear the data.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
