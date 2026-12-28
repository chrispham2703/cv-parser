const NOT_SAVED = "Not saved. Your browser refused, so keep this tab open.";

// Stays at the top of the screen, so it is visible while typing.
export function SaveStatus({ isSaved }: { isSaved: boolean }) {
  return (
    <div className="sticky top-0 z-10 -mx-4 border-b border-line bg-page px-4 py-3 text-sm font-medium sm:-mx-6 sm:px-6">
      <p role="status" className={isSaved ? "text-success" : "text-danger"}>
        {isSaved ? "✓ Saved" : NOT_SAVED}
      </p>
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
