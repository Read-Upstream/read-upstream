"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteReadAloud, saveReadAloud } from "@/app/read-aloud-actions";
import type { PickedBook } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { PageTitle } from "@/components/PageTitle";
import { EditActions } from "@/components/Saved";
import { formatDate } from "@/lib/dates";
import { hoursOf, MAX_MINUTES, minutesText, type YearTotals } from "@/lib/read-aloud-rules";

// The picker carries the whole book catalog, so it loads only when a form opens.
const BookPicker = dynamic(() => import("@/components/BookPicker").then((m) => m.BookPicker), {
  loading: () => <p className="text-fg-muted">Loading the book search…</p>,
});

export type LogEntry = {
  id: string;
  date: string;
  minutes: number | null;
  title: string;
  author: string | null;
  href: string | null;
  cover: string | null;
  /** The app that added it, or null when the member typed it. */
  app: string | null;
};

const STEP = 30;

export function ReadAloudLog({ today, latest, year, totals, entries }: { today: string; latest: string; year: string; totals: YearTotals; entries: LogEntry[] }) {
  // One form at a time: "new", an entry's id, or none.
  const [open, setOpen] = useState<string | null>(null);
  const [shown, setShown] = useState(STEP);
  const close = () => setOpen(null);
  return (
    <div className="page py-8">
      <PageTitle
        title="Read-alouds"
        lead="Your own log of what you read aloud. Only you see it."
        action={
          open !== "new" && (
            <button type="button" onClick={() => setOpen("new")} className="btn-secondary btn-sm">
              Add a read-aloud
            </button>
          )
        }
      />
      {open === "new" && <EntryForm today={today} latest={latest} onDone={close} />}
      {entries.length === 0 ? (
        open !== "new" && (
          <div className="card p-5">
            <p className="serif text-subheading">No read-alouds yet.</p>
            <p className="mt-1 text-fg-muted">
              Add one by hand, or let an app you use add them: see{" "}
              <Link href="/me/settings#connected-apps" className="link">Connected apps</Link>.
            </p>
          </div>
        )
      ) : (
        <>
          <section aria-labelledby="this-year" className={open === "new" ? "mt-10" : ""}>
            <h2 id="this-year" className="text-heading">{year} so far</h2>
            <dl className="mt-3 grid grid-cols-3 gap-3 sm:max-w-xl">
              <Total label={totals.days === 1 ? "Day" : "Days"} value={String(totals.days)} />
              <Total label={totals.minutes === 60 ? "Hour" : "Hours"} value={hoursOf(totals.minutes)} />
              <Total label={totals.books === 1 ? "Book" : "Books"} value={String(totals.books)} />
            </dl>
            {totals.untimed > 0 && (
              <p className="help mt-2">
                {totals.untimed} {totals.untimed === 1 ? "entry has" : "entries have"} no minutes, so the hours leave {totals.untimed === 1 ? "it" : "them"} out.
              </p>
            )}
          </section>
          <section aria-labelledby="entries" className="mt-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="entries" className="text-heading">Every read-aloud</h2>
              <a href="/me/read-alouds/download" download className="btn-secondary btn-sm">Download all</a>
            </div>
            <ul className="mt-3">
              {entries.slice(0, shown).map((e) => (
                <li key={e.id} className="py-3">
                  {open === e.id ? (
                    <EntryForm entry={e} today={today} latest={latest} onDone={close} />
                  ) : (
                    <EntryRow entry={e} onEdit={() => setOpen(e.id)} />
                  )}
                </li>
              ))}
            </ul>
            {entries.length > shown && (
              <button type="button" onClick={() => setShown(shown + STEP)} className="btn-secondary mt-4">See more</button>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Total({ label, value }: { label: string; value: string }) {
  return (
    <div className="card flex flex-col-reverse justify-end p-4">
      <dt className="text-sm font-semibold">{label}</dt>
      <dd className="serif text-headline">{value}</dd>
    </div>
  );
}

function EntryRow({ entry: e, onEdit }: { entry: LogEntry; onEdit: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sure, setSure] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const what = `${e.title}, ${formatDate(e.date)}`;
  return (
    <div className="flex gap-4">
      <Cover src={e.cover} title={e.title} author={e.author} badge={false} className="w-12 shrink-0 self-start" />
      <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-6 gap-y-2">
        <div className="min-w-0">
          <p className="serif text-subheading leading-tight break-words">
            {e.href ? <Link href={e.href} className="text-fg no-underline hover:underline">{e.title}</Link> : e.title}
          </p>
          {e.author && <p className="text-sm text-fg-muted">{e.author}</p>}
          <p className="mt-1 text-sm">
            {[formatDate(e.date), e.minutes ? minutesText(e.minutes) : null, e.app ? `Added by ${e.app}` : null].filter(Boolean).join(" · ")}
          </p>
        </div>
        {sure ? (
          <div>
            <p className="text-sm">Delete this entry?</p>
            <div className="mt-2 flex gap-2">
              <button
                type="button"
                autoFocus
                disabled={pending}
                className="btn-primary btn-sm"
                onClick={() =>
                  start(async () => {
                    const r = await deleteReadAloud(e.id);
                    if (r.ok) router.refresh();
                    else setProblem(r.message ?? null);
                  })
                }
              >
                {pending ? "Deleting…" : "Delete"}
              </button>
              <button type="button" disabled={pending} className="btn-secondary btn-sm" onClick={() => setSure(false)}>Keep it</button>
            </div>
            {problem && <p role="alert" className="mt-2 text-sm font-semibold">{problem}</p>}
          </div>
        ) : (
          <div className="flex gap-2">
            <button type="button" onClick={onEdit} aria-label={`Edit ${what}`} className="btn-secondary btn-sm">Edit</button>
            <button type="button" onClick={() => setSure(true)} aria-label={`Delete ${what}`} className="btn-secondary btn-sm">Delete</button>
          </div>
        )}
      </div>
    </div>
  );
}

function EntryForm({ entry, today, latest, onDone }: { entry?: LogEntry; today: string; latest: string; onDone: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [book, setBook] = useState<PickedBook | null>(entry ? { title: entry.title, author: entry.author ?? "", cover: entry.cover ?? undefined } : null);
  const [date, setDate] = useState(entry?.date ?? today);
  const [minutes, setMinutes] = useState(entry?.minutes ? String(entry.minutes) : "");
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <form
      className="card space-y-5 p-5"
      aria-label={entry ? "Edit this read-aloud" : "Add a read-aloud"}
      onSubmit={(ev) => {
        ev.preventDefault();
        if (!book) return setProblem("Choose the book first.");
        setProblem(null);
        start(async () => {
          const r = await saveReadAloud(entry?.id ?? null, {
            date,
            minutes: minutes.trim() ? Number(minutes) : null,
            book: { title: book.title, author: book.author },
          });
          if (!r.ok) return setProblem(r.message ?? null);
          router.refresh();
          onDone();
        });
      }}
    >
      <BookPicker forKids showTop={false} value={book} onPick={setBook} />
      <div className="flex flex-wrap gap-4">
        <div>
          <label htmlFor="ra-date" className="label">Day</label>
          <input id="ra-date" type="date" required max={latest} value={date} onChange={(e) => setDate(e.target.value)} className="field" />
        </div>
        <div>
          <label htmlFor="ra-minutes" className="label">Minutes <span className="font-normal text-fg-muted">(optional)</span></label>
          <input id="ra-minutes" type="number" inputMode="numeric" min={1} max={MAX_MINUTES} step={1} value={minutes} onChange={(e) => setMinutes(e.target.value)} className="field w-32" />
        </div>
      </div>
      {problem && <p role="alert" className="font-semibold">{problem}</p>}
      <EditActions pending={pending} onCancel={onDone} />
    </form>
  );
}
