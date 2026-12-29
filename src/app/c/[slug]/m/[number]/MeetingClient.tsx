"use client";

import { useState, useTransition } from "react";
import { EditActions, Fact, SavedFacts } from "@/components/Saved";
import { useRouter } from "next/navigation";
import { addQuestion, changeQuestion, rsvp, saveAttendance, saveMeetingDetails, saveReview } from "@/app/meeting-actions";
import { Stars } from "@/components/Stars";
import type { Answer, Guest, Question, Review, Rsvp, Shown } from "@/lib/meetings";
import { ReviewQuote } from "@/components/ReviewQuote";
import { ShareReview } from "@/components/ShareReview";
import type { StoreLink } from "@/lib/store-links";
import { AddressInput, type AddressValue } from "@/components/AddressInput";

type Count = { yes: number; people: number; maybe: number; no: number };
type Props = {
  slug: string;
  number: number;
  past: boolean;
  /** The meeting day has come: reviews and attendance open. */
  started: boolean;
  attended: string[];
  /** Who the organizer or host ticked as having finished the book (half of a member's book-pick vote weight). */
  finishedMarked: string[];
  /** People who came but haven't joined yet (organizer or host sees their emails). */
  guests: Guest[];
  reviews: Review[];
  myId: string;
  myName: string;
  clubName: string;
  /** Where to share your review: the book's page on Goodreads, Amazon and the rest. Empty with no book. */
  shareLinks: StoreLink[];
  canRun: boolean;
  isOrganizer: boolean;
  forFamilies: boolean;
  rsvps: Rsvp[];
  count: Count;
  questions: Question[];
  members: { id: string; name: string }[];
  details: { place: string; start_time: string; host_id: string | null; address: string; video_url: string };
  defaults: { place: string; time: string; address: string; virtual: boolean; video_url: string };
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

      <div className="mt-5 pt-4">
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

function QuestionsCard({ slug, number, past, myId, canRun, questions }: Props) {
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
        <div className="mt-4 pt-3">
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
          className="mt-5 space-y-2 pt-4"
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
        </form>
      )}
    </section>
  );
}

function QuestionItem({ q, mine, canRun, onChange }: { q: Question; mine: boolean; canRun: boolean; onChange: (c: "hide" | "show" | "delete") => void }) {
  return (
    <li>
      <p className="serif text-subheading leading-snug">{q.body}</p>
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
  const virtual = defaults.virtual;
  const [place, setPlace] = useState(details.place);
  const [video, setVideo] = useState(details.video_url);
  const [address, setAddress] = useState<AddressValue>({ address: details.address, lat: null, lng: null });
  const [time, setTime] = useState(details.start_time);
  const [host, setHost] = useState(details.host_id ?? "");
  const [editing, setEditing] = useState(false);
  const { pending, error, run } = useRun();
  const usual = (v: string | null | undefined, d: string | null | undefined) =>
    v ? v : d ? <span className="text-fg-muted">{d} (the club&rsquo;s usual)</span> : null;
  const hostName = members.find((m) => m.id === details.host_id)?.name ?? null;

  if (!editing) {
    return (
      <section className="card p-5" aria-labelledby="details">
        <h2 id="details" className="text-subheading">Meeting details</h2>
        <SavedFacts className="mt-3" note="Only for this meeting." onEdit={() => setEditing(true)}>
          {virtual ? (
            <Fact label="Video call link">{usual(details.video_url, defaults.video_url)}</Fact>
          ) : (
            <>
              <Fact label="Name of location">{usual(details.place, defaults.place)}</Fact>
              <Fact label="Address (members only)">{usual(details.address, defaults.address)}</Fact>
            </>
          )}
          <Fact label="Start time">{usual(details.start_time, defaults.time)}</Fact>
          <Fact label="Host">{hostName ?? "No host"}</Fact>
        </SavedFacts>
      </section>
    );
  }

  return (
    <section className="card p-5" aria-labelledby="details">
      <h2 id="details" className="text-subheading">Meeting details</h2>
      <p className="mt-1 text-sm text-fg-muted">Only for this meeting. Leave blank to use the club&rsquo;s usual {virtual ? "video link" : "place"} and time.</p>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            () =>
              saveMeetingDetails(slug, number, {
                ...(virtual ? { video_url: video } : { place, address }),
                start_time: time,
                ...(isOrganizer ? { host_id: host || null } : {}),
              }),
            () => setEditing(false),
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
              placeholder={defaults.video_url ? `Usual: ${defaults.video_url}` : "e.g. https://zoom.us/j/…"}
              maxLength={500}
              className="field"
            />
            <p className="mt-1 text-sm text-fg-muted">Only if this meeting uses a different link. Members see it; the public never does.</p>
          </div>
        ) : (
          <>
          <div>
            <label htmlFor="mplace" className="label">Name of location <span className="font-normal text-fg-muted">(optional)</span></label>
            <input id="mplace" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={defaults.place ? `Usual: ${defaults.place}` : undefined} maxLength={160} className="field" />
          </div>
          <div>
            <label htmlFor="maddr" className="label">Address</label>
            <AddressInput id="maddr" value={address} onChange={setAddress} placeholder={defaults.address ? `Usual: ${defaults.address}` : "Start typing the street address"} />
            <p className="mt-1 text-sm text-fg-muted">Only members see it. Leave blank for the club&rsquo;s usual address.</p>
          </div>
          </>
        )}
        <div>
          <label htmlFor="mtime" className="label">Start time</label>
          <input id="mtime" value={time} onChange={(e) => setTime(e.target.value)} placeholder={defaults.time ? `Usual: ${defaults.time}` : "e.g. 10 AM"} maxLength={20} className="field w-40" />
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
        <EditActions pending={pending} onCancel={() => setEditing(false)} saveLabel="Save details" />
      </form>
    </section>
  );
}

/** What visitors see of your name: the first name only (the same rule as `firstName` in lib/meetings). */
const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

const SHOWN: [Shown, string][] = [
  ["name", "Everyone, with my first name"],
  ["anonymous", "Everyone, without my name"],
  ["members", "Only my club"],
];

function ReviewCard({ slug, number, myId, myName, clubName, reviews, shareLinks }: Props) {
  const mine = reviews.find((r) => r.person_id === myId);
  const [finished, setFinished] = useState<boolean | null>(mine ? mine.finished : null);
  const [stars, setStars] = useState<number | null>(mine?.stars ?? null);
  const [text, setText] = useState(mine?.review ?? "");
  const [shown, setShown] = useState<Shown>(mine?.shown ?? "name");
  const [editing, setEditing] = useState(!mine);
  const [saved, setSaved] = useState(false);
  const { pending, error, run } = useRun();
  const others = reviews.filter((r) => r.person_id !== myId && (r.stars || r.review));
  const save = (to: Shown, after?: () => void) => {
    if (finished === null) return;
    setSaved(false);
    run(() => saveReview(slug, number, { finished, stars, review: text, shown: to }), () => {
      setSaved(true);
      after?.();
    });
  };

  return (
    <section className="card p-5" aria-labelledby="review">
      <h2 id="review" className="text-subheading">Your take on the book</h2>
      {!editing && finished !== null ? (
        <div className="mt-4">
          {text.trim() ? (
            <>
              <p className="label">{shown === "members" ? "How your club sees it" : "How visitors see it"}</p>
              <div className="mt-2 rounded-lg border border-line bg-page p-4">
                <ReviewQuote r={{ text: text.trim(), by: shown === "anonymous" ? null : shown === "name" ? firstName(myName) : myName, club: clubName, stars }} />
              </div>
              {shareLinks.length > 0 && (
                <div className="mt-3">
                  <ShareReview links={shareLinks} review={text.trim()} stars={stars} />
                </div>
              )}
            </>
          ) : (
            <p className="flex items-center gap-2">
              {stars ? <Stars value={stars} size={16} label={`${stars} out of 5`} /> : <span className="text-fg-muted">Didn&rsquo;t finish</span>}
              <span className="text-sm text-fg-muted">Add a sentence or two to say why.</span>
            </p>
          )}
          {/* Stars alone show on the book's page too, so a stars-only take gets the same choice. */}
          {(text.trim() || stars) && (
            <fieldset className="mt-4">
              <legend className="label">Who sees it</legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {SHOWN.map(([v, label]) => (
                  <button key={v} type="button" className="chip" aria-pressed={shown === v} disabled={pending} onClick={() => { setShown(v); save(v); }}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-sm text-fg-muted">
                {shown === "members"
                  ? "Only members of your club see it, with your name."
                  : "It shows on this meeting's page and the book's page on Read Upstream. Members always see your full name."}
              </p>
            </fieldset>
          )}
          {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
          <div className="mt-4 flex items-center gap-3">
            <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>Edit my take</button>
            {saved && !pending && <span role="status" className="text-sm">Saved.</span>}
          </div>
        </div>
      ) : (
        <>
          <p className="mt-1 text-sm text-fg-muted">Your rating and review show on Read Upstream with your first name; you can change who sees them after you save. The club&rsquo;s average shows once three people have finished.</p>
          <form
            className="mt-4 space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              save(shown, () => setEditing(false));
            }}
          >
            <div className="flex flex-wrap gap-2" role="group" aria-label="Did you finish it?">
              <button type="button" className="chip" aria-pressed={finished === true} onClick={() => setFinished(true)}>I finished it</button>
              <button type="button" className="chip" aria-pressed={finished === false} onClick={() => { setFinished(false); setStars(null); }}>Didn&rsquo;t finish</button>
            </div>
            {finished && (
              <div className="flex flex-wrap gap-1" role="group" aria-label="Rating">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" className="chip min-w-11 px-3" aria-pressed={stars === n} aria-label={`Rate it ${n} out of 5`} onClick={() => setStars(n)}>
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
                {mine && <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>}
              </div>
            )}
          </form>
        </>
      )}
      {others.length > 0 && (
        <ul className="mt-5 space-y-4 pt-4">
          {others.map((r) => (
            <li key={r.person_id}>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {r.name}
                {r.stars ? <Stars value={r.stars} size={14} /> : <span className="font-normal text-fg-muted">didn&rsquo;t finish</span>}
              </p>
              {r.review && <p className="serif mt-1 text-subheading leading-snug">{r.review}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AttendanceCard({ slug, number, canRun, members, attended, finishedMarked, reviews, guests, rsvps }: Props) {
  const marked = attended.length > 0 || guests.length > 0;
  const [picked, setPicked] = useState<string[]>(marked ? attended : rsvps.filter((r) => r.answer === "yes").map((r) => r.person_id));
  // Finished the book: ticked here, or said so in their own review.
  const selfFinished = new Set(reviews.filter((r) => r.finished).map((r) => r.person_id));
  const [done, setDone] = useState<string[]>(finishedMarked);
  const finishedNames = members.filter((m) => attended.includes(m.id) && (finishedMarked.includes(m.id) || selfFinished.has(m.id))).map((m) => m.name);
  const [extra, setExtra] = useState<{ name: string; email: string }[]>(guests.map((g) => ({ name: g.name, email: g.email ?? "" })));
  const [editing, setEditing] = useState(!marked);
  const { pending, error, run } = useRun();
  const names = [...members.filter((m) => attended.includes(m.id)).map((m) => m.name), ...guests.map((g) => g.name)];
  const filled = extra.filter((g) => g.name.trim() || g.email.trim());
  const count = picked.length + filled.length;

  if (!canRun) {
    return names.length ? (
      <section className="card p-5" aria-labelledby="came">
        <h2 id="came" className="text-subheading">Who came</h2>
        <p className="mt-2">{names.join(", ")}</p>
      </section>
    ) : null;
  }
  if (!editing) {
    return (
      <section className="card p-5" aria-labelledby="came">
        <h2 id="came" className="text-subheading">Who came</h2>
        <SavedFacts
          className="mt-3"
          onEdit={() => {
            setPicked(attended);
            setDone(finishedMarked);
            setExtra(guests.map((g) => ({ name: g.name, email: g.email ?? "" })));
            setEditing(true);
          }}
        >
          <Fact label={`${names.length} came`} wide>{names.join(", ")}</Fact>
          <Fact label={`${finishedNames.length} finished the book`} wide>{finishedNames.join(", ") || "Nobody marked yet"}</Fact>
          {guests.length > 0 && (
            <Fact label="Not in the club here yet" wide>
              {guests.map((g) => (g.email ? `${g.name} (${g.email})` : g.name)).join(", ")}
            </Fact>
          )}
        </SavedFacts>
      </section>
    );
  }
  const setRow = (i: number, patch: Partial<{ name: string; email: string }>) => setExtra((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <section className="card p-5" aria-labelledby="came">
      <h2 id="came" className="text-subheading">Who came</h2>
      <p className="mt-1 text-sm text-fg-muted">{marked ? "Tick who was there." : "Ticked from the RSVPs. Fix it to match who was there."}</p>
      <p className="help">Tick &ldquo;finished&rdquo; for those who finished the book. It counts toward their vote in book picks, as does saying so in their own review.</p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {members.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4">
            <label className="flex min-h-11 cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                className="check"
                checked={picked.includes(m.id)}
                onChange={(e) => {
                  setPicked((p) => (e.target.checked ? [...p, m.id] : p.filter((x) => x !== m.id)));
                  if (!e.target.checked) setDone((d) => d.filter((x) => x !== m.id));
                }}
              />
              <span>{m.name}</span>
            </label>
            {picked.includes(m.id) && (
              <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="check"
                  checked={done.includes(m.id) || selfFinished.has(m.id)}
                  disabled={selfFinished.has(m.id)}
                  onChange={(e) => setDone((d) => (e.target.checked ? [...d, m.id] : d.filter((x) => x !== m.id)))}
                />
                <span>finished{selfFinished.has(m.id) ? " (their review says so)" : ""}</span>
              </label>
            )}
          </li>
        ))}
      </ul>
      <div className="mt-5">
        <p className="font-semibold">Someone who came isn&rsquo;t a member yet?</p>
        <p className="help">Add their name. With their email, this meeting counts for them as soon as they join the club.</p>
        {extra.length > 0 && (
          <ul className="mt-3 space-y-3">
            {extra.map((g, i) => (
              <li key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <div>
                  <label htmlFor={`gn${i}`} className="label">Name</label>
                  <input id={`gn${i}`} value={g.name} onChange={(e) => setRow(i, { name: e.target.value })} className="field" maxLength={80} autoComplete="off" />
                </div>
                <div>
                  <label htmlFor={`ge${i}`} className="label">
                    Email <span className="font-normal text-fg-muted">(optional)</span>
                  </label>
                  <input id={`ge${i}`} type="email" value={g.email} onChange={(e) => setRow(i, { email: e.target.value })} className="field" maxLength={254} autoComplete="off" />
                </div>
                <button type="button" onClick={() => setExtra((xs) => xs.filter((_, j) => j !== i))} className="btn-quiet min-h-11">
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={() => setExtra((xs) => [...xs, { name: "", email: "" }])} className="btn-secondary mt-3">
          Add someone
        </button>
      </div>
      {error && <p role="alert" className="mt-2 font-semibold">{error}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending}
          onClick={() => run(() => saveAttendance(slug, number, picked, filled.map((g) => ({ name: g.name, email: g.email || null })), done), () => setEditing(false))}
          className="btn-primary"
        >
          {pending ? "Saving…" : `Save (${count} came)`}
        </button>
        {marked && <button type="button" disabled={pending} onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>}
      </div>
    </section>
  );
}
