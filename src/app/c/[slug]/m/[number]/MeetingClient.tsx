"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addQuestion, changeQuestion, rsvp, saveAttendance, saveMeetingDetails, saveReview } from "@/app/meeting-actions";
import { Stars } from "@/components/Stars";
import type { Answer, Question, Review, Rsvp } from "@/lib/meetings";

type Count = { yes: number; people: number; maybe: number; no: number };
type Props = {
  slug: string;
  number: number;
  past: boolean;
  /** The meeting day has come: reviews and attendance open. */
  started: boolean;
  attended: string[];
  reviews: Review[];
  myId: string;
  canRun: boolean;
  isOrganizer: boolean;
  forFamilies: boolean;
  rsvps: Rsvp[];
  count: Count;
  questions: Question[];
  starters: string[];
  members: { id: string; name: string }[];
  details: { place: string; start_time: string; host_id: string | null; video_url: string };
  defaults: { place: string; time: string; video_url: string };
  /** Online club: a video link instead of a place. */
  virtual: boolean;
};

const LABEL: Record<Answer, string> = { yes: "I'm coming", maybe: "Maybe", no: "Can't make it" };

export function MeetingClient(p: Props) {
  return (
    <div className="mt-6 space-y-6">
      {!p.past && <RsvpCard {...p} />}
      {p.started && <ReviewCard {...p} />}
      {p.started && <AttendanceCard {...p} />}
      {!(p.past && p.questions.length === 0) && <QuestionsCard {...p} />}
      {p.canRun && !p.past && <DetailsCard {...p} />}
    </div>
  );
}

function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  function run(fn: () => Promise<{ ok: true } | { ok: false; error: string }>, after?: () => void) {
    setError("");
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      after?.();
      router.refresh();
    });
  }
  return { pending, error, run };
}

function RsvpCard({ slug, number, myId, rsvps, count, forFamilies }: Props) {
  const mine = rsvps.find((r) => r.person_id === myId);
  const [guests, setGuests] = useState(mine?.guests ?? 0);
  const { pending, error, run } = useRun();
  const going = rsvps.filter((r) => r.answer === "yes");
  const maybe = rsvps.filter((r) => r.answer === "maybe");
  const no = rsvps.filter((r) => r.answer === "no");

  return (
    <section className="card p-5" aria-labelledby="rsvp">
      <h2 id="rsvp" className="text-subheading">Are you coming?</h2>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your answer">
        {(["yes", "maybe", "no"] as Answer[]).map((a) => (
          <button
            key={a}
            type="button"
            disabled={pending}
            aria-pressed={mine?.answer === a}
            onClick={() => run(() => rsvp(slug, number, a, guests))}
            className="chip"
          >
            {LABEL[a]}
          </button>
        ))}
      </div>
      {forFamilies && mine && mine.answer !== "no" && (
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="guests" className="text-sm">Bringing how many others (kids included)?</label>
          <select
            id="guests"
            value={guests}
            onChange={(e) => {
              const g = Number(e.target.value);
              setGuests(g);
              run(() => rsvp(slug, number, mine.answer, g));
            }}
            className="field w-20"
          >
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i} value={i}>{i}</option>
            ))}
          </select>
        </div>
      )}
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}

      <div className="mt-5 border-t border-line pt-4">
        <p className="font-semibold">
          {count.yes === 0
            ? "No one has said yes yet."
            : `${count.yes} coming${count.people > count.yes ? ` (${count.people} people in all)` : ""}`}
          {count.maybe > 0 && <span className="font-normal text-fg-muted"> · {count.maybe} maybe</span>}
        </p>
        {going.length > 0 && (
          <p className="mt-1 text-sm">
            {going.map((r) => (r.guests ? `${r.name} +${r.guests}` : r.name)).join(", ")}
          </p>
        )}
        {maybe.length > 0 && <p className="mt-1 text-sm text-fg-muted">Maybe: {maybe.map((r) => r.name).join(", ")}</p>}
        {no.length > 0 && <p className="mt-1 text-sm text-fg-muted">Can&rsquo;t make it: {no.map((r) => r.name).join(", ")}</p>}
      </div>
    </section>
  );
}

function QuestionsCard({ slug, number, past, myId, canRun, questions, starters }: Props) {
  const [text, setText] = useState("");
  const { pending, error, run } = useRun();
  const visible = questions.filter((q) => !q.hidden);
  const hidden = questions.filter((q) => q.hidden);

  return (
    <section className="card p-5" aria-labelledby="questions">
      <h2 id="questions" className="text-subheading">Questions for the discussion</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {past ? "What the club asked before this meeting." : "Add a question while you read. The group sees them before you meet."}
      </p>
      {visible.length > 0 ? (
        <ol className="mt-4 list-decimal space-y-3 pl-5">
          {visible.map((q) => (
            <QuestionItem key={q.id} q={q} mine={q.by_id === myId} canRun={canRun} onChange={(c) => run(() => changeQuestion(slug, number, q.id, c))} />
          ))}
        </ol>
      ) : (
        <p className="mt-4 text-fg-muted">No questions yet.</p>
      )}
      {canRun && hidden.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <p className="text-sm font-semibold">Hidden from members</p>
          <ul className="mt-2 space-y-2">
            {hidden.map((q) => (
              <QuestionItem key={q.id} q={q} mine={q.by_id === myId} canRun={canRun} onChange={(c) => run(() => changeQuestion(slug, number, q.id, c))} />
            ))}
          </ul>
        </div>
      )}
      {!past && (
        <form
          className="mt-5 space-y-2 border-t border-line pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => addQuestion(slug, number, text), () => setText(""));
          }}
        >
          <label htmlFor="newq" className="label">Your question</label>
          <textarea id="newq" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} rows={2} className="field" />
          {error && <p role="alert" className="font-semibold">{error}</p>}
          <button type="submit" disabled={pending || text.trim().length < 3} className="btn-primary">
            {pending ? "Adding…" : "Add question"}
          </button>
          {visible.length === 0 && (
            <div className="pt-3">
              <p className="text-sm text-fg-muted">Stuck? Start with one of these:</p>
              <ul className="mt-2 space-y-1">
                {starters.map((s) => (
                  <li key={s}>
                    <button type="button" onClick={() => setText(s)} className="text-left text-sm underline">
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </form>
      )}
    </section>
  );
}

function QuestionItem({ q, mine, canRun, onChange }: { q: Question; mine: boolean; canRun: boolean; onChange: (c: "hide" | "show" | "delete") => void }) {
  return (
    <li>
      <p className="serif text-lg leading-snug">{q.body}</p>
      <p className="mt-0.5 flex flex-wrap gap-3 text-xs text-fg-muted">
        <span>{mine ? "You" : q.by ?? "A former member"}</span>
        {canRun && (
          <button type="button" onClick={() => onChange(q.hidden ? "show" : "hide")} className="link">
            {q.hidden ? "Show" : "Hide"}
          </button>
        )}
        {(mine || canRun) && (
          <button type="button" onClick={() => onChange("delete")} className="link">
            Delete
          </button>
        )}
      </p>
    </li>
  );
}

function DetailsCard({ slug, number, isOrganizer, members, details, defaults, virtual }: Props) {
  const [place, setPlace] = useState(details.place);
  const [video, setVideo] = useState(details.video_url);
  const [time, setTime] = useState(details.start_time);
  const [host, setHost] = useState(details.host_id ?? "");
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useRun();

  return (
    <section className="card p-5" aria-labelledby="details">
      <h2 id="details" className="text-subheading">Meeting details</h2>
      <p className="mt-1 text-sm text-fg-muted">Only for this meeting. Leave blank to use the club&rsquo;s usual {virtual ? "video link" : "place"} and time.</p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(false);
          run(
            () => saveMeetingDetails(slug, number, { ...(virtual ? { video_url: video } : { place }), start_time: time, ...(isOrganizer ? { host_id: host || null } : {}) }),
            () => setSaved(true),
          );
        }}
      >
        {virtual ? (
          <div>
            <label htmlFor="mvideo" className="label">Video call link</label>
            <input
              id="mvideo"
              type="url"
              inputMode="url"
              value={video}
              onChange={(e) => setVideo(e.target.value)}
              placeholder={defaults.video_url || "https://zoom.us/j/…"}
              maxLength={500}
              className="field"
            />
            <p className="mt-1 text-sm text-fg-muted">Only if this meeting uses a different link. Members see it; the public never does.</p>
          </div>
        ) : (
          <div>
            <label htmlFor="mplace" className="label">Place</label>
            <input id="mplace" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={defaults.place} maxLength={160} className="field" />
          </div>
        )}
        <div>
          <label htmlFor="mtime" className="label">Start time</label>
          <input id="mtime" value={time} onChange={(e) => setTime(e.target.value)} placeholder={defaults.time || "10 AM"} maxLength={20} className="field w-40" />
        </div>
        {isOrganizer && (
          <div>
            <label htmlFor="mhost" className="label">Host</label>
            <select id="mhost" value={host} onChange={(e) => setHost(e.target.value)} className="field">
              <option value="">No host</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </select>
            <p className="mt-1 text-sm text-fg-muted">The host can change this meeting&rsquo;s {virtual ? "video link" : "place"}, time and questions.</p>
          </div>
        )}
        {error && <p role="alert" className="font-semibold">{error}</p>}
        <div className="flex items-center gap-3">
          <button type="submit" disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save details"}</button>
          {saved && !pending && <span role="status" className="text-sm">Saved.</span>}
        </div>
      </form>
    </section>
  );
}

function ReviewCard({ slug, number, myId, reviews }: Props) {
  const mine = reviews.find((r) => r.person_id === myId);
  const [finished, setFinished] = useState<boolean | null>(mine ? mine.finished : null);
  const [stars, setStars] = useState<number | null>(mine?.stars ?? null);
  const [text, setText] = useState(mine?.review ?? "");
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useRun();
  const others = reviews.filter((r) => r.person_id !== myId && (r.stars || r.review));

  return (
    <section className="card p-5" aria-labelledby="review">
      <h2 id="review" className="text-subheading">Your take on the book</h2>
      <p className="mt-1 text-sm text-fg-muted">Members see your name with your review. The club&rsquo;s average shows once three people have finished.</p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (finished === null) return;
          setSaved(false);
          run(() => saveReview(slug, number, { finished, stars, review: text }), () => setSaved(true));
        }}
      >
        <div className="flex flex-wrap gap-2" role="group" aria-label="Did you finish it?">
          <button type="button" className="chip" aria-pressed={finished === true} onClick={() => setFinished(true)}>I finished it</button>
          <button type="button" className="chip" aria-pressed={finished === false} onClick={() => { setFinished(false); setStars(null); }}>Didn&rsquo;t finish</button>
        </div>
        {finished && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" className="chip min-w-11 px-3" aria-pressed={stars === n} aria-label={`${n} ${n === 1 ? "star" : "stars"}`} onClick={() => setStars(n)}>
                {n}★
              </button>
            ))}
          </div>
        )}
        {finished !== null && (
          <div>
            <label htmlFor="rtext" className="label">A sentence or two <span className="font-normal text-fg-muted">(optional)</span></label>
            <textarea id="rtext" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={3} className="field" />
          </div>
        )}
        {error && <p role="alert" className="font-semibold">{error}</p>}
        {finished !== null && (
          <div className="flex items-center gap-3">
            <button type="submit" disabled={pending || (finished && !stars)} className="btn-primary">{pending ? "Saving…" : mine ? "Update" : "Save"}</button>
            {saved && !pending && <span role="status" className="text-sm">Saved.</span>}
          </div>
        )}
      </form>
      {others.length > 0 && (
        <ul className="mt-5 space-y-4 border-t border-line pt-4">
          {others.map((r) => (
            <li key={r.person_id}>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {r.name}
                {r.stars ? <Stars value={r.stars} size={14} /> : <span className="font-normal text-fg-muted">didn&rsquo;t finish</span>}
              </p>
              {r.review && <p className="serif mt-1 text-lg leading-snug">{r.review}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AttendanceCard({ slug, number, canRun, members, attended, rsvps }: Props) {
  const marked = attended.length > 0;
  const [picked, setPicked] = useState<string[]>(marked ? attended : rsvps.filter((r) => r.answer === "yes").map((r) => r.person_id));
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useRun();
  const names = members.filter((m) => attended.includes(m.id)).map((m) => m.name);

  if (!canRun) {
    return names.length ? (
      <section className="card p-5" aria-labelledby="came">
        <h2 id="came" className="text-subheading">Who came</h2>
        <p className="mt-2">{names.join(", ")}</p>
      </section>
    ) : null;
  }
  return (
    <section className="card p-5" aria-labelledby="came">
      <h2 id="came" className="text-subheading">Who came</h2>
      <p className="mt-1 text-sm text-fg-muted">{marked ? "Saved. Change it any time." : "Ticked from the RSVPs. Fix it to match who was there."}</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {members.map((m) => (
          <li key={m.id}>
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="check"
                checked={picked.includes(m.id)}
                onChange={(e) => setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)))}
              />
              <span>{m.name}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" disabled={pending} onClick={() => { setSaved(false); run(() => saveAttendance(slug, number, picked), () => setSaved(true)); }} className="btn-primary">
          {pending ? "Saving…" : `Save (${picked.length} came)`}
        </button>
        {saved && !pending && <span role="status" className="text-sm">Saved.</span>}
      </div>
    </section>
  );
}
