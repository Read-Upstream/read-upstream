"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addQuestion, changeQuestion, rsvp, saveMeetingDetails } from "@/app/meeting-actions";
import type { Answer, Question, Rsvp } from "@/lib/meetings";

type Count = { yes: number; people: number; maybe: number; no: number };
type Props = {
  slug: string;
  number: number;
  past: boolean;
  myId: string;
  canRun: boolean;
  isOrganizer: boolean;
  forFamilies: boolean;
  rsvps: Rsvp[];
  count: Count;
  questions: Question[];
  starters: string[];
  members: { id: string; name: string }[];
  details: { place: string; start_time: string; host_id: string | null };
  defaults: { place: string; time: string };
};

const LABEL: Record<Answer, string> = { yes: "I'm coming", maybe: "Maybe", no: "Can't make it" };

export function MeetingClient(p: Props) {
  return (
    <div className="mt-6 space-y-6">
      {!p.past && <RsvpCard {...p} />}
      <QuestionsCard {...p} />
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
            className={mine?.answer === a ? "btn-primary" : "btn-secondary"}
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

function DetailsCard({ slug, number, isOrganizer, members, details, defaults }: Props) {
  const [place, setPlace] = useState(details.place);
  const [time, setTime] = useState(details.start_time);
  const [host, setHost] = useState(details.host_id ?? "");
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useRun();

  return (
    <section className="card p-5" aria-labelledby="details">
      <h2 id="details" className="text-subheading">Meeting details</h2>
      <p className="mt-1 text-sm text-fg-muted">Only for this meeting. Leave blank to use the club&rsquo;s usual place and time.</p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSaved(false);
          run(
            () => saveMeetingDetails(slug, number, { place, start_time: time, ...(isOrganizer ? { host_id: host || null } : {}) }),
            () => setSaved(true),
          );
        }}
      >
        <div>
          <label htmlFor="mplace" className="label">Place</label>
          <input id="mplace" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={defaults.place} maxLength={160} className="field" />
        </div>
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
            <p className="mt-1 text-sm text-fg-muted">The host can change this meeting&rsquo;s place, time and questions.</p>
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
