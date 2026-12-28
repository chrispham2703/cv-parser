"use client";

import { useState } from "react";

// A button that asks once more before it acts. Focus starts on Cancel, so
// pressing Enter twice does nothing. After an answer it returns to the button.
export function ConfirmButton({
  label,
  accessibleLabel = label,
  question,
  confirmLabel,
  onConfirm,
}: {
  label: string;
  accessibleLabel?: string;
  question: string;
  confirmLabel: string;
  onConfirm: () => void;
}) {
  const [step, setStep] = useState<"idle" | "asking" | "answered">("idle");

  if (step !== "asking") {
    return (
      <button
        type="button"
        aria-label={accessibleLabel}
        autoFocus={step === "answered"}
        onClick={() => setStep("asking")}
        className="btn border border-field bg-card text-danger hover:border-danger"
      >
        {label}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label={question}
      onKeyDown={(event) => {
        if (event.key === "Escape") setStep("answered");
      }}
      className="flex flex-wrap items-center gap-2"
    >
      <p className="mr-1 font-medium wrap-anywhere">{question}</p>
      <button
        type="button"
        autoFocus
        onClick={() => setStep("answered")}
        className="btn border border-field bg-card hover:border-ink"
      >
        Cancel
      </button>
      <button
        type="button"
        onClick={() => {
          setStep("answered");
          onConfirm();
        }}
        className="btn bg-danger text-white hover:bg-ink"
      >
        {confirmLabel}
      </button>
    </div>
  );
}
