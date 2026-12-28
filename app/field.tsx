import type { Warning } from "@/lib/find-unsupported";

// A warning belongs to a field with the same name and value, wherever its
// entry is in the list.
export function hasWarning(
  warnings: Warning[],
  field: string,
  value: string | null,
) {
  return warnings.some(
    (warning) =>
      warning.path.split(".").at(-1) === field && warning.value === value,
  );
}

export function FieldWarning() {
  return (
    <p className="mt-2 rounded-control border border-amber-text/40 bg-amber-tint px-3 py-2 text-sm text-amber-text">
      <strong className="font-semibold">Please check:</strong> we did not find
      this in your PDF.
    </p>
  );
}
