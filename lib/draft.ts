import { z } from "zod";
import { CvSchema } from "./cv-schema";

const DRAFT_KEY = "cv-draft";

const DraftSchema = z.strictObject({
  version: z.literal(1),
  cv: CvSchema,
  warnings: z.array(z.strictObject({ path: z.string(), value: z.string() })),
  rawText: z.string(),
});

export type Draft = z.infer<typeof DraftSchema>;
// What the parser gives us, before it is saved.
export type ParsedCv = Omit<Draft, "version">;
export type LoadResult =
  | { status: "loaded"; draft: Draft }
  | { status: "empty" }
  | { status: "unreadable" };

export function loadDraft(): LoadResult {
  let saved: string | null;
  try {
    saved = localStorage.getItem(DRAFT_KEY);
  } catch {
    // The browser blocks storage, so nothing can have been saved.
    return { status: "empty" };
  }
  if (saved === null) return { status: "empty" };

  try {
    return { status: "loaded", draft: DraftSchema.parse(JSON.parse(saved)) };
  } catch {
    return { status: "unreadable" };
  }
}

// Returns false if the browser refuses, for example when storage is full.
export function saveDraft(draft: Draft): boolean {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

// Returns false if the browser refuses, so we never claim data is gone.
export function clearDraft(): boolean {
  try {
    localStorage.removeItem(DRAFT_KEY);
    return true;
  } catch {
    return false;
  }
}
