"use client";

import { useMemo, useState, type ReactNode } from "react";

/** How many upcoming events show at first, and how many more each "See more" adds (Jordan, 11 Dec). */
const PAGE = 6;

/** Coming up: the soonest six, then six more each time "See more" is pressed. Rows come already rendered. */
export function UpcomingList({ items }: { items: { key: string; row: ReactNode }[] }) {
  const [shown, setShown] = useState(PAGE);
  const left = items.length - shown;
  return (
    <>
      <ul className="mt-3 space-y-3">
        {items.slice(0, shown).map((x) => (
          <li key={x.key}>{x.row}</li>
        ))}
      </ul>
      {left > 0 && (
        <button type="button" className="btn-secondary btn-sm mt-4" onClick={() => setShown((n) => n + PAGE)}>
          See more
          <span className="sr-only"> ({Math.min(left, PAGE)} more of {left})</span>
        </button>
      )}
    </>
  );
}

export type PastItem = {
  key: string;
  row: ReactNode;
  /** What the search box matches: the book, its author, the club and the place. */
  text: string;
  club: string;
  kind: "meeting" | "readathon";
  year: string;
};

const KIND_LABEL: Record<PastItem["kind"], string> = { meeting: "Club meetings", readathon: "Read-a-thons" };

/**
 * Past events: every one, latest first, in the same row as Coming up. A search box, plus a filter for club,
 * kind and year wherever there's more than one to choose from.
 */
export function PastList({ items }: { items: PastItem[] }) {
  const [q, setQ] = useState("");
  const [club, setClub] = useState("");
  const [kind, setKind] = useState("");
  const [year, setYear] = useState("");
  const clubs = useMemo(() => [...new Set(items.map((x) => x.club).filter(Boolean))].sort(), [items]);
  const kinds = useMemo(() => [...new Set(items.map((x) => x.kind))], [items]);
  const years = useMemo(() => [...new Set(items.map((x) => x.year).filter(Boolean))].sort().reverse(), [items]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = items.filter(
    (x) =>
      (!club || x.club === club) &&
      (!kind || x.kind === kind) &&
      (!year || x.year === year) &&
      words.every((w) => x.text.toLowerCase().includes(w)),
  );
  const filtered = Boolean(q || club || kind || year);

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end gap-3" role="search" aria-label="Past events">
        <div className="min-w-48 flex-1">
          <label htmlFor="past-q" className="label">Search</label>
          <input
            id="past-q"
            type="search"
            className="field"
            placeholder="e.g. Austen, or Dad Book Club"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        {clubs.length > 1 && (
          <div>
            <label htmlFor="past-club" className="label">Club</label>
            <select id="past-club" className="field" value={club} onChange={(e) => setClub(e.target.value)}>
              <option value="">All clubs</option>
              {clubs.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}
        {kinds.length > 1 && (
          <div>
            <label htmlFor="past-kind" className="label">Kind</label>
            <select id="past-kind" className="field" value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="">All events</option>
              {kinds.map((k) => (
                <option key={k} value={k}>{KIND_LABEL[k]}</option>
              ))}
            </select>
          </div>
        )}
        {years.length > 1 && (
          <div>
            <label htmlFor="past-year" className="label">Year</label>
            <select id="past-year" className="field" value={year} onChange={(e) => setYear(e.target.value)}>
              <option value="">Any year</option>
              {years.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        )}
      </div>
      <p role="status" className="mt-3 text-sm text-fg-muted">
        {filtered ? `${shown.length} of ${items.length} ${items.length === 1 ? "event" : "events"}` : `${items.length} ${items.length === 1 ? "event" : "events"}`}
        {filtered && (
          <>
            {" · "}
            <button
              type="button"
              className="link"
              onClick={() => {
                setQ("");
                setClub("");
                setKind("");
                setYear("");
              }}
            >
              Clear
            </button>
          </>
        )}
      </p>
      {shown.length > 0 ? (
        <ul className="mt-3 space-y-3">
          {shown.map((x) => (
            <li key={x.key}>{x.row}</li>
          ))}
        </ul>
      ) : (
        <p className="card mt-3 p-5 text-fg-muted">No past events match.</p>
      )}
    </>
  );
}
