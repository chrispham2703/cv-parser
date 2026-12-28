import type { ReactNode } from "react";

export const SECTIONS = [
  "Contact",
  "Summary",
  "Experience",
  "Education",
  "Skills",
  "Projects",
] as const;

export type SectionTitle = (typeof SECTIONS)[number];

export function Section({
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
      className="rounded-card border border-line bg-card p-5 sm:p-8"
    >
      <h2 id={`${title}-heading`} className="mb-5 text-2xl">
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SectionNav() {
  return (
    <nav aria-label="CV sections" className="lg:sticky lg:top-20 lg:self-start">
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
  );
}
