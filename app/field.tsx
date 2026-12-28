import type { ReactNode } from "react";
import { listToText, textToList } from "@/lib/edit-cv";

type FieldProps = {
  id: string;
  label: string;
  hint?: string;
  error?: string | false;
  isFlagged?: boolean;
  className?: string;
};

// One line of text, or several with "multiline". Empty is saved as null.
export function TextField({
  value,
  onChange,
  multiline = false,
  ...field
}: FieldProps & {
  value: string | null;
  onChange: (value: string | null) => void;
  multiline?: boolean;
}) {
  const Control = multiline ? "textarea" : "input";
  return (
    <FieldFrame {...field}>
      <Control
        {...controlProps(field)}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value || null)}
      />
    </FieldFrame>
  );
}

// A list, edited with one item per line.
export function ListField({
  items,
  onChange,
  ...field
}: FieldProps & { items: string[]; onChange: (items: string[]) => void }) {
  const withHint = { hint: "One per line", ...field };
  return (
    <FieldFrame {...withHint}>
      <textarea
        {...controlProps(withHint)}
        value={listToText(items)}
        onChange={(event) => onChange(textToList(event.target.value))}
      />
    </FieldFrame>
  );
}

// The label, then the control, then its error and parser warning.
function FieldFrame({
  id,
  label,
  hint,
  error,
  isFlagged,
  className,
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-muted">
        {label}
        {hint && (
          <span id={`${id}-hint`} className="font-normal">
            {" "}
            ({hint.toLowerCase()})
          </span>
        )}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">
          <strong className="font-semibold">Error:</strong> {error}
        </p>
      )}
      {isFlagged && (
        <p
          id={`${id}-warning`}
          className="mt-2 rounded-control border border-amber-text/40 bg-amber-tint px-3 py-2 text-sm text-amber-text"
        >
          <strong className="font-semibold">Please check:</strong> we did not
          find this in your PDF.
        </p>
      )}
    </div>
  );
}

function controlProps({ id, error, isFlagged }: FieldProps) {
  const describedBy = [error && `${id}-error`, isFlagged && `${id}-warning`]
    .filter(Boolean)
    .join(" ");
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    className: `field-sizing-content block min-h-11 w-full rounded-control border bg-card px-3 py-2 leading-6 [input&]:field-sizing-fixed [textarea&]:min-h-24 ${
      error ? "border-danger" : "border-field"
    }`,
  };
}
