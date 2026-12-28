import { expect, test } from "vitest";
import type { Cv } from "../lib/cv-schema";
import { findUnsupported } from "../lib/find-unsupported";
import { allCvs, englishCv, vietnameseCv } from "./fixtures/cvs";

function withContact(contact: Partial<Cv["contact"]>): Cv {
  const cv = englishCv.expected;
  return { ...cv, contact: { ...cv.contact, ...contact } };
}

// The English CV includes a company name split by a line break.
test.each(allCvs)("a correct $label CV has no warnings", ({ text, expected }) => {
  expect(findUnsupported(expected, text)).toEqual([]);
});

test("flags every invented fact with its path", () => {
  const cv = structuredClone(englishCv.expected);
  cv.contact.name = "Jo Invented";
  cv.contact.email = "jo@invented.example";
  cv.contact.phone = "555 999 9999";
  cv.experience[1].company = "Invented Ltd";
  cv.education[0].school = "Invented College";

  expect(findUnsupported(cv, englishCv.text)).toEqual([
    { path: "contact.name", value: "Jo Invented" },
    { path: "contact.email", value: "jo@invented.example" },
    { path: "contact.phone", value: "555 999 9999" },
    { path: "experience.1.company", value: "Invented Ltd" },
    { path: "education.0.school", value: "Invented College" },
  ]);
});

test.each([
  ["example@example.com", "alex.example@example.com"],
  ["hoa@example.com", "nguyen-hoa@example.com"],
  ["hoa@example.com", "hoa@example.com.vn"],
])("flags %j when the CV says %j", (email, inCv) => {
  const text = englishCv.text.replace("alex@example.com", inCv);
  expect(findUnsupported(withContact({ email }), text)).toEqual([
    { path: "contact.email", value: email },
  ]);
});

test("finds an email at the end of a sentence", () => {
  const text = englishCv.text.replace(
    "alex@example.com",
    "Write to alex@example.com.",
  );
  expect(findUnsupported(englishCv.expected, text)).toEqual([]);
});

test("ignores letter case", () => {
  const cv = withContact({ name: "ALEX EXAMPLE", email: "Alex@Example.com" });
  expect(findUnsupported(cv, englishCv.text)).toEqual([]);
});

test("ignores how Vietnamese accents are stored", () => {
  const { text, expected } = vietnameseCv;
  expect(text.normalize("NFD")).not.toBe(text);
  expect(findUnsupported(expected, text.normalize("NFD"))).toEqual([]);
});

test.each([
  "5550100199",
  "555-010-0199",
  "555.010.0199",
  "555 – 010 – 0199",
  "(555)\u00a0010\n0199",
])("phone format %j is not a false alarm", (phone) => {
  expect(findUnsupported(withContact({ phone }), englishCv.text)).toEqual([]);

  // The other way round: the CV itself uses this format.
  const text = englishCv.text.replace("(555) 010-0199", phone);
  expect(findUnsupported(englishCv.expected, text)).toEqual([]);
});

test("flags a phone number with one wrong digit", () => {
  const cv = withContact({ phone: "(555) 010-0198" });
  expect(findUnsupported(cv, englishCv.text)).toEqual([
    { path: "contact.phone", value: "(555) 010-0198" },
  ]);
});

test.each([
  ["missing the last 3 digits", "(555) 010-0"],
  ["missing the last group", "(555) 010"],
  ["missing the first digits", "010-0199"],
])("flags a phone number %s", (_label, phone) => {
  expect(findUnsupported(withContact({ phone }), englishCv.text)).toEqual([
    { path: "contact.phone", value: phone },
  ]);
});

test.each([" | ", " / ", ", ", " - ", "\n"])(
  "flags digits taken from two numbers separated by %j",
  (separator) => {
    const text = englishCv.text.replace(
      "(555) 010-0199",
      `(555) 010-0199${separator}(555) 010-0200`,
    );
    // The end of the first number and the start of the second.
    const phone = "010-0199 555";
    expect(findUnsupported(withContact({ phone }), text)).toEqual([
      { path: "contact.phone", value: phone },
    ]);
  },
);

test.each([
  "(555) 010-0199 | (555) 010-0200",
  "(555) 010-0200 / (555) 010-0199",
  "(555) 010-0200 - (555) 010-0199",
  "(555) 010-0200\n(555) 010-0199",
  "(555) 010-0199 - 12 Example Street",
  "(555) 010-0199\n2019 - 2023",
  "70000\n(555) 010-0199",
])("finds the phone next to other digits in %j", (line) => {
  const text = englishCv.text.replace("(555) 010-0199", line);
  expect(findUnsupported(englishCv.expected, text)).toEqual([]);
});

test.each([
  ["9123 4567", "9123 4567\n2019 - 2023"],
  ["9123 4567", "9123 4567 - 12 Example Street"],
  ["9123 4567", "9123 4567\n9123 4568"],
  ["0900 000 000", "70000 - 0900 000 000"],
  ["0900 000 000", "Example City 70000 (0900 000 000)"],
  ["0900 000 000", "Quan 1. 0900 000 000"],
  ["0900 000 000", "0900 000 000. 2019 - 2023"],
])("finds the phone %j in %j", (phone, line) => {
  const text = englishCv.text.replace("(555) 010-0199", line);
  expect(findUnsupported(withContact({ phone }), text)).toEqual([]);
});

test("accepts two phone numbers in one value when both are complete", () => {
  const phone = "(555) 010-0199 / (555) 010-0200";
  const text = englishCv.text.replace("(555) 010-0199", phone);
  expect(findUnsupported(withContact({ phone }), text)).toEqual([]);
});

test("flags two phone numbers in one value when the second is shortened", () => {
  const phone = "(555) 010-0199 / (555) 010-0";
  const text = englishCv.text.replace(
    "(555) 010-0199",
    "(555) 010-0199 / (555) 010-0200",
  );
  expect(findUnsupported(withContact({ phone }), text)).toEqual([
    { path: "contact.phone", value: phone },
  ]);
});

test("flags a phone number that is too long, without crashing", () => {
  const phone = "1".repeat(7_900);
  expect(findUnsupported(withContact({ phone }), phone)).toContainEqual({
    path: "contact.phone",
    value: phone,
  });
});

test("flags a phone value that has no digits", () => {
  const cv = withContact({ phone: "on request" });
  expect(findUnsupported(cv, englishCv.text)).toHaveLength(1);
});

test("does not match part of a longer word", () => {
  const cv = withContact({ name: "Ada" });
  expect(findUnsupported(cv, `${englishCv.text}\nCanada`)).toEqual([
    { path: "contact.name", value: "Ada" },
  ]);
});

test("handles symbols in a company name", () => {
  const cv = structuredClone(englishCv.expected);
  cv.experience[0].company = "C++ (Tools) Co.";
  const text = `${englishCv.text}\nC++ (Tools) Co.`;
  expect(findUnsupported(cv, text)).toEqual([]);
});
