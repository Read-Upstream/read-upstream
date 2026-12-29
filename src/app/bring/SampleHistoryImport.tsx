import { Cover } from "@/components/Cover";
import { ShelfIcon } from "@/components/ClubIcons";
import { SAMPLE_PASTE, samplePastRows } from "@/lib/sample-club";

/**
 * The two steps of Your reading history (src/app/c/[slug]/organize/PastBooksImport.tsx) as a still picture, with
 * the invented sample club's list: what the organizer pastes, and the books we find in it. Same layout and classes
 * as the real form; nothing here saves.
 */
export function SampleHistoryImport() {
  const rows = samplePastRows();
  return (
    <section aria-labelledby="sample-history" className="card mt-6 p-5">
      <div className="flex items-center gap-2">
        <ShelfIcon size={28} />
        <h3 id="sample-history" className="text-heading">Your reading history</h3>
      </div>
      <p className="mt-1 text-fg-muted">
        Paste the list you already keep, from a spreadsheet, an old email or your notes. We find each book, you check the
        month you read it, and every one becomes a past meeting on your club page.
      </p>
      <div className="mt-4 grid gap-6 md:grid-cols-2 [&>*]:min-w-0">
        <div>
          <p className="eyebrow">1. Paste your list</p>
          <pre role="region" aria-label="Sample list, scrollable" tabIndex={0} className="field mt-2 min-h-40 overflow-x-auto whitespace-pre font-mono text-sm">{SAMPLE_PASTE}</pre>
        </div>
        <div>
          <p className="eyebrow">2. Check your {rows.length} books</p>
          <ol className="mt-1">
            {rows.map((r) => (
              <li key={r.title} className="flex items-center gap-3 py-2">
                <input type="checkbox" checked readOnly tabIndex={-1} aria-label={`Add ${r.title}`} className="check pointer-events-none" />
                <Cover src={r.cover} title={r.title} author={r.author} className="w-8 shrink-0" badge={false} />
                <span className="min-w-0 flex-1">
                  <span className="serif block truncate leading-tight">{r.title}</span>
                  {r.author && <span className="block truncate text-xs text-fg-muted">{r.author}</span>}
                </span>
                <span className="shrink-0 text-sm text-fg-muted">{r.month} {r.year}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
