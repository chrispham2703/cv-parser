export function Steps({ current }: { current: 1 | 2 }) {
  const pill =
    "flex min-h-8 items-center rounded-full border px-2.5 text-xs font-medium tracking-tight sm:min-h-9 sm:px-4 sm:text-sm sm:tracking-normal";
  const isCurrent = "border-accent bg-accent text-white";
  const isNotCurrent = "border-line text-muted";

  return (
    <nav aria-label="Steps">
      <ol className="flex flex-wrap gap-1 sm:gap-2">
        <li
          aria-current={current === 1 ? "step" : undefined}
          className={`${pill} ${current === 1 ? isCurrent : "border-line text-success"}`}
        >
          {current > 1 && (
            // No room for the tick on a small phone.
            <span aria-hidden="true" className="mr-1.5 hidden sm:inline">
              ✓
            </span>
          )}
          Upload
          {current > 1 && <span className="sr-only"> (done)</span>}
        </li>
        <li
          aria-current={current === 2 ? "step" : undefined}
          className={`${pill} ${current === 2 ? isCurrent : isNotCurrent}`}
        >
          Review and edit
        </li>
        <li className={`${pill} ${isNotCurrent}`}>Export: Coming soon</li>
      </ol>
    </nav>
  );
}
