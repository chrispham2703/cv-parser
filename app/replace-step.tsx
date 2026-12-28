import { NotSavedWarning } from "./save-status";

// Shown when a new CV was parsed while another one is open.
export function ReplaceStep({
  isSaved,
  onReplace,
  onKeep,
}: {
  isSaved: boolean;
  onReplace: () => void;
  onKeep: () => void;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-card border border-line bg-card p-6 text-center sm:p-10">
      <h1 tabIndex={-1} className="text-2xl outline-none sm:text-3xl">
        Replace your current CV?
      </h1>
      <p className="mt-4 text-balance text-muted">
        The new CV is ready. Your current CV and all your edits will be lost.
      </p>
      {!isSaved && (
        <div className="mt-4">
          <NotSavedWarning />
        </div>
      )}
      <div className="mt-8 flex flex-col gap-3 sm:flex-row-reverse sm:justify-center">
        <button
          type="button"
          onClick={onReplace}
          className="btn bg-primary text-ink hover:bg-primary-hover"
        >
          Replace it
        </button>
        <button
          type="button"
          onClick={onKeep}
          className="btn bg-secondary text-white hover:bg-ink"
        >
          Keep my current CV
        </button>
      </div>
    </div>
  );
}
