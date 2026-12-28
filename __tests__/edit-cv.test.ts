import { afterEach, beforeEach, expect, test } from "vitest";
import { CvSchema } from "../lib/cv-schema";
import {
  addEntry,
  countOpenWarnings,
  hasWarning,
  listToText,
  moveEntry,
  removeEntry,
  textToList,
  updateContact,
  updateEntry,
  type ListName,
} from "../lib/edit-cv";
import { englishCv } from "./fixtures/cvs";

const cv = englishCv.expected;
const lists: ListName[] = ["experience", "education", "projects"];
let before: string;

// No function may change the CV it is given.
beforeEach(() => {
  before = JSON.stringify(cv);
});
afterEach(() => {
  expect(JSON.stringify(cv)).toBe(before);
});

test.each(lists)("adds an empty entry at the end of %s", (list) => {
  const next = addEntry(cv, list);
  expect(next[list]).toHaveLength(cv[list].length + 1);
  expect(next[list].slice(0, -1)).toEqual(cv[list]);
  expect(next[list].at(-1)).toMatchObject({ start: null, end: null, details: [] });
  // A shape the schema rejects could not be loaded again.
  expect(CvSchema.safeParse(next).success).toBe(true);
});

test("removes only the chosen entry", () => {
  const next = removeEntry(cv, "experience", 0);
  expect(next).toEqual({ ...cv, experience: [cv.experience[1]] });
});

test("moves an entry, and not past either end", () => {
  const [first, second] = cv.experience;
  expect(moveEntry(cv, "experience", 1, -1).experience).toEqual([second, first]);
  expect(moveEntry(cv, "experience", 0, 1).experience).toEqual([second, first]);
  expect(moveEntry(cv, "experience", 0, -1)).toEqual(cv);
  expect(moveEntry(cv, "experience", 1, 1)).toEqual(cv);
});

test("updates one field of one entry", () => {
  const next = updateEntry(cv, "experience", 1, { company: "New Name" });
  expect(next).toEqual({
    ...cv,
    experience: [cv.experience[0], { ...cv.experience[1], company: "New Name" }],
  });
});

test("updates one contact field", () => {
  expect(updateContact(cv, { phone: null })).toEqual({
    ...cv,
    contact: { ...cv.contact, phone: null },
  });
});

test.each([
  ["", []],
  ["React", ["React"]],
  ["React\nCSS", ["React", "CSS"]],
  ["React\n", ["React", ""]],
])("reads the text %j as a list and back", (text, items) => {
  expect(textToList(text)).toEqual(items);
  expect(listToText(items)).toBe(text);
});

const warnings = [
  { path: "contact.email", value: "alex@example.com" },
  { path: "experience.0.company", value: "Example Company" },
  { path: "education.0.school", value: "Example University" },
];

test("matches a warning by field and value", () => {
  expect(hasWarning(warnings, "company", "Example Company")).toBe(true);
  expect(hasWarning(warnings, "company", "Another Company")).toBe(false);
  expect(hasWarning(warnings, "school", "Example Company")).toBe(false);
  expect(hasWarning(warnings, "company", null)).toBe(false);
});

test("counts only warnings whose value is still in the CV", () => {
  expect(countOpenWarnings(cv, warnings)).toBe(3);
  expect(countOpenWarnings(moveEntry(cv, "experience", 0, 1), warnings)).toBe(3);
  expect(countOpenWarnings(removeEntry(cv, "experience", 0), warnings)).toBe(2);
  expect(countOpenWarnings(updateContact(cv, { email: "a" }), warnings)).toBe(2);
});

test("counts marked fields when two entries share a flagged value", () => {
  const twice = [
    { path: "experience.0.company", value: "Fake Co" },
    { path: "experience.1.company", value: "Fake Co" },
  ];
  const first = updateEntry(cv, "experience", 0, { company: "Fake Co" });
  const both = updateEntry(first, "experience", 1, { company: "Fake Co" });
  expect(countOpenWarnings(both, twice)).toBe(2);
  expect(countOpenWarnings(first, twice)).toBe(1);
});
