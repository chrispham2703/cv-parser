import { z } from "zod";

const EmailSchema = z.email();

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

// An empty email is allowed.
export function isBadEmail(value: string | null): boolean {
  const email = value?.trim();
  return Boolean(email) && !EmailSchema.safeParse(email).success;
}

// True only when the end is certainly before the start. Dates we can't read,
// and "Present", are never an error.
export function endsBeforeStart(
  start: string | null,
  end: string | null,
): boolean {
  const from = monthRange(start);
  const to = monthRange(end);
  return from !== null && to !== null && to.last < from.first;
}

// Moves one item up (-1) or down (1). At either end, nothing changes.
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (!(index in items) || !(target in items)) return items;
  const moved = [...items];
  [moved[index], moved[target]] = [moved[target], moved[index]];
  return moved;
}

// Months are counted from year 0, so they can be compared as numbers.
function monthRange(value: string | null) {
  const text = value?.trim().toLowerCase() ?? "";

  const yearOnly = text.match(/^(\d{4})$/);
  if (yearOnly) {
    const january = Number(yearOnly[1]) * 12;
    return { first: january, last: january + 11 };
  }

  // "2025-07" is read as "07/2025".
  const month = text
    .replace(/^(\d{4})-(\d{2})$/, "$2/$1")
    .match(/^(?:(\d{1,2})\/|([a-z]{3,})\.?\s+)(\d{4})$/);
  if (!month) return null;

  const [, number, name, year] = month;
  const index = number
    ? Number(number) - 1
    : MONTHS.findIndex((full) => full.startsWith(name));
  if (index < 0 || index > 11) return null;

  const only = Number(year) * 12 + index;
  return { first: only, last: only };
}
