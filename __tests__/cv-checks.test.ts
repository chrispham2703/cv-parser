import { expect, test } from "vitest";
import {
  countErrors,
  endsBeforeStart,
  isBadEmail,
  moveItem,
  openIssuesNote,
} from "../lib/cv-checks";
import { updateContact, updateEntry } from "../lib/edit-cv";
import { englishCv } from "./fixtures/cvs";

test.each(["hoa@example.com", " alex.example@example.com.vn ", "", "  ", null])(
  "email %j has no error",
  (email) => {
    expect(isBadEmail(email)).toBe(false);
  },
);

test.each(["hoa", "hoa@", "hoa@example", "hoa @example.com", "a@b.com, c@d.com"])(
  "email %j is bad",
  (email) => {
    expect(isBadEmail(email)).toBe(true);
  },
);

// Each format is July 2025: after June 2025 and before August 2025.
test.each([
  "Jul 2025",
  "July 2025",
  "JULY 2025",
  "jul. 2025",
  " Jul  2025 ",
  "07/2025",
  "7/2025",
  "2025-07",
])("reads %j as July 2025", (july) => {
  expect(endsBeforeStart(july, "Jun 2025")).toBe(true);
  expect(endsBeforeStart(july, "Jul 2025")).toBe(false);
  expect(endsBeforeStart("Aug 2025", july)).toBe(true);
  expect(endsBeforeStart("Jul 2025", july)).toBe(false);
});

test.each([
  ["Jul 2025", "2024", true],
  ["2025", "Dec 2024", true],
  ["2025", "2024", true],
  ["Jan 2025", "Dec 2024", true],
  ["Jul 2024", "2024", false],
  ["2024", "Jan 2024", false],
  ["2024", "2024", false],
  ["Dec 2024", "Jan 2025", false],
])("start %j and end %j: error is %j", (start, end, isError) => {
  expect(endsBeforeStart(start, end)).toBe(isError);
});

test.each([
  null,
  "",
  "Present",
  "Hiện tại",
  "Summer 2020",
  "13/2020",
  "00/2020",
  "Ma 2020",
  "01/02/2020",
  "Tháng 7/2020",
  "2019 - 2020",
])("never compares %j", (value) => {
  expect(endsBeforeStart("Jul 2025", value)).toBe(false);
  expect(endsBeforeStart(value, "Jul 1990")).toBe(false);
});

test("moves an item up or down without changing the original list", () => {
  const items = ["a", "b", "c"];
  expect(moveItem(items, 1, -1)).toEqual(["b", "a", "c"]);
  expect(moveItem(items, 1, 1)).toEqual(["a", "c", "b"]);
  expect(items).toEqual(["a", "b", "c"]);
});

test("does not move past either end", () => {
  expect(moveItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
  expect(moveItem(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  expect(moveItem([], 0, 1)).toEqual([]);
});

test("counts a bad email and bad dates in every list", () => {
  const badDates = { start: "2025", end: "2024" };
  let cv = englishCv.expected;
  expect(countErrors(cv)).toBe(0);
  cv = updateContact(cv, { email: "alex@" });
  expect(countErrors(cv)).toBe(1);
  cv = updateEntry(cv, "experience", 1, badDates);
  cv = updateEntry(cv, "education", 0, badDates);
  cv = updateEntry(cv, "projects", 0, badDates);
  expect(countErrors(cv)).toBe(4);
});

test.each([
  [0, 0, null],
  [1, 0, "1 error still needs checking"],
  [0, 1, "1 detail still needs checking"],
  [2, 0, "2 errors still need checking"],
  [1, 1, "1 error and 1 detail still need checking"],
  [1, 2, "1 error and 2 details still need checking"],
])("writes the note for %i errors and %i details", (errors, details, note) => {
  expect(openIssuesNote(errors, details)).toBe(note);
});
