import { Suspense } from "react";
import { CvApp } from "./cv-app";

export default function Home() {
  return (
    <Suspense fallback={<Loading />}>
      <CvApp />
    </Suspense>
  );
}

// Shown for a moment, until the browser has checked for a saved CV.
function Loading() {
  return (
    <main className="grid min-h-dvh place-items-center">
      <p role="status" className="text-muted">
        Loading CV Editor…
      </p>
    </main>
  );
}
