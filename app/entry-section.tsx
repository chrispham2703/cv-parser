"use client";

import { useEffect, useRef, useState } from "react";
import type { Cv } from "@/lib/cv-schema";
import {
  addEntry,
  moveEntry,
  removeEntry,
  updateEntry,
  type EntryFields,
  type ListName,
} from "@/lib/edit-cv";
import type { Warning } from "@/lib/find-unsupported";
import { EntryForm, type EntryLabels } from "./entry-form";
import { Section, type SectionTitle } from "./section";

// What differs between the three lists. Everything else is shared.
const LISTS: Record<ListName, EntryLabels & { heading: SectionTitle }> = {
  experience: {
    heading: "Experience",
    noun: "Job",
    title: ["title", "Job title"],
    subtitle: ["company", "Company"],
  },
  education: {
    heading: "Education",
    noun: "Education",
    title: ["degree", "Degree"],
    subtitle: ["school", "School"],
  },
  projects: {
    heading: "Projects",
    noun: "Project",
    title: ["name", "Project name"],
    subtitle: ["link", "Link"],
  },
};

export function EntrySection({
  cv,
  list,
  warnings,
  onChange,
}: {
  cv: Cv;
  list: ListName;
  warnings: Warning[];
  onChange: (cv: Cv) => void;
}) {
  const labels = LISTS[list];
  const entries: EntryFields[] = cv[list];
  const [message, setMessage] = useState("");
  // Entries have no id, so their key is their position. A new version after
  // each change closes an open "Remove?" before it can move to another entry.
  const [version, setVersion] = useState(0);
  const nextFocus = useRef<string | null>(null);

  // After adding, moving or removing, focus the control that makes sense next.
  useEffect(() => {
    if (nextFocus.current === null) return;
    document.getElementById(nextFocus.current)?.focus();
    nextFocus.current = null;
  });

  function change(next: Cv, focusId: string, announcement: string) {
    nextFocus.current = focusId;
    setMessage(announcement);
    setVersion(version + 1);
    onChange(next);
  }

  return (
    <Section title={labels.heading}>
      {entries.length === 0 && (
        <p className="mb-5 text-muted">Nothing here yet.</p>
      )}
      <div className="divide-y divide-line">
        {entries.map((entry, i) => {
          const name = entry[labels.title[0]] || `${labels.noun} ${i + 1}`;
          return (
            <EntryForm
              key={`${version}-${i}`}
              id={`${list}-${i}`}
              name={name}
              labels={labels}
              entry={entry}
              warnings={warnings}
              isFirst={i === 0}
              isLast={i === entries.length - 1}
              onChange={(changes) =>
                onChange(updateEntry(cv, list, i, changes))
              }
              onMove={(step) =>
                change(
                  moveEntry(cv, list, i, step),
                  `${list}-${i + step}-${step === -1 ? "up" : "down"}`,
                  `${name} is now ${i + step + 1} of ${entries.length}.`,
                )
              }
              onRemove={() =>
                change(
                  removeEntry(cv, list, i),
                  `${list}-add`,
                  `${name} was removed.`,
                )
              }
            />
          );
        })}
      </div>
      <button
        type="button"
        id={`${list}-add`}
        onClick={() =>
          change(
            addEntry(cv, list),
            `${list}-${entries.length}-title`,
            `New ${labels.noun.toLowerCase()} added.`,
          )
        }
        className="btn mt-6 w-full border border-field bg-card hover:border-ink sm:w-auto"
      >
        Add {labels.noun.toLowerCase()}
      </button>
      <p role="status" className="sr-only">
        {message}
      </p>
    </Section>
  );
}
