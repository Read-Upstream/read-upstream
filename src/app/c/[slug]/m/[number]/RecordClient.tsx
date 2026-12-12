"use client";

import { useEffect, useState } from "react";
import { getRecord, saveNote, type RecordSnapshot } from "@/app/actions";
import { EditActions, Fact, SavedFacts } from "@/components/Saved";
import { Stars } from "@/components/Stars";
import { addDays, formatDate, isUndated } from "@/lib/dates";

function padQuestions(q: string[]) {
  const out = [...q];
  while (out.length < 2) out.push("");
  return out;
}

const clean = (xs: string[]) => xs.map((x) => x.trim()).filter(Boolean);

/**
 * The meeting record, filled in together by signed-in members on the meeting page.
 * Stars and reviews are each member's own, in "Your take on the book" above; this is the shared part.
 *
 * Saved, then edit (Jordan, 11 Dec): once saved, the record and the next meeting read as text with Edit and
 * Add buttons. Fields show only while someone is editing, and close on Save or Cancel.
 */
export function RecordClient({
  slug,
  number,
  meetingTime,
  initial,
  demo = false,
  titles = [],
}: {
  slug: string;
  number: number;
  meetingTime: string | null;
  initial: RecordSnapshot;
  /** The homepage's demo phone: shows `initial` as it is, never polls the server or saves. */
  demo?: boolean;
  /** Suggestions for the next book. Passed in so the 190 KB book list stays on the server. */
  titles?: string[];
}) {
  const [snap, setSnap] = useState(initial);
  const ref = { slug, number };

  useEffect(() => {
    if (demo) return;
    let alive = true;
    const poll = async () => {
      const s = await getRecord({ slug, number }).catch(() => null);
      if (alive && s) setSnap(s);
    };
    const t = setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [slug, number, demo]);

  async function refresh() {
    if (demo) return;
    const fresh = await getRecord(ref).catch(() => null);
    if (fresh) setSnap(fresh);
  }

  const r = snap.meeting.results;
  const m = snap.meeting;

  return (
    <div className="mt-3 space-y-6">
      <div className="card p-5" aria-live="polite">
        <p className="font-semibold">
          So far: {r.finished_count} of {r.members_rated} finished
        </p>
        {r.avg_stars ? (
          <p className="mt-1 flex items-center gap-2">
            <Stars value={r.avg_stars} /> <span className="text-sm text-fg-muted">average among those who finished</span>
          </p>
        ) : (
          <p className="mt-1 text-sm text-fg-muted">The average shows once at least 3 people have finished. Add your rating under &ldquo;Your take on the book&rdquo;.</p>
        )}
      </div>

      <Together slug={slug} number={number} m={m} demo={demo} refresh={refresh} />
      <NextMeeting slug={slug} number={number} m={m} next={snap.next} meetingTime={meetingTime} titles={titles} demo={demo} refresh={refresh} />
    </div>
  );
}

type Saver = { slug: string; number: number; demo: boolean; refresh: () => Promise<void> };

/** Questions, who should read it and books mentioned: any member can edit, one Save for all three. */
function Together({ slug, number, m, demo, refresh }: Saver & { m: RecordSnapshot["meeting"] }) {
  const n = m.notes;
  const savedQuestions = clean(n?.questions ?? []);
  const savedWho = (n?.who_should_read ?? "").trim();
  const savedBooks = clean(n?.books_mentioned ?? []);
  const anything = savedQuestions.length > 0 || savedWho !== "" || savedBooks.length > 0;

  const [editing, setEditing] = useState(!anything);
  const [questions, setQuestions] = useState<string[]>(padQuestions(savedQuestions));
  const [who, setWho] = useState(savedWho);
  const [mentioned, setMentioned] = useState(savedBooks.join("\n"));
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  // Opens the fields with what is saved now (another member may have changed it since this page loaded).
  function open(addQuestion = false) {
    const q = padQuestions(savedQuestions);
    setQuestions(addQuestion && savedQuestions.length >= 2 && q.length < 5 ? [...q, ""] : q);
    setWho(savedWho);
    setMentioned(savedBooks.join("\n"));
    setError("");
    setEditing(true);
  }

  async function save() {
    if (demo) return setEditing(false);
    setPending(true);
    setError("");
    const ref = { slug, number };
    const q = clean(questions);
    const b = clean(mentioned.split("\n"));
    const jobs: Promise<{ ok: boolean; error?: string } | null>[] = [];
    if (q.join("\n") !== savedQuestions.join("\n")) jobs.push(saveNote(ref, { field: "questions", value: q }).catch(() => null));
    if (who.trim() !== savedWho) jobs.push(saveNote(ref, { field: "who_should_read", value: who.trim() }).catch(() => null));
    if (b.join("\n") !== savedBooks.join("\n")) jobs.push(saveNote(ref, { field: "books_mentioned", value: b }).catch(() => null));
    const results = await Promise.all(jobs);
    const failed = results.find((x) => !x?.ok);
    if (failed !== undefined) {
      setError(failed?.error ?? "Couldn't save. Check your connection and try again.");
    } else {
      await refresh();
      setEditing(false);
    }
    setPending(false);
  }

  if (!editing)
    return (
      <section className="card p-5" aria-labelledby="together">
        <h3 id="together" className="text-subheading">Together</h3>
        <SavedFacts className="mt-3" note="Any member can change these." onEdit={() => open()}>
          <Fact label="Questions the book raised" wide>
            {savedQuestions.length > 0 && (
              <ol className="list-decimal space-y-1 pl-5">
                {savedQuestions.map((q, i) => <li key={i}>{q}</li>)}
              </ol>
            )}
          </Fact>
          <Fact label="Who should read it" wide>{savedWho}</Fact>
          <Fact label="Books mentioned" wide>
            {savedBooks.length > 0 && (
              <ul className="list-fish space-y-1">
                {savedBooks.map((b, i) => <li key={i}>{b}</li>)}
              </ul>
            )}
          </Fact>
        </SavedFacts>
        {savedQuestions.length < 5 && (
          <button type="button" onClick={() => open(true)} className="btn-secondary btn-sm mt-3">
            + Add a question
          </button>
        )}
      </section>
    );

  return (
    <section className="card p-5" aria-labelledby="together">
      <h3 id="together" className="text-subheading">Together</h3>
      <p className="mt-1 text-sm text-fg-muted">Any member can fill these in. Everyone sees them once you save.</p>
      <form
        className="mt-5 space-y-6"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <fieldset>
          <legend className="label">Questions the book raised (2 to 5)</legend>
          <div className="space-y-2">
            {questions.map((q, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={q}
                  aria-label={`Question ${i + 1}`}
                  placeholder={i === 0 ? "e.g. What did the West get right that we've forgotten?" : undefined}
                  onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? e.target.value : x)))}
                  maxLength={300}
                  className="field resize-none"
                />
                {/* Put the questions in the order the club will discuss them (Jordan, 12 Dec). */}
                {questions.length > 1 && (
                  <div className="flex shrink-0 flex-col gap-1">
                    <button type="button" disabled={i === 0} onClick={() => setQuestions(move(questions, i, i - 1))} aria-label={`Move question ${i + 1} up`} className="icon-btn">
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
                    </button>
                    <button type="button" disabled={i === questions.length - 1} onClick={() => setQuestions(move(questions, i, i + 1))} aria-label={`Move question ${i + 1} down`} className="icon-btn">
                      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
          {questions.length < 5 && (
            <button type="button" onClick={() => setQuestions([...questions, ""])} className="mt-2 min-h-12 font-semibold underline">
              + Add a question
            </button>
          )}
        </fieldset>

        <div>
          <label htmlFor="who" className="label">Who should read it? (one line)</label>
          <input
            id="who"
            value={who}
            placeholder="e.g. Any dad who thinks history is boring"
            onChange={(e) => setWho(e.target.value)}
            maxLength={300}
            className="field"
          />
        </div>

        <div>
          <label htmlFor="mentioned" className="label">Books mentioned (one per line)</label>
          <textarea id="mentioned" rows={3} value={mentioned} onChange={(e) => setMentioned(e.target.value)} className="field" />
        </div>

        {error && <p role="alert" className="font-semibold">{error}</p>}
        <EditActions pending={pending} onCancel={anything ? () => setEditing(false) : undefined} />
      </form>
    </section>
  );
}

/** The next book and date: saved, it reads as the meeting it made, with Change. */
function NextMeeting({
  slug,
  number,
  m,
  next,
  meetingTime,
  titles,
  demo,
  refresh,
}: Saver & { m: RecordSnapshot["meeting"]; next: RecordSnapshot["next"]; meetingTime: string | null; titles: string[] }) {
  const n = m.notes;
  const savedTitle = n?.next_book_title ?? next?.book_title ?? "";
  const savedDate = n?.next_date ?? (next && !isUndated(next.date) ? next.date : "");
  const [editing, setEditing] = useState(!next);
  const [title, setTitle] = useState(savedTitle);
  const [date, setDate] = useState(savedDate);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  function open() {
    setTitle(savedTitle);
    setDate(savedDate);
    setError("");
    setEditing(true);
  }

  async function save() {
    if (demo) return setEditing(false);
    setPending(true);
    setError("");
    const r = await saveNote({ slug, number }, { field: "next_book", value: { title: title.trim(), date } }).catch(() => null);
    if (r?.ok) {
      await refresh();
      setEditing(false);
    } else {
      setError(r && !r.ok ? r.error : "Couldn't save. Check your connection and try again.");
    }
    setPending(false);
  }

  if (next && !editing)
    return (
      <section className="card p-5" aria-labelledby="next-meeting">
        <h3 id="next-meeting" className="text-subheading">Next book and date</h3>
        <SavedFacts className="mt-3" note={`Meeting No. ${next.number}, on the club page.`} onEdit={open} editLabel="Change">
          <Fact label="Next book">{next.book_title ?? "To be chosen"}</Fact>
          <Fact label="Date">
            {isUndated(next.date) ? "To be set" : `${formatDate(next.date)}${meetingTime ? ` at ${meetingTime}` : ""}`}
          </Fact>
        </SavedFacts>
      </section>
    );

  return (
    <section className="card p-5" aria-labelledby="next-meeting">
      <h3 id="next-meeting" className="text-subheading">Next book and date</h3>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <div>
          <label htmlFor="nextTitle" className="label">Next book</label>
          <input id="nextTitle" list="titles" value={title} onChange={(e) => setTitle(e.target.value)} className="field" autoComplete="off" />
          <datalist id="titles">
            {titles.map((t) => <option key={t} value={t} />)}
          </datalist>
        </div>
        <div>
          <label htmlFor="nextDate" className="label">Date{meetingTime ? ` (at ${meetingTime})` : ""}</label>
          <input id="nextDate" type="date" value={date} min={addDays(m.date, 1)} onChange={(e) => setDate(e.target.value)} className="field" />
        </div>
        <p className="text-sm text-fg-muted">No date yet? Leave it blank and decide it next time.</p>
        {error && <p role="alert" className="font-semibold">{error}</p>}
        <EditActions pending={pending} onCancel={next ? () => setEditing(false) : undefined} saveLabel="Save the next meeting" />
      </form>
    </section>
  );
}

/** The list with the item at `from` moved to `to`. */
function move<T>(xs: T[], from: number, to: number): T[] {
  const out = [...xs];
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  return out;
}
