import { copyFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, expect, test } from "vitest";
import { buildPdf } from "../lib/cv-pdf";
import { vietnameseCv } from "./fixtures/cvs";

// In its own file, because the library keeps the fonts it has loaded.
const realFonts = fileURLToPath(new URL("../public/fonts/", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "cv-fonts-"));
const fonts = {
  regular: join(folder, "Inter-Regular.ttf"),
  bold: join(folder, "Inter-Bold.ttf"),
};

afterAll(() => rmSync(folder, { recursive: true }));

test("a font that does not load is an error, and trying again works", async () => {
  copyFileSync(join(realFonts, "Inter-Regular.ttf"), fonts.regular);
  expect(await buildPdf(vietnameseCv.expected, fonts)).toEqual({
    error: "no-font",
  });

  copyFileSync(join(realFonts, "Inter-Bold.ttf"), fonts.bold);
  expect(await buildPdf(vietnameseCv.expected, fonts)).toHaveProperty("pdf");
});
