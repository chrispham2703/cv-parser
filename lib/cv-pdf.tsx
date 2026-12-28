import { Document, Font, Page, pdf, StyleSheet, Text } from "@react-pdf/renderer";
import type { Cv } from "./cv-schema";
import { cleanCv, hasContent } from "./cv-to-print";

// Where to find the two font files: a URL in the browser, a path in tests.
export type FontFiles = { regular: string; bold: string };

export type BuildResult =
  | { pdf: Blob }
  | { error: "empty" | "no-font" }
  | { error: "missing-letters"; letters: string[] };

const REGULAR = { fontFamily: "Inter", fontWeight: 400 } as const;
const BOLD = { fontFamily: "Inter", fontWeight: 700 } as const;

export async function buildPdf(cv: Cv, fonts: FontFiles): Promise<BuildResult> {
  const clean = cleanCv(cv);
  if (!hasContent(clean)) return { error: "empty" };

  try {
    await loadFonts(fonts);
  } catch {
    return { error: "no-font" };
  }

  // The library prints a letter the font lacks as a wrong one, so check first.
  const letters = findMissingLetters(clean);
  if (letters.length > 0) return { error: "missing-letters", letters };

  return { pdf: await pdf(<CvDocument cv={clean} />).toBlob() };
}

async function loadFonts({ regular, bold }: FontFiles) {
  if (!Font.getRegisteredFontFamilies().includes("Inter")) {
    Font.register({
      family: "Inter",
      fonts: [
        { src: regular, fontWeight: 400 },
        { src: bold, fontWeight: 700 },
      ],
    });
    // By default the library adds hyphens. Instead, only break what is too
    // long for a line, such as a link, and never add a hyphen.
    Font.registerHyphenationCallback((word) => {
      const parts = word.length <= 40 ? [word] : [...word];
      return parts.map((string) => ({ string, hyphen: null }));
    });
  }
  // Fonts that loaded before are kept. One that failed is tried again.
  await Promise.all([Font.load(REGULAR), Font.load(BOLD)]);
}

function findMissingLetters(cv: Cv): string[] {
  const font = Font.getFont(REGULAR).data;
  // The JSON holds every letter of the CV. What it adds is plain ASCII.
  const letters = new Set(JSON.stringify(cv));
  return [...letters].filter(
    (letter) => !font?.hasGlyphForCodePoint(letter.codePointAt(0)!),
  );
}

// Every line is a direct child of the page, so that "minPresenceAhead" can
// keep a heading on the same page as the line after it.
function CvDocument({ cv }: { cv: Cv }) {
  const { contact } = cv;
  return (
    <Document title={contact.name ? `${contact.name} - CV` : "CV"}>
      <Page size="A4" style={styles.page}>
        {contact.name && <Text style={styles.name}>{contact.name}</Text>}
        {contact.headline && (
          <Text style={styles.headline}>{contact.headline}</Text>
        )}
        <Line parts={[contact.email, contact.phone, contact.location]} />
        <Line parts={[...contact.links, ...contact.notes]} />

        {cv.summary && (
          <>
            <Heading>Summary</Heading>
            <Text>{cv.summary}</Text>
          </>
        )}

        {cv.experience.length > 0 && <Heading>Experience</Heading>}
        {cv.experience.map((job, i) => (
          <Entry key={i} {...job} subtitle={job.company} />
        ))}

        {cv.education.length > 0 && <Heading>Education</Heading>}
        {cv.education.map((item, i) => (
          <Entry key={i} {...item} title={item.degree} subtitle={item.school} />
        ))}

        {cv.skills.length > 0 && (
          <>
            <Heading>Skills</Heading>
            <Text>{cv.skills.join(", ")}</Text>
          </>
        )}

        {cv.projects.length > 0 && <Heading>Projects</Heading>}
        {cv.projects.map((project, i) => (
          <Entry
            key={i}
            {...project}
            title={project.name}
            subtitle={project.link}
          />
        ))}
      </Page>
    </Document>
  );
}

// The space to keep free after a heading or title, in points. It is enough for
// the next lines to wrap twice. Longer text can split between pages.
const AFTER_HEADING = 125;
const AFTER_TITLE = 65;

function Heading({ children }: { children: string }) {
  return (
    // "wrap={false}" keeps the heading and the line under it together.
    <Text
      style={styles.heading}
      wrap={false}
      minPresenceAhead={AFTER_HEADING}
    >
      {children}
    </Text>
  );
}

function Entry({
  title,
  subtitle,
  start,
  end,
  details,
}: {
  title: string | null;
  subtitle: string | null;
  start: string | null;
  end: string | null;
  details: string[];
}) {
  const dates = [start, end].filter(Boolean).join(" – ");
  return (
    <>
      {title && (
        <Text style={styles.title} minPresenceAhead={AFTER_TITLE}>
          {title}
        </Text>
      )}
      <Line parts={[subtitle, dates]} isBeforeDetails={details.length > 0} />
      {details.map((detail, i) => (
        // The bullet is part of the text, so a page break can't separate them.
        <Text key={i} style={styles.detail}>
          {`•  ${detail}`}
        </Text>
      ))}
    </>
  );
}

// "Example Company | 2021 – 2022", without the empty parts.
function Line({
  parts,
  isBeforeDetails = false,
}: {
  parts: (string | null)[];
  isBeforeDetails?: boolean;
}) {
  const text = parts.filter(Boolean).join("  |  ");
  if (!text) return null;
  return (
    <Text style={styles.muted} minPresenceAhead={isBeforeDetails ? 20 : 0}>
      {text}
    </Text>
  );
}

const styles = StyleSheet.create({
  page: { ...REGULAR, fontSize: 10, lineHeight: 1.5, padding: 48, color: "#131313" },
  name: { ...BOLD, fontSize: 20, lineHeight: 1.3 },
  headline: { fontSize: 12, marginBottom: 4 },
  muted: { color: "#4A5568" },
  heading: {
    ...BOLD,
    fontSize: 13,
    marginTop: 16,
    marginBottom: 6,
    paddingBottom: 4,
    borderBottom: "1 solid #C9CDD2",
  },
  title: { ...BOLD, fontSize: 11, marginTop: 6 },
  detail: { marginTop: 2, paddingLeft: 12, textIndent: -12 },
});
