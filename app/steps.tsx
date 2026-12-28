export type StepNumber = 1 | 2 | 3;

const STEPS = ["Upload", "Review and edit", "Export"];

export function Steps({ current }: { current: StepNumber }) {
  return (
    <nav aria-label="Steps">
      <ol className="flex flex-wrap gap-1 sm:gap-2">
        {STEPS.map((label, i) => {
          const isCurrent = i + 1 === current;
          const isDone = i + 1 < current;
          return (
            <li
              key={label}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex min-h-8 items-center rounded-full border px-2.5 text-xs font-medium tracking-tight sm:min-h-9 sm:px-4 sm:text-sm sm:tracking-normal ${
                isCurrent
                  ? "border-accent bg-accent text-white"
                  : `border-line ${isDone ? "text-success" : "text-muted"}`
              }`}
            >
              {isDone && (
                // No room for the tick on a small phone.
                <span aria-hidden="true" className="mr-1.5 hidden sm:inline">
                  ✓
                </span>
              )}
              {label}
              {isDone && <span className="sr-only"> (done)</span>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
