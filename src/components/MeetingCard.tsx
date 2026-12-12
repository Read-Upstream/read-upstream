import type { ReactNode } from "react";
import Link from "next/link";
import { Cover } from "./Cover";
import { Stars } from "./Stars";
import { meetingDateLabel } from "@/lib/history";
import type { Meeting } from "@/lib/types";
import { isUndated } from "@/lib/dates";
import { zoneShort } from "@/lib/where";
import { YourTime } from "./YourTime";

export function ResultsLine({ m }: { m: Meeting }) {
  const r = m.results;
  if (!r.members_rated) {
    // The club's own rating from before it moved here.
    return m.club_rating ? (
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Stars value={m.club_rating} label={`The club rated it ${m.club_rating} out of 5`} />
        <span className="text-sm text-fg-muted">Club rating, {m.club_rating}</span>
      </p>
    ) : null;
  }
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
      {r.avg_stars ? <Stars value={r.avg_stars} label={`Rated ${r.avg_stars} out of 5 by those who finished`} /> : null}
      <span className="text-sm text-fg-muted">
        {r.finished_count} of {r.members_rated} finished
      </span>
    </p>
  );
}

export function MeetingRecord({ m }: { m: Meeting }) {
  const n = m.notes;
  const has = n && (n.questions.length || n.who_should_read || n.books_mentioned.length);
  if (!has && !m.results.members_rated) {
    if (m.club_rating) return <ResultsLine m={m} />;
    return m.imported ? null : <p className="text-sm text-fg-muted">No record yet.</p>;
  }
  return (
    <div className="space-y-3">
      <ResultsLine m={m} />
      {n?.questions.length ? (
        <div>
          <h4 className="mb-1 font-semibold">Questions it raised</h4>
          <ol className="list-decimal space-y-1 pl-5">
            {n.questions.map((q, i) => <li key={i}>{q}</li>)}
          </ol>
        </div>
      ) : null}
      {n?.who_should_read ? (
        <div>
          <h4 className="mb-1 font-semibold">Who should read it</h4>
          <p>{n.who_should_read}</p>
        </div>
      ) : null}
      {n?.books_mentioned.length ? (
        <div>
          <h4 className="mb-1 font-semibold">Books mentioned</h4>
          <ul className="space-y-0.5">
            {n.books_mentioned.map((b, i) => <li key={i} className="serif italic">{b}</li>)}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

/** `tz`: virtual clubs only. The time is in the club's zone, and readers elsewhere also see their own time. */
/** The eyebrow over a meeting: "No. 2 · Sat, Dec 12, 2026, 8 PM", or just the month when that's all that's known or shown. */
export function MeetingWhen({ m, time, tz, prefix, className = "eyebrow" }: { m: Meeting; time?: string | null; tz?: string | null; prefix?: string; className?: string }) {
  const timed = Boolean(time && m.date_precision === "day" && !isUndated(m.date));
  return (
    <p className={className}>
      {prefix ? `${prefix} · ` : ""}No. {m.number}
      {meetingDateLabel(m) ? ` · ${meetingDateLabel(m)}` : ""}
      {timed ? `, ${time}${tz ? ` ${zoneShort(tz)}` : ""}` : ""}
      {timed && tz ? <YourTime date={m.date} time={time ?? null} tz={tz} className="normal-case" /> : null}
    </p>
  );
}

export function MeetingHeader({
  m,
  time,
  tz,
  big = false,
  href,
  children,
}: {
  m: Meeting;
  time?: string | null;
  tz?: string | null;
  big?: boolean;
  /** The meeting's own page: the cover and title open it (Jordan, 11 Dec). */
  href?: string;
  /** More lines under the author, in the text column (the club page puts the place here). */
  children?: ReactNode;
}) {
  const title = m.book_title ? <em className="not-italic">{m.book_title}</em> : "Book to be chosen";
  const cover = (
    <Cover
      src={m.book_cover_url}
      title={m.book_title ?? "Book to be chosen"}
      author={m.book_author}
      className={big ? "w-24 sm:w-28" : "w-16"}
    />
  );
  return (
    <div className="flex gap-4">
      {href ? (
        <Link href={href} tabIndex={-1} aria-hidden="true" className="shrink-0 self-start transition-opacity hover:opacity-85">
          {cover}
        </Link>
      ) : (
        cover
      )}
      <div className="min-w-0">
        <MeetingWhen m={m} time={time} tz={tz} />
        <h3 className={`${big ? "text-heading" : "text-subheading"} mt-1 leading-snug`}>
          {href ? (
            <Link href={href} className="text-fg no-underline hover:underline">
              {title}
            </Link>
          ) : (
            title
          )}
        </h3>
        {m.book_author && <p className="text-fg-muted">{m.book_author}</p>}
        {children}
      </div>
    </div>
  );
}
