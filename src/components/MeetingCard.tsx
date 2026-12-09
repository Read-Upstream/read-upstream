import { Cover } from "./Cover";
import { Stars } from "./Stars";
import { formatDate } from "@/lib/dates";
import type { Meeting } from "@/lib/types";

export function ResultsLine({ m }: { m: Meeting }) {
  const r = m.results;
  if (!r.members_rated) return null;
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {r.avg_stars ? <Stars value={r.avg_stars} label={`Rated ${r.avg_stars} out of 5 stars by those who finished`} /> : null}
      <span className="text-sm text-fg-muted">
        {r.finished_count} of {r.members_rated} finished
      </span>
    </p>
  );
}

export function MeetingRecord({ m }: { m: Meeting }) {
  const n = m.notes;
  const has = n && (n.questions.length || n.who_should_read || n.books_mentioned.length);
  if (!has && !m.results.members_rated) return <p className="text-sm text-fg-muted">No record yet.</p>;
  return (
    <div className="space-y-3">
      <ResultsLine m={m} />
      {n?.questions.length ? (
        <div>
          <h4 className="eyebrow mb-1">Questions it raised</h4>
          <ol className="list-decimal space-y-1 pl-5">
            {n.questions.map((q, i) => <li key={i}>{q}</li>)}
          </ol>
        </div>
      ) : null}
      {n?.who_should_read ? (
        <div>
          <h4 className="eyebrow mb-1">Who should read it</h4>
          <p>{n.who_should_read}</p>
        </div>
      ) : null}
      {n?.books_mentioned.length ? (
        <div>
          <h4 className="eyebrow mb-1">Books mentioned</h4>
          <ul className="space-y-0.5">
            {n.books_mentioned.map((b, i) => <li key={i} className="serif italic">{b}</li>)}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

export function MeetingHeader({ m, time, big = false }: { m: Meeting; time?: string | null; big?: boolean }) {
  return (
    <div className="flex gap-4">
      <Cover
        src={m.book_cover_url}
        title={m.book_title ?? "Book to be chosen"}
        author={m.book_author}
        className={big ? "w-24 text-[11px] sm:w-28" : "w-16 text-[9px]"}
      />
      <div className="min-w-0">
        <p className="eyebrow">
          No. {m.number} · {formatDate(m.date)}
          {time ? `, ${time}` : ""}
        </p>
        <h3 className={`${big ? "text-heading" : "text-subheading"} mt-1 leading-snug`}>
          {m.book_title ? <em className="not-italic">{m.book_title}</em> : "Book to be chosen"}
        </h3>
        {m.book_author && <p className="text-fg-muted">{m.book_author}</p>}
      </div>
    </div>
  );
}
