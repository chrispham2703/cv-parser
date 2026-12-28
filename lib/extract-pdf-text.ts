export const MAX_PDF_BYTES = 5 * 1024 * 1024;

// A blank wider than this is a gap between columns, not a space between words.
const WIDE_GAP = 15;

export type PdfError = "not-pdf" | "too-large" | "no-text" | "unreadable";
export type PdfResult = { text: string } | { error: PdfError };

export async function extractPdfText(file: File): Promise<PdfResult> {
  try {
    // File names and MIME types can be wrong, so look for the PDF header.
    const start = await file.slice(0, 1024).text();
    if (!start.includes("%PDF-")) return { error: "not-pdf" };
    if (file.size > MAX_PDF_BYTES) return { error: "too-large" };

    const text = await readPages(await file.arrayBuffer());
    return text.trim() ? { text } : { error: "no-text" };
  } catch {
    return { error: "unreadable" };
  }
}

async function readPages(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  // In Node (our tests) PDF.js finds its own worker file.
  if (typeof window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();
  }

  const task = pdfjs.getDocument({ data });
  try {
    const pdf = await task.promise;
    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const { items } = await (await pdf.getPage(n)).getTextContent();
      pages.push(
        items
          .map((item) => {
            if (!("str" in item)) return "";
            const isWideGap = !item.str.trim() && item.width > WIDE_GAP;
            return (isWideGap ? "\t" : item.str) + (item.hasEOL ? "\n" : "");
          })
          .join(""),
      );
    }
    return pages.join("\n\n");
  } finally {
    // Stops this file's worker.
    await task.destroy();
  }
}
