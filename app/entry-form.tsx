import { endsBeforeStart } from "@/lib/cv-checks";
import { hasWarning, type EntryFields } from "@/lib/edit-cv";
import type { Warning } from "@/lib/find-unsupported";
import { ConfirmButton } from "./confirm-button";
import { ListField, TextField } from "./field";

export type EntryLabels = {
  noun: string;
  title: ["title" | "degree" | "name", string];
  subtitle: ["company" | "school" | "link", string];
};

// The form for one job, school or project.
export function EntryForm({
  id,
  name,
  labels,
  entry,
  warnings,
  isFirst,
  isLast,
  onChange,
  onMove,
  onRemove,
}: {
  id: string;
  name: string;
  labels: EntryLabels;
  entry: EntryFields;
  warnings: Warning[];
  isFirst: boolean;
  isLast: boolean;
  onChange: (changes: EntryFields) => void;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}) {
  const [titleField, titleLabel] = labels.title;
  const [subtitleField, subtitleLabel] = labels.subtitle;
  const { start = null, end = null, details = [] } = entry;
  const subtitle = entry[subtitleField] ?? null;

  return (
    <div role="group" aria-labelledby={`${id}-name`} className="py-8 first:pt-0 last:pb-0">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <h3
          id={`${id}-name`}
          className="min-w-0 text-lg wrap-anywhere sm:pt-2"
        >
          {name}
        </h3>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <MoveButton
            id={`${id}-up`}
            label={`Move ${name} up`}
            isAtEnd={isFirst}
            onClick={() => onMove(-1)}
          >
            ↑
          </MoveButton>
          <MoveButton
            id={`${id}-down`}
            label={`Move ${name} down`}
            isAtEnd={isLast}
            onClick={() => onMove(1)}
          >
            ↓
          </MoveButton>
          <ConfirmButton
            label="Remove"
            accessibleLabel={`Remove ${name}`}
            question={`Remove ${name}?`}
            confirmLabel="Yes, remove"
            onConfirm={onRemove}
          />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField
          id={`${id}-title`}
          label={titleLabel}
          value={entry[titleField] ?? null}
          onChange={(value) => onChange({ [titleField]: value })}
        />
        <TextField
          id={`${id}-subtitle`}
          label={subtitleLabel}
          value={subtitle}
          onChange={(value) => onChange({ [subtitleField]: value })}
          isFlagged={hasWarning(warnings, subtitleField, subtitle)}
        />
        <TextField
          id={`${id}-start`}
          label="Start"
          value={start}
          onChange={(value) => onChange({ start: value })}
        />
        <TextField
          id={`${id}-end`}
          label="End"
          value={end}
          onChange={(value) => onChange({ end: value })}
          error={
            endsBeforeStart(start, end) && "The end date is before the start."
          }
        />
        <ListField
          id={`${id}-details`}
          label="Details"
          className="sm:col-span-2"
          items={details}
          onChange={(items) => onChange({ details: items })}
        />
      </div>
    </div>
  );
}

function MoveButton({
  id,
  label,
  isAtEnd,
  onClick,
  children,
}: {
  id: string;
  label: string;
  isAtEnd: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      id={id}
      aria-label={label}
      // Not "disabled", so focus stays here after moving to the first place.
      aria-disabled={isAtEnd}
      onClick={() => {
        if (!isAtEnd) onClick();
      }}
      className="btn w-11 border border-field bg-card px-0 hover:border-ink aria-disabled:cursor-not-allowed aria-disabled:border-line aria-disabled:text-field"
    >
      {children}
    </button>
  );
}
