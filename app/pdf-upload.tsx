"use client";

import { useState } from "react";
import { extractPdfText } from "@/lib/extract-pdf-text";

export function PdfUpload() {
  const [text, setText] = useState("");

  return (
    <main>
      <input
        type="file"
        accept="application/pdf"
        aria-label="Choose a PDF"
        onChange={async (event) => {
          const file = event.target.files?.[0];
          if (file) setText(await extractPdfText(file));
        }}
      />
      <pre>{text}</pre>
    </main>
  );
}
