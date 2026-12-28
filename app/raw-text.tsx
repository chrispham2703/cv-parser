export function RawText({ text }: { text: string }) {
  return (
    <details className="rounded-card border border-line bg-card">
      <summary className="flex min-h-11 cursor-pointer items-center rounded-card px-5 py-3 font-medium before:mr-3 before:content-['+'] in-open:before:content-['–']">
        Text we read from your PDF
      </summary>
      <p className="border-t border-line px-5 py-4 text-sm leading-6 wrap-anywhere whitespace-pre-wrap text-muted">
        {text}
      </p>
    </details>
  );
}
