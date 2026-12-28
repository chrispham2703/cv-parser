import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { buildPdf } from "../lib/cv-pdf";
import type { Cv } from "../lib/cv-schema";
import { addEntry, updateContact, updateEntry } from "../lib/edit-cv";
import { extractPdfText } from "../lib/extract-pdf-text";
import { allCvs, englishCv, vietnameseCv } from "./fixtures/cvs";

const fontPath = (name: string) =>
  fileURLToPath(new URL(`../public/fonts/${name}`, import.meta.url));
const fonts = {
  regular: fontPath("Inter-Regular.ttf"),
  bold: fontPath("Inter-Bold.ttf"),
};

// Builds the PDF, then reads it with the same code that reads uploads.
async function exportAndRead(cv: Cv): Promise<string> {
  const built = await buildPdf(cv, fonts);
  if ("error" in built) throw new Error(`Not built: ${built.error}`);
  const read = await extractPdfText(new File([built.pdf], "cv.pdf"));
  if ("error" in read) throw new Error(`Not read: ${read.error}`);
  return read.text;
}

// Lines can break anywhere in the PDF, so compare without white space.
const squash = (text: string) => text.replace(/\s/g, "");

function allTexts(value: unknown): string[] {
  if (typeof value === "string") return [value];
  return Object.values(value ?? {}).flatMap(allTexts);
}

test("the Vietnamese name can be read back", async () => {
  expect(await exportAndRead(vietnameseCv.expected)).toContain("Nguyễn Thị Hoa");
});

test("prints the Vietnamese CV in order, and nothing else", async () => {
  const text = await exportAndRead(vietnameseCv.expected);
  expect(squash(text)).toBe(
    squash(`Nguyễn Thị Hoa
      Kỹ sư phần mềm
      hoa@example.com | 0900 000 000
      Experience
      Lập trình viên
      Công ty Ví Dụ | 2023 – 2025
      • Xây dựng trang web bán hàng
      Education
      Kỹ sư Công nghệ thông tin
      Trường Đại học Ví Dụ | 2019 – 2023
      Skills
      React, Node.js`),
  );
});

test.each(allCvs)("prints every field of the $label CV", async ({ expected }) => {
  const text = squash(await exportAndRead(expected));
  for (const value of allTexts(expected)) expect(text).toContain(squash(value));
});

test("puts links and notes on one line", async () => {
  expect(await exportAndRead(englishCv.expected)).toMatch(
    /^https:\/\/example\.com\/alex\s+\|\s+Full work rights in Exampleland$/m,
  );
});

test("adds nothing where a line with | wraps", async () => {
  const { contact } = englishCv.expected;
  // Each length makes the line wrap at another place.
  for (let length = 1; length <= 40; length++) {
    const links = [
      "linkedin.com/in/alex-example",
      "github.com/alex-example",
      "alexexample.dev",
      `https://example.com/${"p".repeat(length)}`,
    ];
    const text = await exportAndRead({
      ...englishCv.expected,
      contact: { ...contact, links },
    });
    const line = [...links, ...contact.notes].join("|");
    expect(squash(text)).toContain(squash(`${line}Summary`));
  }
});

test("prints the edited value, not the old one", async () => {
  const edited = updateEntry(englishCv.expected, "experience", 0, {
    company: "Corrected Company",
  });
  const text = await exportAndRead(edited);
  expect(text).toContain("Corrected Company");
  expect(text).not.toContain("Example Company");
});

test("a long CV loses nothing and keeps headings and bullets with their text", async () => {
  const link = `https://example.com/${"averylongaddress/".repeat(12)}end`;
  const details = (job: number) =>
    Array.from({ length: 6 }, (_, i) => `Item ${job}.${i}. ${"Xây dựng trang web bán hàng ".repeat((i % 3) * 3 + 1)}`);
  // One item is longer than a whole page.
  const giant = `${"một hai ba bốn ".repeat(500)}hết`;

  // A taller summary moves every page break to another place.
  for (let lines = 1; lines <= 12; lines++) {
    const cv: Cv = {
      ...englishCv.expected,
      summary: Array(lines).fill("Summary line").join("\n"),
      experience: Array.from({ length: 8 }, (_, job) => ({
        title: `Title ${job}`,
        company: `Company ${job}`,
        start: "2021",
        end: "2022",
        details: job === 7 ? [giant] : details(job),
      })),
    };
    cv.contact = { ...cv.contact, links: [link] };

    const text = await exportAndRead(cv);
    for (const value of allTexts(cv)) expect(squash(text)).toContain(squash(value));
    expect(text.match(/Item \d\.\d\./g)).toHaveLength(42);

    const pages = text.split("\n\n");
    expect(pages.length).toBeGreaterThan(3);
    for (const page of pages.slice(0, -1)) {
      expect(page.trim()).not.toMatch(
        /(•|Experience|Education|Skills|Projects|Title \d|Company \d.*|Developer|Science|Box)$/,
      );
    }
  }
});

const longText = "Senior engineer for web platforms and tools ";
test.each([
  { label: "short lines", title: "Developer", company: "Example Company", detail: "Fixed bugs" },
  { label: "a long title", title: longText.repeat(3), company: "Example Company", detail: "Fixed bugs" },
  { label: "a long company", title: "Developer", company: longText.repeat(4), detail: "Fixed bugs" },
  { label: "all lines long", title: longText.repeat(3), company: longText.repeat(4), detail: `${longText.repeat(4)}end` },
])("no heading or title ends a page, with $label", async ({ title, company, detail }) => {
  const job = { title, company, start: null, end: null, details: [detail] };
  // Without a headline, one page break falls inside the space under a heading.
  const contact = { ...englishCv.expected.contact, headline: null };
  // Each summary moves the page break to another line.
  for (let lines = 5; lines <= 47; lines++) {
    const text = await exportAndRead({
      ...englishCv.expected,
      contact,
      summary: Array(lines).fill("Summary line").join("\n"),
      experience: [job],
    });
    const lastTexts = ["Experience", "Education", "Skills", "Projects", title, "BSc Computer Science", "Recipe Box"];
    for (const page of text.split("\n\n").slice(0, -1)) {
      const isAlone = lastTexts.some((last) => squash(page).endsWith(squash(last)));
      expect(isAlone, `${lines} summary lines`).toBe(false);
    }
  }
});

test("accepts every Vietnamese letter", async () => {
  const vowels = "aăâeêioôơuưy";
  const tones = ["", "\u0300", "\u0301", "\u0303", "\u0309", "\u0323"];
  const lower = [...vowels].flatMap((v) => tones.map((t) => (v + t).normalize("NFC"))).join("") + "đ";
  const letters = lower + lower.toUpperCase();
  const text = await exportAndRead(updateContact(vietnameseCv.expected, { headline: letters }));
  expect(squash(text)).toContain(letters);
});

test("names each letter the font can't show, once", async () => {
  const cv = updateContact(vietnameseCv.expected, { headline: "你 😀 你 Hoa" });
  expect(await buildPdf(cv, fonts)).toEqual({
    error: "missing-letters",
    letters: ["你", "😀"],
  });
});

test("an empty CV is not printed", async () => {
  const empty = {
    contact: { name: " ", headline: null, email: null, phone: null, location: null, links: [""], notes: [] },
    summary: null,
    experience: [],
    education: [],
    skills: [],
    projects: [],
  };
  expect(await buildPdf(addEntry(empty, "experience"), fonts)).toEqual({ error: "empty" });
});
