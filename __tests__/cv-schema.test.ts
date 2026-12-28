import { expect, test } from "vitest";
import { CvSchema } from "../lib/cv-schema";
import { allCvs, studentCv } from "./fixtures/cvs";

test.each(allCvs)("accepts the $label CV", ({ expected }) => {
  expect(CvSchema.parse(expected)).toEqual(expected);
});

test("accepts a CV with every section empty", () => {
  const empty = {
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
  expect(CvSchema.safeParse(empty).success).toBe(true);
});

test("rejects a missing key", () => {
  const cv: Record<string, unknown> = { ...studentCv.expected };
  delete cv.skills;
  expect(CvSchema.safeParse(cv).success).toBe(false);
});

test("rejects an extra key", () => {
  const cv = { ...studentCv.expected, hobbies: [] };
  expect(CvSchema.safeParse(cv).success).toBe(false);
});
