import type { ReactNode } from "react";

const NOT_SAVED = "Not saved. Your browser refused, so keep this tab open.";

// Stays at the top of the screen, so it is visible while typing. The children
// are the download button and its messages.
export function SaveBar({
  isSaved,
  children,
}: {
  isSaved: boolean;
  children: ReactNode;
}) {
  return (
    <div className="sticky top-0 z-10 -mx-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line bg-page px-4 py-2 text-sm font-medium sm:-mx-6 sm:flex-nowrap sm:px-6">
      <p
        role="status"
        className={`min-w-0 flex-1 sm:flex-initial ${isSaved ? "text-success sm:shrink-0" : "text-danger"}`}
      >
        {isSaved ? "✓ Saved" : NOT_SAVED}
      </p>
      {children}
    </div>
  );
}

// For the screens without the bar above.
export function NotSavedWarning() {
  return (
    <p role="alert" className="font-medium text-danger">
      {NOT_SAVED}
    </p>
  );
}
