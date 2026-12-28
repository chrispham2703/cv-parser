import { isBadEmail } from "@/lib/cv-checks";
import type { Cv } from "@/lib/cv-schema";
import { hasWarning, updateContact } from "@/lib/edit-cv";
import type { Warning } from "@/lib/find-unsupported";
import { ListField, TextField } from "./field";
import { Section } from "./section";

const FIELDS = [
  ["name", "Name"],
  ["headline", "Headline"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["location", "Location"],
] as const;

export function ContactSection({
  cv,
  warnings,
  onChange,
}: {
  cv: Cv;
  warnings: Warning[];
  onChange: (cv: Cv) => void;
}) {
  const { contact } = cv;
  return (
    <Section title="Contact">
      <div className="grid gap-5 sm:grid-cols-2">
        {FIELDS.map(([field, label]) => (
          <TextField
            key={field}
            id={`contact-${field}`}
            label={label}
            value={contact[field]}
            onChange={(value) => onChange(updateContact(cv, { [field]: value }))}
            error={
              field === "email" &&
              isBadEmail(contact.email) &&
              "Enter an email like name@example.com."
            }
            isFlagged={hasWarning(warnings, field, contact[field])}
          />
        ))}
        <ListField
          id="contact-links"
          label="Links"
          className="sm:col-span-2"
          items={contact.links}
          onChange={(links) => onChange(updateContact(cv, { links }))}
        />
        <ListField
          id="contact-notes"
          label="Notes"
          className="sm:col-span-2"
          items={contact.notes}
          onChange={(notes) => onChange(updateContact(cv, { notes }))}
        />
      </div>
    </Section>
  );
}
