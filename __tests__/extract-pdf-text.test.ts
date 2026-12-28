import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { extractPdfText, MAX_PDF_BYTES } from "../lib/extract-pdf-text";

function fixture(name: string) {
  const bytes = readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
  return new File([bytes], name, { type: "application/pdf" });
}

function paddedPdf(size: number) {
  const header = "%PDF-1.4\n";
  return new File([header, new Uint8Array(size - header.length)], "cv.pdf");
}

async function readText(name: string) {
  const result = await extractPdfText(fixture(name));
  if ("error" in result) throw new Error(`Unexpected error: ${result.error}`);
  return result.text;
}

test("a text file renamed to .pdf is not-pdf", async () => {
  const file = new File(["just some text"], "cv.pdf", {
    type: "application/pdf",
  });
  expect(await extractPdfText(file)).toEqual({ error: "not-pdf" });
});

test("a PDF one byte over 5 MB is too-large", async () => {
  expect(await extractPdfText(paddedPdf(MAX_PDF_BYTES + 1))).toEqual({
    error: "too-large",
  });
});

test("exactly 5 MB passes the size check", async () => {
  // The padding is not a real document, so it gets past the size check
  // and then fails to open.
  expect(await extractPdfText(paddedPdf(MAX_PDF_BYTES))).toEqual({
    error: "unreadable",
  });
});

test("a blank PDF is no-text", async () => {
  expect(await extractPdfText(fixture("blank.pdf"))).toEqual({
    error: "no-text",
  });
});

test("a damaged PDF is unreadable", async () => {
  const file = new File(["%PDF-1.4\nnot really a document"], "cv.pdf");
  expect(await extractPdfText(file)).toEqual({ error: "unreadable" });
});

test("a two-page CV returns its text in page order", async () => {
  const text = await readText("fake-cv.pdf");
  expect(text).toMatch(/^Alex Example\n/);
  expect(text).toContain("Wrote automated tests\n\nEducation\n");
  expect(text).toMatch(/JavaScript, TypeScript, React, CSS$/);
});

test("Vietnamese text is read correctly", async () => {
  const text = await readText("fake-cv-vietnamese.pdf");
  expect(text).toContain("Nguyễn Thị Hoa");
  expect(text).toContain("Kỹ sư phần mềm");
  expect(text).toContain("Trường Đại học Ví Dụ");
});

test("a wide gap between two columns becomes a tab", async () => {
  expect(await readText("fake-cv-two-columns.pdf")).toBe(
    [
      "Alex Example",
      "Contact\tExperience",
      "alex@example.com\tWeb Developer, Example Company",
      "(555) 010-0199\tJan 2023 - Present",
      "Skills\tBuilt pages with React",
      "JavaScript\tEducation",
      "TypeScript\tBSc Computer Science, Example University",
    ].join("\n"),
  );
});

test.each(["fake-cv.pdf", "fake-cv-vietnamese.pdf"])(
  "single-column text in %s has no tabs",
  async (name) => {
    expect(await readText(name)).not.toContain("\t");
  },
);
