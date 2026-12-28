import { expect, test } from "vitest";
import type { Cv } from "../lib/cv-schema";
import { cleanCv, hasContent, pdfFileName } from "../lib/cv-to-print";
import { addEntry, updateContact, updateEntry } from "../lib/edit-cv";
import { allCvs, englishCv } from "./fixtures/cvs";

const cv = englishCv.expected;
const emptyCv: Cv = {
  contact: {
    name: null,
    headline: null,
    email: null,
    phone: null,
    location: null,
    links: [],
    notes: [],
  },
  summary: null,
  experience: [],
  education: [],
  skills: [],
  projects: [],
};

test.each(allCvs)("leaves a clean $label CV as it is", ({ expected }) => {
  expect(cleanCv(expected)).toEqual(expected);
});

test("skips blank lines and outer spaces", () => {
  const messy = {
    ...cv,
    contact: { ...cv.contact, phone: "   ", links: ["", " a.example ", "  "] },
    summary: " First line \n\n  \nSecond line\n",
    skills: ["React", "", "  CSS"],
  };
  const clean = cleanCv(messy);
  expect(clean.contact.phone).toBeNull();
  expect(clean.contact.links).toEqual(["a.example"]);
  expect(clean.summary).toBe("First line\nSecond line");
  expect(clean.skills).toEqual(["React", "CSS"]);
});

test.each(["experience", "education", "projects"] as const)(
  "drops an entry in %s with nothing in it",
  (list) => {
    const withEmpty = addEntry(cv, list);
    const last = cv[list].length;
    const withBlanks = updateEntry(withEmpty, list, last, {
      start: " ",
      details: ["", " "],
    });
    expect(cleanCv(withEmpty)).toEqual(cv);
    expect(cleanCv(withBlanks)).toEqual(cv);
  },
);

test("keeps an entry that has only one detail", () => {
  const next = updateEntry(addEntry(cv, "projects"), "projects", 1, {
    details: ["Only this"],
  });
  expect(cleanCv(next).projects).toHaveLength(2);
});

test("joins separate accents and drops invisible characters", () => {
  const name = `\u200B${"Nguyễn Thị Hoa".normalize("NFD")}\t`;
  expect(cleanCv(updateContact(cv, { name })).contact.name).toBe(
    "Nguyễn Thị Hoa",
  );
});

test("knows when nothing is left to print", () => {
  expect(hasContent(cleanCv(emptyCv))).toBe(false);
  expect(hasContent(cleanCv({ ...addEntry(emptyCv, "projects"), skills: [" "] }))).toBe(false);
  expect(hasContent(cleanCv({ ...emptyCv, skills: ["React"] }))).toBe(true);
});

test.each([
  ["Nguyễn Thị Hoa", "Nguyễn Thị Hoa - CV.pdf"],
  ['Alex / "Al": Example?', "Alex Al Example - CV.pdf"],
  ["Alex\nExample", "Alex Example - CV.pdf"],
  ["  ", "CV.pdf"],
  ["???", "CV.pdf"],
  [null, "CV.pdf"],
])("names the file for %j", (name, fileName) => {
  expect(pdfFileName(name)).toBe(fileName);
});
