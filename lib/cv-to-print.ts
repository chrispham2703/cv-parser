import type { Cv } from "./cv-schema";

// Returns the CV without blank lines, extra spaces and empty entries.
export function cleanCv(cv: Cv): Cv {
  const { contact } = cv;
  return {
    contact: {
      name: cleanText(contact.name),
      headline: cleanText(contact.headline),
      email: cleanText(contact.email),
      phone: cleanText(contact.phone),
      location: cleanText(contact.location),
      links: cleanList(contact.links),
      notes: cleanList(contact.notes),
    },
    summary: cleanText(cv.summary),
    experience: cv.experience
      .map((job) => ({
        ...cleanDatesAndDetails(job),
        title: cleanText(job.title),
        company: cleanText(job.company),
      }))
      .filter(hasContent),
    education: cv.education
      .map((item) => ({
        ...cleanDatesAndDetails(item),
        degree: cleanText(item.degree),
        school: cleanText(item.school),
      }))
      .filter(hasContent),
    skills: cleanList(cv.skills),
    projects: cv.projects
      .map((project) => ({
        ...cleanDatesAndDetails(project),
        name: cleanText(project.name),
        link: cleanText(project.link),
      }))
      .filter(hasContent),
  };
}

// True if any text is left in the value, at any depth.
export function hasContent(value: unknown): boolean {
  if (typeof value === "string") return value !== "";
  if (value === null || typeof value !== "object") return false;
  return Object.values(value).some(hasContent);
}

// "Nguyễn Thị Hoa - CV.pdf", without characters that file systems refuse.
export function pdfFileName(name: string | null): string {
  const safeName = cleanText((name ?? "").replace(/[\\/:*?"<>|\n]/g, " "));
  return safeName ? `${safeName} - CV.pdf` : "CV.pdf";
}

function cleanDatesAndDetails(entry: {
  start: string | null;
  end: string | null;
  details: string[];
}) {
  return {
    start: cleanText(entry.start),
    end: cleanText(entry.end),
    details: cleanList(entry.details),
  };
}

function cleanList(items: string[]): string[] {
  return items.map(cleanText).filter((item) => item !== null);
}

function cleanText(text: string | null): string | null {
  const lines = (text ?? "")
    // One code per letter: "e" followed by a separate accent becomes "é".
    .normalize("NFC")
    .split("\n")
    .map((line) =>
      line
        .replace(/\s+/g, " ")
        // Invisible characters, often pasted by accident.
        .replace(/[\p{Cc}\p{Cf}\uFE0F]/gu, "")
        .trim(),
    );
  return lines.filter((line) => line !== "").join("\n") || null;
}
