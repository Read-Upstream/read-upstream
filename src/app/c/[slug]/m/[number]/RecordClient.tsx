"use client";

import { useEffect, useRef, useState } from "react";
import { getRecord, saveNote, type RecordSnapshot } from "@/app/actions";
import { Stars } from "@/components/Stars";
import { addDays, formatDate, isUndated } from "@/lib/dates";

type Field = "questions" | "who_should_read" | "books_mentioned" | "next_book";
type SaveState = "idle" | "saving" | "saved" | "error";

function padQuestions(q: string[]) {
  const out = [...q];
  while (out.length < 2) out.push("");
  return out;
}

/**
 * The meeting record, filled in together by signed-in members on the meeting page.
 * Stars and reviews are each member's own, in "Your take on the book" above; this is the shared part.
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

  const notes = initial.meeting.notes;
  // No date filled in for them: many clubs decide the next date together at the end of the meeting.
  const defaultDate = "";
  const knownNext = initial.next && !isUndated(initial.next.date) ? initial.next.date : "";
  const [questions, setQuestions] = useState<string[]>(padQuestions(notes?.questions ?? []));
  const [who, setWho] = useState(notes?.who_should_read ?? "");
  const [mentioned, setMentioned] = useState((notes?.books_mentioned ?? []).join("\n"));
  const [nextTitle, setNextTitle] = useState(notes?.next_book_title ?? initial.next?.book_title ?? "");
  const [nextDate, setNextDate] = useState(notes?.next_date ?? (knownNext || defaultDate));
  const [saveStates, setSaveStates] = useState<Record<Field, SaveState>>({
    questions: "idle",
    who_should_read: "idle",
    books_mentioned: "idle",
    next_book: "idle",
  });
  const [error, setError] = useState("");
  // Once the next meeting is saved it shows as a summary with Change, not a form that looks unsaved (Jordan, 11 Dec).
  const [editingNext, setEditingNext] = useState(!initial.next);

  // Fields with unsaved local edits are never overwritten by polling.
  const dirty = useRef<Record<Field, boolean>>({ questions: false, who_should_read: false, books_mentioned: false, next_book: false });
  const timers = useRef<Partial<Record<Field, ReturnType<typeof setTimeout>>>>({});
  const versions = useRef<Record<Field, number>>({ questions: 0, who_should_read: 0, books_mentioned: 0, next_book: 0 });

  function applySnapshot(s: RecordSnapshot) {
    setSnap(s);
    const n = s.meeting.notes;
    if (!dirty.current.questions) setQuestions(padQuestions(n?.questions ?? []));
    if (!dirty.current.who_should_read) setWho(n?.who_should_read ?? "");
    if (!dirty.current.books_mentioned) setMentioned((n?.books_mentioned ?? []).join("\n"));
    if (!dirty.current.next_book && (n?.next_book_title || n?.next_date)) {
      setNextTitle(n?.next_book_title ?? "");
      setNextDate(n?.next_date ?? defaultDate);
    }
  }

  useEffect(() => {
    if (demo) return;
    let alive = true;
    const poll = async () => {
      const s = await getRecord({ slug, number }).catch(() => null);
      if (alive && s) applySnapshot(s);
    };
    const t = setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [slug, number, demo]);

  async function persist(field: Field, value: unknown) {
    if (demo) return;
    const version = versions.current[field];
    setSaveStates((s) => ({ ...s, [field]: "saving" }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await saveNote(ref, { field, value } as any).catch(() => null);
    if (r?.ok) {
      // Only accept the server's copy again if nothing was typed while saving.
      if (versions.current[field] === version) dirty.current[field] = false;
      setSaveStates((s) => ({ ...s, [field]: "saved" }));
      setError("");
      if (field === "next_book") setEditingNext(false);
      const fresh = await getRecord(ref).catch(() => null);
      if (fresh) applySnapshot(fresh);
    } else {
      setSaveStates((s) => ({ ...s, [field]: "error" }));
      setError(r && !r.ok ? r.error : "Couldn't save. Check your connection and try again.");
    }
  }

  function edit(field: Exclude<Field, "next_book">, value: unknown, delay = 1200) {
    dirty.current[field] = true;
    versions.current[field] += 1;
    setSaveStates((s) => ({ ...s, [field]: "idle" }));
    clearTimeout(timers.current[field]);
    timers.current[field] = setTimeout(() => persist(field, value), delay);
  }

  function flush(field: Exclude<Field, "next_book">, value: unknown) {
    if (!dirty.current[field]) return;
    clearTimeout(timers.current[field]);
    persist(field, value);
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

      {/* Shared fields: any member can edit */}
      <section className="card space-y-6 p-5" aria-labelledby="together">
        <div>
          <h3 id="together" className="text-subheading">Together</h3>
          <p className="mt-1 text-sm text-fg-muted">Any member can fill these in. Changes save as you type and show on everyone&rsquo;s phone.</p>
        </div>

        <fieldset>
          <legend className="label">Questions the book raised (2 to 5)</legend>
          <div className="space-y-2">
            {questions.map((q, i) => (
              <textarea
                key={i}
                rows={2}
                value={q}
                aria-label={`Question ${i + 1}`}
                placeholder={i === 0 ? "e.g. What did the West get right that we've forgotten?" : undefined}
                onChange={(e) => {
                  const next = questions.map((x, j) => (j === i ? e.target.value : x));
                  setQuestions(next);
                  edit("questions", next);
                }}
                onBlur={() => flush("questions", questions)}
                className="field resize-none"
              />
            ))}
          </div>
          {questions.length < 5 && (
            <button
              type="button"
              onClick={() => setQuestions([...questions, ""])}
              className="mt-2 min-h-12 font-semibold underline"
            >
              + Add a question
            </button>
          )}
          <SaveNote s={saveStates.questions} />
        </fieldset>

        <div>
          <label htmlFor="who" className="label">Who should read it? (one line)</label>
          <input
            id="who"
            value={who}
            placeholder="e.g. Any dad who thinks history is boring"
            onChange={(e) => {
              setWho(e.target.value);
              edit("who_should_read", e.target.value);
            }}
            onBlur={() => flush("who_should_read", who)}
            className="field"
          />
          <SaveNote s={saveStates.who_should_read} />
        </div>

        <div>
          <label htmlFor="mentioned" className="label">Books mentioned (one per line)</label>
          <textarea
            id="mentioned"
            rows={3}
            value={mentioned}
            onChange={(e) => {
              setMentioned(e.target.value);
              edit("books_mentioned", e.target.value.split("\n"));
            }}
            onBlur={() => flush("books_mentioned", mentioned.split("\n"))}
            className="field"
          />
          <SaveNote s={saveStates.books_mentioned} />
        </div>

        <fieldset className="space-y-3 pt-5">
          <legend className="sr-only">Next meeting</legend>
          <h3 className="text-subheading">Next book and date</h3>
          {snap.next && !editingNext ? (
            <div className="space-y-3">
              <p className="font-semibold" aria-live="polite">
                Saved: No. {snap.next.number},{" "}
                {isUndated(snap.next.date) ? "date to be set" : formatDate(snap.next.date)}
                {snap.next.book_title ? `, ${snap.next.book_title}` : ", book to be chosen"}.
              </p>
              <p className="text-sm text-fg-muted">It&rsquo;s on the club page.</p>
              <button type="button" onClick={() => setEditingNext(true)} className="btn-secondary">
                Change
              </button>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="nextTitle" className="label">Next book</label>
                <input
                  id="nextTitle"
                  list="titles"
                  value={nextTitle}
                  onChange={(e) => {
                    dirty.current.next_book = true;
                    versions.current.next_book += 1;
                    setNextTitle(e.target.value);
                    setSaveStates((s) => ({ ...s, next_book: "idle" }));
                  }}
                  className="field"
                  autoComplete="off"
                />
                <datalist id="titles">
                  {titles.map((t) => <option key={t} value={t} />)}
                </datalist>
              </div>
              <div>
                <label htmlFor="nextDate" className="label">Date{meetingTime ? ` (at ${meetingTime})` : ""}</label>
                <input
                  id="nextDate"
                  type="date"
                  value={nextDate}
                  min={addDays(m.date, 1)}
                  onChange={(e) => {
                    dirty.current.next_book = true;
                    versions.current.next_book += 1;
                    setNextDate(e.target.value);
                    setSaveStates((s) => ({ ...s, next_book: "idle" }));
                  }}
                  className="field"
                />
              </div>
              <button
                type="button"
                disabled={saveStates.next_book === "saving" || (!nextDate && !nextTitle.trim())}
                onClick={() => persist("next_book", { title: nextTitle.trim(), date: nextDate })}
                className="btn-primary w-full"
              >
                {saveStates.next_book === "saving" ? "Saving…" : "Save the next meeting"}
              </button>
              <p className="text-sm text-fg-muted">No date yet? Leave it blank and decide it next time.</p>
              {snap.next && (
                <button type="button" onClick={() => {
                    dirty.current.next_book = false;
                    applySnapshot(snap);
                    setEditingNext(false);
                  }}
                  className="min-h-12 font-semibold underline">
                  Keep it as it is
                </button>
              )}
            </>
          )}
        </fieldset>

        {error && <p role="alert" className="font-semibold">{error}</p>}
      </section>
    </div>
  );
}

function SaveNote({ s }: { s: SaveState }) {
  return (
    <p className="mt-1 min-h-5 text-xs text-fg-muted" aria-live="polite">
      {s === "saving" ? "Saving…" : s === "saved" ? "Saved" : s === "error" ? "Not saved" : ""}
    </p>
  );
}
