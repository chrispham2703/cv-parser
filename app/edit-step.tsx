import type { ReactNode } from "react";
import type { ParsedCv } from "./cv-app";
import { FieldWarning, hasWarning } from "./field";
import { RawText } from "./raw-text";

const SECTIONS = [
  "Contact",
  "Summary",
  "Experience",
  "Education",
  "Skills",
  "Projects",
] as const;

type SectionTitle = (typeof SECTIONS)[number];

export function EditStep({
  parsed,
  onUploadAnother,
}: {
  parsed: ParsedCv;
  onUploadAnother: () => void;
}) {
  const { cv, warnings, rawText } = parsed;
  const { contact } = cv;
  const isFlagged = (field: string, value: string | null) =>
    hasWarning(warnings, field, value);

  return (
    <>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1
            tabIndex={-1}
            className="text-3xl leading-tight outline-none sm:text-4xl"
          >
            Review your CV
          </h1>
          <p className="mt-3 text-lg text-muted">
            Compare each section with your PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadAnother}
          className="btn bg-primary text-ink hover:bg-primary-hover"
        >
          Upload another CV
        </button>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10">
        <nav aria-label="CV sections" className="lg:sticky lg:top-8 lg:self-start">
          <ul className="-ml-3 flex flex-wrap gap-x-1 lg:flex-col">
            {SECTIONS.map((title) => (
              <li key={title}>
                <a
                  href={`#${title}`}
                  className="flex min-h-11 items-center rounded-control px-3 font-medium text-muted hover:bg-card hover:text-ink"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          {warnings.length > 0 && (
            <p className="rounded-card border border-amber-text/40 bg-amber-tint px-5 py-4 text-amber-text">
              {warnings.length === 1
                ? "1 detail needs checking. It is marked below."
                : `${warnings.length} details need checking. They are marked below.`}
            </p>
          )}

          <Section title="Contact">
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {(
                [
                  ["Name", "name"],
                  ["Headline", "headline"],
                  ["Email", "email"],
                  ["Phone", "phone"],
                  ["Location", "location"],
                ] as const
              ).map(([label, field]) => (
                <Detail key={field} label={label}>
                  {contact[field] ?? <NotFound />}
                  {isFlagged(field, contact[field]) && <FieldWarning />}
                </Detail>
              ))}
              {contact.links.length > 0 && (
                <Detail label="Links">
                  <Lines items={contact.links} />
                </Detail>
              )}
              {contact.notes.length > 0 && (
                <Detail label="Notes">
                  <Lines items={contact.notes} />
                </Detail>
              )}
            </dl>
          </Section>

          <Section title="Summary">
            {cv.summary ? <p className="leading-7">{cv.summary}</p> : <NotFound />}
          </Section>

          <Section title="Experience">
            <Entries>
              {cv.experience.map((job, i) => (
                <Entry
                  key={i}
                  {...job}
                  title={job.title}
                  subtitle={job.company}
                  isSubtitleFlagged={isFlagged("company", job.company)}
                />
              ))}
            </Entries>
          </Section>

          <Section title="Education">
            <Entries>
              {cv.education.map((item, i) => (
                <Entry
                  key={i}
                  {...item}
                  title={item.degree}
                  subtitle={item.school}
                  isSubtitleFlagged={isFlagged("school", item.school)}
                />
              ))}
            </Entries>
          </Section>

          <Section title="Skills">
            {cv.skills.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {cv.skills.map((skill, i) => (
                  <li
                    key={i}
                    className="rounded-full border border-line bg-page px-3 py-1 text-sm"
                  >
                    {skill}
                  </li>
                ))}
              </ul>
            ) : (
              <NotFound />
            )}
          </Section>

          <Section title="Projects">
            <Entries>
              {cv.projects.map((project, i) => (
                <Entry
                  key={i}
                  {...project}
                  title={project.name}
                  subtitle={project.link}
                />
              ))}
            </Entries>
          </Section>

          <RawText text={rawText} />
        </div>
      </div>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: SectionTitle;
  children: ReactNode;
}) {
  return (
    <section
      id={title}
      aria-labelledby={`${title}-heading`}
      className="scroll-mt-8 rounded-card border border-line bg-card p-5 wrap-anywhere sm:p-8"
    >
      <h2 id={`${title}-heading`} className="mb-5 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1">{children}</dd>
    </div>
  );
}

function Lines({ items }: { items: string[] }) {
  return (
    <ul className="space-y-1">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}

function Entries({ children }: { children: ReactNode[] }) {
  if (children.length === 0) return <NotFound />;
  return <div className="divide-y divide-line">{children}</div>;
}

function Entry({
  title,
  subtitle,
  isSubtitleFlagged = false,
  start,
  end,
  details,
}: {
  title: string | null;
  subtitle: string | null;
  isSubtitleFlagged?: boolean;
  start: string | null;
  end: string | null;
  details: string[];
}) {
  const dates = [start, end].filter(Boolean).join(" – ");
  return (
    <article className="py-6 first:pt-0 last:pb-0">
      <div className="flex flex-col gap-x-6 gap-y-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div>
          <h3 className="text-lg">{title ?? "Untitled"}</h3>
          {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
        </div>
        {dates && <p className="shrink-0 text-sm text-muted">{dates}</p>}
      </div>
      {isSubtitleFlagged && <FieldWarning />}
      {details.length > 0 && (
        <ul className="mt-3 list-disc space-y-1.5 pl-5 leading-7 marker:text-field">
          {details.map((detail, i) => (
            <li key={i}>{detail}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function NotFound() {
  return <span className="text-muted">Nothing found</span>;
}
