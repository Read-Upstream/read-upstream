/**
 * Shown the moment a link is clicked, while the next page is fetched (Jordan, 10 Dec: "it feels broken when I
 * have to wait"). Next.js prefetches this with every visible link, so it appears with no delay. The header and
 * footer stay put; only the main area swaps to this.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="mx-auto max-w-5xl px-4 py-10">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-line/60">
        <div className="h-full w-1/3 animate-[ru-load_1.1s_ease-in-out_infinite] bg-accent" />
      </div>
      <div aria-hidden="true" className="animate-pulse">
        <div className="h-9 w-2/3 max-w-md rounded-sm bg-line" />
        <div className="mt-4 h-4 w-full max-w-2xl rounded-sm bg-line" />
        <div className="mt-2 h-4 w-5/6 max-w-xl rounded-sm bg-line" />
        <div className="mt-10 flex gap-4 overflow-hidden">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="aspect-[2/3] w-24 shrink-0 rounded-sm bg-line" />
          ))}
        </div>
        <div className="mt-10 space-y-3">
          <div className="h-4 w-3/4 max-w-xl rounded-sm bg-line" />
          <div className="h-4 w-2/3 max-w-lg rounded-sm bg-line" />
          <div className="h-4 w-1/2 max-w-md rounded-sm bg-line" />
        </div>
      </div>
    </div>
  );
}
