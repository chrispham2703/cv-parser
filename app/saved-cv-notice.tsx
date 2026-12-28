import { ConfirmButton } from "./confirm-button";
import { NotSavedWarning } from "./save-status";

// Below the upload box: the way back to the current CV, or what to do when
// saved data can't be read.
export function SavedCvNotice({
  hasDraft,
  isSaved,
  isUnreadable,
  clearFailed,
  onOpen,
  onClear,
}: {
  hasDraft: boolean;
  isSaved: boolean;
  isUnreadable: boolean;
  clearFailed: boolean;
  onOpen: () => void;
  onClear: () => void;
}) {
  if (!hasDraft && !isUnreadable) return null;
  return (
    <div className="mx-auto mt-8 flex max-w-2xl flex-col items-center gap-4 rounded-card border border-line bg-card p-5 text-center">
      {hasDraft ? (
        <>
          {isSaved ? (
            <p className="text-muted">You have a saved CV in this browser.</p>
          ) : (
            <NotSavedWarning />
          )}
          <button
            type="button"
            onClick={onOpen}
            className="btn border border-field bg-card hover:border-ink"
          >
            Back to your CV
          </button>
        </>
      ) : (
        <>
          <p role="alert" className="text-danger">
            We couldn&apos;t read your saved CV. It stays in this browser until
            you parse a new one or clear it.
          </p>
          <ConfirmButton
            label="Clear saved data"
            question="Delete the saved data?"
            confirmLabel="Yes, delete"
            onConfirm={onClear}
          />
          {clearFailed && (
            <p role="alert" className="text-danger">
              Your browser refused to clear the data.
            </p>
          )}
        </>
      )}
    </div>
  );
}
