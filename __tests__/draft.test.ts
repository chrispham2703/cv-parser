import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { clearDraft, loadDraft, saveDraft, type Draft } from "../lib/draft";
import { allCvs, englishCv } from "./fixtures/cvs";

const KEY = "cv-draft";
const store = new Map<string, string>();

const draft: Draft = {
  version: 1,
  cv: englishCv.expected,
  warnings: [{ path: "experience.0.company", value: "Example Company" }],
  rawText: englishCv.text,
};

beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    removeItem: (key: string) => void store.delete(key),
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

test.each(allCvs)("saves and loads the $label CV", ({ text, expected }) => {
  const saved: Draft = { ...draft, cv: expected, rawText: text };
  expect(saveDraft(saved)).toBe(true);
  expect(loadDraft()).toEqual({ status: "loaded", draft: saved });
});

test("keeps a value that still has an error", () => {
  const cv = structuredClone(englishCv.expected);
  cv.contact.email = "not an email";
  saveDraft({ ...draft, cv });
  expect(loadDraft()).toEqual({ status: "loaded", draft: { ...draft, cv } });
});

test("is empty when nothing was saved", () => {
  expect(loadDraft()).toEqual({ status: "empty" });
});

test.each([
  ["broken JSON", '{"version":1'],
  ["another version", JSON.stringify({ ...draft, version: 2 })],
  ["a missing field", JSON.stringify({ ...draft, rawText: undefined })],
  ["a wrong CV shape", JSON.stringify({ ...draft, cv: {} })],
])("%s is unreadable and is not deleted", (_label, saved) => {
  store.set(KEY, saved);
  expect(loadDraft()).toEqual({ status: "unreadable" });
  expect(store.get(KEY)).toBe(saved);
});

test("clears the saved draft", () => {
  saveDraft(draft);
  expect(clearDraft()).toBe(true);
  expect(store.size).toBe(0);
  expect(loadDraft()).toEqual({ status: "empty" });
});

test("says so when the browser refuses to save, and keeps the old draft", () => {
  saveDraft(draft);
  vi.stubGlobal("localStorage", {
    ...localStorage,
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
  });
  expect(saveDraft({ ...draft, rawText: "new" })).toBe(false);
  expect(loadDraft()).toEqual({ status: "loaded", draft });
});

test("does not crash when the browser blocks storage", () => {
  const blocked = () => {
    throw new DOMException("blocked", "SecurityError");
  };
  vi.stubGlobal("localStorage", {
    getItem: blocked,
    setItem: blocked,
    removeItem: blocked,
  });
  expect(loadDraft()).toEqual({ status: "empty" });
  expect(saveDraft(draft)).toBe(false);
  expect(clearDraft()).toBe(false);
});
