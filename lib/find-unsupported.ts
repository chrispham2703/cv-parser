import type { Cv } from "./cv-schema";

export type Warning = { path: string; value: string };

// A complete email address. A full stop that ends a sentence is left out.
const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)+/gu;

// Real numbers have at most 15 digits. A very long one would crash the regex.
const MAX_PHONE_DIGITS = 20;

// Lists key facts in the parsed CV that do not appear in the raw text.
export function findUnsupported(cv: Cv, rawText: string): Warning[] {
  const source = normalize(rawText);
  const sourceEmails: string[] = source.match(EMAIL) ?? [];

  const hasText = (value: string) => containsWords(source, normalize(value));
  const hasEmail = (value: string) => sourceEmails.includes(normalize(value));
  const hasPhone = (value: string) => {
    // One value can hold several numbers, like "0900 000 000 / 0911 111 111".
    const numbers = value
      .split(/[/,;|]/)
      .map((part) => part.replace(/\D/g, ""))
      .filter(Boolean);
    return numbers.length
      ? numbers.every(
          (digits) =>
            digits.length <= MAX_PHONE_DIGITS && containsPhone(rawText, digits),
        )
      : hasText(value);
  };

  const warnings: Warning[] = [];
  const check = (
    path: string,
    value: string | null,
    isInSource: (value: string) => boolean,
  ) => {
    if (value?.trim() && !isInSource(value)) warnings.push({ path, value });
  };

  check("contact.name", cv.contact.name, hasText);
  check("contact.email", cv.contact.email, hasEmail);
  check("contact.phone", cv.contact.phone, hasPhone);
  cv.experience.forEach((job, i) =>
    check(`experience.${i}.company`, job.company, hasText),
  );
  cv.education.forEach((item, i) =>
    check(`education.${i}.school`, item.school, hasText),
  );
  return warnings;
}

function normalize(text: string) {
  return text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
}

// Finds the digits with any spacing, dots, brackets or dashes between them,
// but not as part of a longer number.
function containsPhone(rawText: string, digits: string) {
  return new RegExp(
    "(?<!\\d\\)?[ \\u00a0.\\p{Pd}]?)" +
      digits.split("").join("[\\s.()\\p{Pd}]*") +
      "(?![ \\u00a0.\\p{Pd}]?\\(?\\d)",
    "u",
  ).test(rawText);
}

// Whole words only, so an invented "Ada" is not found inside "Canada".
function containsWords(source: string, value: string) {
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`,
    "u",
  ).test(source);
}
