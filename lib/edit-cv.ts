import { moveItem } from "./cv-checks";
import type { Cv } from "./cv-schema";
import type { Warning } from "./find-unsupported";

// Every function here returns a new CV and never changes the one it is given.

export type ListName = "experience" | "education" | "projects";
type Entry = Cv[ListName][number];
// Any field of a job, a school or a project.
export type EntryFields = Partial<
  Cv["experience"][number] & Cv["education"][number] & Cv["projects"][number]
>;

const DATES_AND_DETAILS = { start: null, end: null, details: [] };
const EMPTY_ENTRIES: { [List in ListName]: Cv[List][number] } = {
  experience: { company: null, title: null, ...DATES_AND_DETAILS },
  education: { school: null, degree: null, ...DATES_AND_DETAILS },
  projects: { name: null, link: null, ...DATES_AND_DETAILS },
};

export function addEntry(cv: Cv, list: ListName): Cv {
  return { ...cv, [list]: [...cv[list], EMPTY_ENTRIES[list]] };
}

export function removeEntry(cv: Cv, list: ListName, index: number): Cv {
  return { ...cv, [list]: cv[list].filter((_, i) => i !== index) };
}

export function moveEntry(
  cv: Cv,
  list: ListName,
  index: number,
  step: -1 | 1,
): Cv {
  return { ...cv, [list]: moveItem<Entry>(cv[list], index, step) };
}

export function updateEntry(
  cv: Cv,
  list: ListName,
  index: number,
  changes: EntryFields,
): Cv {
  return {
    ...cv,
    [list]: cv[list].map((entry, i) =>
      i === index ? { ...entry, ...changes } : entry,
    ),
  };
}

export function updateContact(cv: Cv, changes: Partial<Cv["contact"]>): Cv {
  return { ...cv, contact: { ...cv.contact, ...changes } };
}

// A list is edited as text, one item per line. Blank lines stay, so that
// pressing Enter works while typing.
export function textToList(text: string): string[] {
  return text === "" ? [] : text.split("\n");
}

export function listToText(items: string[]): string {
  return items.join("\n");
}

// A warning belongs to a field with the same name and value, not to a
// position. So it follows an entry that moves, and goes away after an edit.
export function hasWarning(
  warnings: Warning[],
  field: string,
  value: string | null,
): boolean {
  return warnings.some(
    (warning) => fieldOf(warning) === field && warning.value === value,
  );
}

// Counts the fields that are marked with a warning.
export function countOpenWarnings(cv: Cv, warnings: Warning[]): number {
  const { name, email, phone } = cv.contact;
  const marked = (field: string, values: (string | null)[]) =>
    values.filter((value) => hasWarning(warnings, field, value)).length;
  return (
    marked("name", [name]) +
    marked("email", [email]) +
    marked("phone", [phone]) +
    marked("company", cv.experience.map((job) => job.company)) +
    marked("school", cv.education.map((item) => item.school))
  );
}

// "experience.0.company" is about the field "company".
function fieldOf(warning: Warning) {
  return warning.path.split(".").at(-1) ?? "";
}
