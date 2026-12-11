"use client";

import Link from "next/link";
import { Breadcrumbs, meetingCrumb } from "@/components/Breadcrumbs";
import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import { getRecord, saveNote, saveRating, type RecordSnapshot } from "@/app/actions";
import { Stars } from "@/components/Stars";
import { MeetingHeader } from "@/components/MeetingCard";
import { addDays, formatDate, isUndated } from "@/lib/dates";
import { QR_COLORS } from "@/design/brand";

type Ref = { slug: string; number: number; key: string };
type Field = "questions" | "who_should_read" | "books_mentioned" | "next_book";
type SaveState = "idle" | "saving" | "saved" | "error";

function deviceId() {
  try {
    let id = localStorage.getItem("ru-device");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("ru-device", id);
    }
    return id;
  } catch {
    return "nostorage-" + Math.random().toString(36).slice(2);
  }
}

function padQuestions(q: string[]) {
  const out = [...q];
  while (out.length < 2) out.push("");
  return out;
}

export function RecordClient({
  refInfo,
  chapterName,
  meetingTime,
  initial,
  demo = false,
  titles = [],
}: {
  refInfo: Ref;
  chapterName: string;
  meetingTime: string | null;
  initial: RecordSnapshot;
  /** The homepage's demo phone: shows `initial` as it is, never polls the server or saves. */
  demo?: boolean;
  /** Suggestions for the next book. Passed in so the 190 KB book list stays on the server. */
  titles?: string[];
}) {
  const [snap, setSnap] = useState(initial);
  const device = useRef("");
  const [finished, setFinished] = useState<boolean | null>(initial.myRating?.finished ?? null);
  const [stars, setStars] = useState<number | null>(initial.myRating?.stars ?? null);
  const [ratingState, setRatingState] = useState<SaveState>("idle");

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
  const [qr, setQr] = useState<string | null>(null);

  // Fields with unsaved local edits are never overwritten by polling.
  const dirty = useRef<Record<Field, boolean>>({ questions: false, who_should_read: false, books_mentioned: false, next_book: false });
  const timers = useRef<Partial<Record<Field, ReturnType<typeof setTimeout>>>>({});
  const versions = useRef<Record<Field, number>>({ questions: 0, who_should_read: 0, books_mentioned: 0, next_book: 0 });

  const applySnapshot = useCallback((s: RecordSnapshot) => {
    setSnap(s);
    const n = s.meeting.notes;
    if (!dirty.current.questions) setQuestions(padQuestions(n?.questions ?? []));
    if (!dirty.current.who_should_read) setWho(n?.who_should_read ?? "");
    if (!dirty.current.books_mentioned) setMentioned((n?.books_mentioned ?? []).join("\n"));
    if (!dirty.current.next_book && (n?.next_book_title || n?.next_date)) {
      setNextTitle(n?.next_book_title ?? "");
      setNextDate(n?.next_date ?? defaultDate);
    }
  }, [defaultDate]);

  useEffect(() => {
    if (demo) return;
    const id = deviceId();
    device.current = id;
    let alive = true;
    const poll = async () => {
      const s = await getRecord(refInfo, id).catch(() => null);
      if (!alive || !s) return;
      applySnapshot(s);
      if (s.myRating) {
        setFinished((f) => (f === null ? s.myRating!.finished : f));
        setStars((v) => (v === null ? s.myRating!.stars : v));
      }
    };
    poll();
    const t = setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, 5000);
    return () => {
      alive = false;
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refInfo.slug, refInfo.number, refInfo.key, applySnapshot, demo]);

  useEffect(() => {
    // The demo has no record code, so its QR code opens the club page instead.
    const url = demo
      ? `${window.location.origin}/c/${refInfo.slug}`
      : `${window.location.origin}/c/${refInfo.slug}/m/${refInfo.number}/record?k=${encodeURIComponent(refInfo.key)}`;
    QRCode.toDataURL(url, { margin: 1, width: 280, color: QR_COLORS })
      .then(setQr)
      .catch(() => setQr(null));
  }, [refInfo.slug, refInfo.number, refInfo.key, demo]);

  // Guests scanning the QR code need the club's record code in the link, even when a member opened it without one.
  function shareUrl() {
    return `${window.location.origin}/c/${refInfo.slug}/m/${refInfo.number}/record?k=${encodeURIComponent(refInfo.key)}`;
  }

  async function rate(f: boolean, s: number | null) {
    setFinished(f);
    setStars(s);
    if (f && !s) return; // wait for a star
    if (demo) return;
    setRatingState("saving");
    const r = await saveRating(refInfo, device.current || deviceId(), f, s).catch(() => null);
    if (r?.ok && r.snapshot) {
      setRatingState("saved");
      applySnapshot(r.snapshot);
    } else {
      setRatingState("error");
    }
  }

  async function persist(field: Field, value: unknown) {
    if (demo) return;
    const version = versions.current[field];
    setSaveStates((s) => ({ ...s, [field]: "saving" }));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await saveNote(refInfo, { field, value } as any).catch(() => null);
    if (r?.ok) {
      // Only accept the server's copy again if nothing was typed while saving.
      if (versions.current[field] === version) dirty.current[field] = false;
      setSaveStates((s) => ({ ...s, [field]: "saved" }));
      setError("");
      const fresh = await getRecord(refInfo, device.current).catch(() => null);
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
    <div className="page page-form pb-16 pt-6">
      {!demo && (
        <Breadcrumbs
          items={[{ label: chapterName || "Club", href: `/c/${refInfo.slug}` }, meetingCrumb(refInfo.slug, m), { label: "Record" }]}
          className="mb-4"
        />
      )}
      <p className="eyebrow">{chapterName} · Meeting record</p>
      <div className="mt-3">
        <MeetingHeader m={m} time={meetingTime} />
      </div>

      {/* 1. Each phone rates, anonymously */}
      <section className="card mt-6 p-5" aria-labelledby="yours">
        <h2 id="yours" className="text-heading">Your rating</h2>
        <p className="mt-1 text-sm text-fg-muted">Just you, on this phone. Never tied to your name.</p>
        <fieldset className="mt-4">
          <legend className="label">Did you finish it?</legend>
          <div className="grid grid-cols-2 gap-2">
            {[
              [true, "Yes"],
              [false, "Not yet"],
            ].map(([v, l]) => (
              <button
                key={String(v)}
                type="button"
                aria-pressed={finished === v}
                onClick={() => rate(v as boolean, v ? stars : null)}
                className="chip min-h-12"
              >
                {l as string}
              </button>
            ))}
          </div>
        </fieldset>
        {finished && (
          <fieldset className="mt-4">
            <legend className="label">Your stars</legend>
            <div className="flex justify-between gap-1" role="radiogroup" aria-label="Stars, 1 to 5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={stars === n}
                  aria-label={`${n} star${n > 1 ? "s" : ""}`}
                  onClick={() => rate(true, n)}
                  className="flex size-14 items-center justify-center rounded-md hover:bg-page"
                >
                  <svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"
                      fill={stars && n <= stars ? "var(--accent)" : "none"}
                      stroke={stars && n <= stars ? "var(--accent-deep)" : "var(--line-strong)"}
                      strokeWidth="1.5"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <p className="mt-3 min-h-6 text-sm" aria-live="polite">
          {ratingState === "saving" && "Saving…"}
          {ratingState === "saved" && "Saved. Tap again to change it."}
          {ratingState === "error" && <strong>Couldn&rsquo;t save. Try again.</strong>}
        </p>
        <div className="mt-2 rounded-md bg-page p-3" aria-live="polite">
          <p className="font-semibold">
            So far: {r.finished_count} of {r.members_rated} finished
          </p>
          {r.avg_stars ? (
            <p className="mt-1 flex items-center gap-2">
              <Stars value={r.avg_stars} /> <span className="text-sm text-fg-muted">average among those who finished</span>
            </p>
          ) : (
            <p className="mt-1 text-sm text-fg-muted">The average shows once at least 3 people have finished.</p>
          )}
        </div>
      </section>

      {/* 2. Shared fields, anyone can edit */}
      <section className="card mt-6 space-y-6 p-5" aria-labelledby="together">
        <div>
          <h2 id="together" className="text-heading">Together</h2>
          <p className="mt-1 text-sm text-fg-muted">Anyone can fill these in. Changes save as you type and show on everyone&rsquo;s phone.</p>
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

        <fieldset className="space-y-3 border-t border-line pt-5">
          <legend className="sr-only">Next meeting</legend>
          <h3 className="text-subheading">Next book and date</h3>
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
            <p className="text-sm text-fg-muted" aria-live="polite">
              On the club page: No. {snap.next.number}, {formatDate(snap.next.date)}
              {snap.next.book_title ? `, ${snap.next.book_title}` : ", book to be chosen"}.
            </p>
          )}
        </fieldset>

        {error && <p role="alert" className="font-semibold">{error}</p>}
      </section>

      <section className="card mt-6 p-5" aria-labelledby="share">
        <h2 id="share" className="text-subheading">Everyone on the same record</h2>
        <p className="mt-1 text-sm text-fg-muted">Have everyone scan this, or share the link.</p>
        {qr && <img src={qr} alt="QR code for this record" className="mx-auto mt-4 size-56 rounded-md" />}
        <button
          type="button"
          onClick={async () => {
            const url = shareUrl();
            if (navigator.share) await navigator.share({ title: "Meeting record", url }).catch(() => {});
            else await navigator.clipboard?.writeText(url);
          }}
          className="btn-secondary mt-4 w-full"
        >
          Share the link
        </button>
      </section>

      <Link href={`/c/${refInfo.slug}`} className="btn-secondary mt-6 w-full">
        Done: see the club page
      </Link>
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
