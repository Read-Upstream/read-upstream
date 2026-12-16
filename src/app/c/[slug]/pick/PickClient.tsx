"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookCarousel } from "@/components/BookCarousel";
import { BookPicker, type PickedBook } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { WeightedVotingTip } from "@/components/WeightedVoting";
import { SavedFacts, Fact } from "@/components/Saved";
import { formatDate } from "@/lib/dates";
import { LONG_ALLOWED, MIN_WEIGHT, lengthCheck, lengthLabel, type Basis } from "@/lib/pick-math";
import type { PickRules } from "@/lib/db";
import { bookLength, breakTie, cancelPick, proposeThree, startPick, votePick } from "@/app/pick-actions";

type Option = { id: string; title: string; author: string | null; cover: string | null; note: string | null; pages: number | null; hours: number | null };
export type Ballot = { id: string; name: string; weight: number; first: string; last: string };
export type ResultView = {
  id: string;
  date: string;
  proposer: string;
  winnerId: string | null;
  meetingNumber: number | null;
  voters: number;
  books: { id: string; title: string; author: string | null; cover: string | null; score: number; firsts: number; lasts: number }[];
  ballots: Ballot[];
};
export type PickView = {
  slug: string;
  forKids: boolean;
  /** The club picks by turns (Edit club). */
  on: boolean;
  meId: string;
  isOrganizer: boolean;
  rules: PickRules;
  members: { id: string; name: string }[];
  current: {
    id: string;
    status: "proposing" | "voting" | "tied";
    proposerId: string | null;
    proposer: string | null;
    /** The proposer's earned share of picks when the pick started. */
    earned: number | null;
    started: string;
    ends: string | null;
    /** The meeting voting closes at, 6 hours after it starts. */
    closesAt: number | null;
    voted: number;
    ballots: Ballot[];
    totals: { id: string; score: number; firsts: number; lasts: number }[];
    options: Option[];
    myVote: { first: string; last: string; weight: number } | null;
    tied: string[];
  } | null;
  results: ResultView[];
  weights: { person_id: string; name: string; came: number; finished: number; of: number; ever: number; weight: number; basis: Basis; earned: number; had: number; place: number }[];
  /** Who proposes if a pick starts now (first in line who came to the latest meeting), and who's next after them. */
  up: { id: string; name: string } | null;
  runnerUp: { id: string; name: string } | null;
  marked: number;
  drawFrom: { number: number; came: number } | null;
  markFirst: number | null;
  /** The proposer is still a member (else an organizer breaks a tie). */
  proposerHere: boolean;
  proposals: { id: string; title: string; author: string | null; cover: string | null; by: string | null }[];
};

const pct = (n: number) => (n > 0 && n < 0.01 ? "under 1%" : `${Math.round(n * 100)}%`);
const signed = (n: number) => (n > 0 ? `+${n.toFixed(2)}` : n.toFixed(2));
/** "At least 2 of the 3 must be 300 pages or shorter." / "Every book must be 300 pages or shorter." */
const lengthRule = (r: PickRules) =>
  r.limit == null
    ? ""
    : r.rule === "hard"
      ? `Every book must be ${limitLabel(r)} or shorter.`
      : `At least ${3 - LONG_ALLOWED} of the three must be ${limitLabel(r)} or shorter; one may run long.`;
const limitLabel = (r: PickRules) => (r.limit == null ? null : r.measure === "pages" ? `${r.limit} pages` : `${r.limit} hours of audiobook`);

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (fn: () => Promise<{ ok: true } | { ok: false; error: string }>, done?: () => void) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return setError(r.error);
      setError("");
      done?.();
      router.refresh();
    });
  return { pending, error, run };
}

export function PickClient({ v }: { v: PickView }) {
  const latest = !v.current ? v.results[0] ?? null : null;
  const earlier = v.results.filter((r) => r !== latest);
  return (
    <div className="space-y-12">
      {!v.on && (
        <p className="card p-5">
          This club picks its books another way right now.{" "}
          {v.isOrganizer ? (
            <>
              Switch to <span className="font-semibold">taking turns</span> in{" "}
              <Link href={`/c/${v.slug}/organize#picking`} className="link">Edit club</Link> to use it.
            </>
          ) : (
            "An organizer can switch it on in Edit club."
          )}
        </p>
      )}
      {v.on && <Current v={v} />}
      {latest && <Result r={latest} slug={v.slug} meId={v.meId} title="The last pick" />}
      <Weights v={v} />
      {earlier.length > 0 && (
        <section aria-labelledby="earlier">
          <h2 id="earlier" className="text-heading">Earlier picks</h2>
          <div className="mt-4 space-y-8">
            {earlier.map((r) => (
              <Result key={r.id} r={r} slug={v.slug} meId={v.meId} compact />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

// ---------- The pick under way ----------

function Current({ v }: { v: PickView }) {
  const cur = v.current;
  const act = useAct();
  if (!cur)
    return (
      <section aria-labelledby="now" className="card p-5">
        <h2 id="now" className="text-subheading">
          {v.up ? `${v.up.id === v.meId ? "You're" : `${v.up.name} is`} next to propose` : "No pick under way"}
        </h2>
        <p className="mt-1 text-sm text-fg-muted">
          {v.runnerUp ? `Runner-up: ${v.runnerUp.name}, if ${v.up?.name ?? "they"} can't come. ` : ""}
          {v.markFirst != null
            ? `The proposer must be at the meeting: mark who came to No. ${v.markFirst} first.`
            : v.drawFrom
              ? `Next in line by earned share, among the ${v.drawFrom.came} who came to No. ${v.drawFrom.number}.`
              : "Next in line by earned share (the table below)."}
        </p>
        {v.isOrganizer ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {v.markFirst != null ? (
              <Link href={`/c/${v.slug}/m/${v.markFirst}`} className="btn-primary">Mark who came to No. {v.markFirst}</Link>
            ) : (
              <button type="button" disabled={act.pending} onClick={() => act.run(() => startPick(v.slug))} className="btn-primary">
                {act.pending ? "Starting…" : `Start the pick${v.up ? ` with ${v.up.name}` : ""}`}
              </button>
            )}
          </div>
        ) : (
          <p className="mt-3">An organizer starts the pick at the meeting.</p>
        )}
        {act.error && <p role="alert" className="mt-3 font-semibold">{act.error}</p>}
      </section>
    );

  const mine = cur.proposerId === v.meId;
  const how = `Next in line on ${formatDate(cur.started, { year: false })}${cur.earned != null ? `, with ${pct(cur.earned)} of the picks earned` : ""}.`;

  return (
    <section aria-labelledby="now" className="space-y-5">
      {cur.status === "proposing" && (
        <div className="card p-5">
          <h2 id="now" className="text-subheading">{mine ? "Your turn to propose three books" : `${cur.proposer ?? "A member"}’s turn to propose`}</h2>
          <p className="mt-1 text-sm text-fg-muted">
            {how}
            {limitLabel(v.rules) && ` ${lengthRule(v.rules)}`}
          </p>
          {mine ? (
            <ProposeForm v={v} roundId={cur.id} />
          ) : (
            <p className="mt-3">Voting opens once they&rsquo;ve chosen. Got an idea? Add it to the club&rsquo;s proposed books.</p>
          )}
          {v.isOrganizer && <OrganizerTools v={v} />}
        </div>
      )}
      {cur.status === "voting" && <Vote v={v} />}
      {cur.status === "tied" && <Tie v={v} />}
    </section>
  );
}

/** Organizers can only call a pick off (the draw and the votes stand as they are). */
function OrganizerTools({ v }: { v: PickView }) {
  const cur = v.current!;
  const act = useAct();
  return (
    <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
      <button type="button" disabled={act.pending} onClick={() => act.run(() => cancelPick(v.slug, cur.id))} className="link">
        Cancel this pick
      </button>
      {act.error && <p role="alert" className="w-full font-semibold">{act.error}</p>}
    </div>
  );
}

type Slot = { book: PickedBook | null; proposalId: string; pages: string; hours: string; note: string; looking: boolean };
const EMPTY: Slot = { book: null, proposalId: "", pages: "", hours: "", note: "", looking: false };

function ProposeForm({ v, roundId }: { v: PickView; roundId: string }) {
  const act = useAct();
  const [slots, setSlots] = useState<Slot[]>([EMPTY, EMPTY, EMPTY]);
  const set = (i: number, patch: Partial<Slot>) => setSlots((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const measure = v.rules.measure;
  const num = (s: string) => (s.trim() && Number(s) > 0 ? Number(s) : null);
  const check = lengthCheck(slots.map((s) => ({ pages: num(s.pages), hours: num(s.hours) })), measure, v.rules.limit, v.rules.rule);
  const ready = slots.every((s) => s.book);

  function choose(i: number, book: PickedBook | null, proposalId = "") {
    set(i, { book, proposalId, pages: "", hours: "", looking: Boolean(book) });
    if (!book) return;
    bookLength(book.title, book.author)
      .then((len) => set(i, { pages: len.pages ? String(len.pages) : "", hours: len.hours ? String(len.hours) : "", looking: false }))
      .catch(() => set(i, { looking: false }));
  }

  function submit() {
    if (!ready) return;
    act.run(() =>
      proposeThree(
        v.slug,
        roundId,
        slots.map((s) => ({ title: s.book!.title, author: s.book!.author, note: s.note, pages: num(s.pages), hours: num(s.hours), proposalId: s.proposalId || null })),
      ),
    );
  }

  return (
    <div className="mt-5 space-y-6">
      {slots.map((s, i) => {
        const len = { pages: num(s.pages), hours: num(s.hours) };
        const over = v.rules.limit != null && (measure === "pages" ? len.pages : len.hours) != null && (measure === "pages" ? len.pages! : len.hours!) > v.rules.limit;
        return (
          <fieldset key={i} className="card space-y-3 p-4">
            <legend className="px-1 font-semibold">Book {i + 1}</legend>
            {v.proposals.length > 0 && (
              <div>
                <label htmlFor={`from-${i}`} className="label">From the club&rsquo;s proposed books</label>
                <select
                  id={`from-${i}`}
                  value={s.proposalId}
                  onChange={(e) => {
                    const p = v.proposals.find((x) => x.id === e.target.value);
                    choose(i, p ? { title: p.title, author: p.author ?? "", cover: p.cover ?? undefined } : null, p?.id ?? "");
                  }}
                  className="field"
                >
                  <option value="">Choose one, or find any book below</option>
                  {v.proposals.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}{p.author ? ` · ${p.author}` : ""}{p.by ? ` · from ${p.by}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {!s.proposalId && <BookPicker forKids={v.forKids} showTop={false} value={s.book} onPick={(b) => choose(i, b)} />}
            {s.book && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor={`pages-${i}`} className="label">
                    Pages {measure !== "pages" && <span className="font-normal text-fg-muted">(optional)</span>}
                  </label>
                  <input id={`pages-${i}`} inputMode="numeric" value={s.pages} onChange={(e) => set(i, { pages: e.target.value.replace(/[^0-9]/g, "") })} className="field" />
                </div>
                <div>
                  <label htmlFor={`hours-${i}`} className="label">
                    Audiobook hours {measure !== "hours" && <span className="font-normal text-fg-muted">(optional)</span>}
                  </label>
                  <input id={`hours-${i}`} inputMode="decimal" value={s.hours} onChange={(e) => set(i, { hours: e.target.value.replace(/[^0-9.]/g, "") })} className="field" />
                </div>
                {s.looking && <p className="help sm:col-span-2">Looking up the length…</p>}
                {!s.looking && <p className="help sm:col-span-2">Check these against your edition. Audiobook hours as Audible lists them.</p>}
                {over && <p className="text-sm font-semibold sm:col-span-2">Longer than {limitLabel(v.rules)}. {v.rules.rule === "hard" ? "Choose a shorter book." : "One book may be."}</p>}
                <div className="sm:col-span-2">
                  <label htmlFor={`note-${i}`} className="label">Why this one? <span className="font-normal text-fg-muted">(optional)</span></label>
                  <input id={`note-${i}`} value={s.note} maxLength={280} onChange={(e) => set(i, { note: e.target.value })} className="field" />
                </div>
              </div>
            )}
          </fieldset>
        );
      })}
      {ready && !check.ok && <p role="alert" className="font-semibold">{check.message}</p>}
      {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={act.pending || !ready || !check.ok} onClick={submit} className="btn-primary">
          {act.pending ? "Opening voting…" : "Open voting"}
        </button>
        <span className="text-sm text-fg-muted">Voting stays open until 6 hours after the next meeting starts.</span>
      </div>
    </div>
  );
}

function Vote({ v }: { v: PickView }) {
  const cur = v.current!;
  const act = useAct();
  const [editing, setEditing] = useState(!cur.myVote);
  const [first, setFirst] = useState(cur.myVote?.first ?? "");
  const [last, setLast] = useState(cur.myVote?.last ?? "");
  const myWeight = v.weights.find((w) => w.person_id === v.meId)?.weight ?? MIN_WEIGHT;
  const title = (id: string) => cur.options.find((o) => o.id === id)?.title ?? "";
  const ends = cur.closesAt != null ? `at No. ${cur.closesAt}, 6 hours after it starts` : cur.ends ? `on ${formatDate(cur.ends.slice(0, 10), { year: false })}` : null;

  function pick(id: string, which: "first" | "last") {
    if (which === "first") {
      setFirst(id);
      if (last === id) setLast("");
    } else {
      setLast(id);
      if (first === id) setFirst("");
    }
  }

  return (
    <div className="card p-5">
      <h2 id="now" className="text-subheading">Vote on {cur.proposer ? `${cur.proposer}’s` : "the"} three books</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {cur.voted} of {v.members.length} voted{ends ? ` · closes ${ends}` : ""}
      </p>
      <div className="mt-4">
        <BookCarousel
          label="The three books"
          center={1}
          books={cur.options.map((o) => ({
            t: o.title,
            a: o.author ?? "",
            src: o.cover,
            note: [lengthLabel(o, v.rules.measure), o.note ? `“${o.note}”` : null].filter(Boolean).join(" · ") || undefined,
            extra: editing ? (
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Your vote on ${o.title}`}>
                <button type="button" className="chip min-h-10 px-3 text-sm" aria-pressed={first === o.id} onClick={() => pick(o.id, "first")}>
                  First choice
                </button>
                <button type="button" className="chip min-h-10 px-3 text-sm" aria-pressed={last === o.id} onClick={() => pick(o.id, "last")}>
                  Last choice
                </button>
              </div>
            ) : undefined,
          }))}
        />
      </div>
      <div className="mt-5">
        {editing ? (
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={act.pending || !first || !last}
              onClick={() => act.run(() => votePick(v.slug, cur.id, first, last), () => setEditing(false))}
              className="btn-primary"
            >
              {act.pending ? "Saving…" : "Save my vote"}
            </button>
            {cur.myVote && (
              <button
                type="button"
                onClick={() => {
                  setFirst(cur.myVote!.first);
                  setLast(cur.myVote!.last);
                  setEditing(false);
                }}
                className="btn-secondary"
              >
                Cancel
              </button>
            )}
            <span className="text-sm text-fg-muted">
              Your vote counts {myWeight.toFixed(2)}. Members see each vote and what it counts.
            </span>
          </div>
        ) : (
          cur.myVote && (
            <SavedFacts className="" note={`Your vote counts ${cur.myVote.weight.toFixed(2)}. You can change it until voting closes.`} onEdit={() => setEditing(true)} editLabel="Change vote">
              <Fact label="Your first choice">{title(cur.myVote.first)}</Fact>
              <Fact label="Your last choice">{title(cur.myVote.last)}</Fact>
            </SavedFacts>
          )
        )}
        {act.error && <p role="alert" className="mt-3 font-semibold">{act.error}</p>}
      </div>
      {cur.ballots.length > 0 && (
        <div className="mt-6">
          <h3 className="text-subheading">So far</h3>
          <Scores books={cur.totals.map((t) => ({ ...t, ...cur.options.find((o) => o.id === t.id)! }))} winnerId={null} />
          <Ballots ballots={cur.ballots} meId={v.meId} />
        </div>
      )}
      {v.isOrganizer && <OrganizerTools v={v} />}
    </div>
  );
}

function Tie({ v }: { v: PickView }) {
  const cur = v.current!;
  const act = useAct();
  const canDecide = cur.proposerId === v.meId || (v.isOrganizer && !v.proposerHere);
  const tied = cur.options.filter((o) => cur.tied.includes(o.id));
  return (
    <div className="card p-5">
      <h2 id="now" className="text-subheading">A tie</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {tied.map((o) => o.title).join(" and ")} have the same score. {cur.proposerId === v.meId
          ? "You proposed them, so you decide."
          : v.proposerHere
            ? `${cur.proposer ?? "The proposer"} proposed them, so they decide.`
            : "The member who proposed them has left the club, so an organizer decides."}
      </p>
      <ul className="mt-4 space-y-3">
        {tied.map((o) => (
          <li key={o.id} className="flex items-center gap-3">
            <Cover src={o.cover} title={o.title} author={o.author} className="w-12" />
            <div className="min-w-0 flex-1">
              <p className="serif text-subheading leading-tight">{o.title}</p>
              {o.author && <p className="text-sm text-fg-muted">{o.author}</p>}
            </div>
            {canDecide && (
              <button type="button" disabled={act.pending} onClick={() => act.run(() => breakTie(v.slug, cur.id, o.id))} className="btn-primary btn-sm">
                Choose this one
              </button>
            )}
          </li>
        ))}
      </ul>
      {act.error && <p role="alert" className="mt-3 font-semibold">{act.error}</p>}
    </div>
  );
}

// ---------- Results ----------

function Result({ r, slug, meId, title, compact = false }: { r: ResultView; slug: string; meId: string; title?: string; compact?: boolean }) {
  const winner = r.books.find((b) => b.id === r.winnerId);
  return (
    <section aria-label={title ?? `Pick of ${formatDate(r.date)}`} className={compact ? "" : "card p-5"}>
      {title && <h2 className="text-subheading">{title}</h2>}
      <p className={title ? "mt-1 text-sm text-fg-muted" : "text-sm text-fg-muted"}>
        {formatDate(r.date)} · proposed by {r.proposer} · {r.voters} {r.voters === 1 ? "vote" : "votes"}
      </p>
      {winner && (
        <p className="mt-2">
          <span className="font-semibold">{winner.title}</span> won
          {r.meetingNumber != null && (
            <>
              {" "}and is the book for{" "}
              <Link href={`/c/${slug}/m/${r.meetingNumber}`} className="link">No. {r.meetingNumber}</Link>
            </>
          )}
          .
        </p>
      )}
      <Scores books={r.books} winnerId={r.winnerId} />
      <Ballots ballots={r.ballots} meId={meId} />
    </section>
  );
}

type ScoreRow = { id: string; title: string; author: string | null; score: number; firsts: number; lasts: number };

/** Each book's first and last choices and its weighted score, highest first. */
function Scores({ books, winnerId }: { books: ScoreRow[]; winnerId: string | null }) {
  return (
    <div className="mt-3 relative overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left" /* section-edge */>
            <th className="py-2 pr-4 font-semibold">Book</th>
            <th className="py-2 pr-4 text-right font-semibold">First choice</th>
            <th className="py-2 pr-4 text-right font-semibold">Last choice</th>
            <th className="py-2 text-right font-semibold">Score</th>
          </tr>
        </thead>
        <tbody>
          {books.map((b) => (
            <tr key={b.id}>
              <td className="py-2 pr-4">
                <span className={b.id === winnerId ? "font-semibold" : ""}>{b.title}</span>
                {b.author && <span className="text-fg-muted"> · {b.author}</span>}
              </td>
              <td className="py-2 pr-4 text-right">{b.firsts}</td>
              <td className="py-2 pr-4 text-right">{b.lasts}</td>
              <td className="py-2 text-right font-semibold">{signed(b.score)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Who voted for what, and what each vote counted. */
function Ballots({ ballots, meId }: { ballots: Ballot[]; meId: string }) {
  if (!ballots.length) return null;
  return (
    <div className="mt-5 relative overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line text-left" /* section-edge */>
            <th className="py-2 pr-4 font-semibold">Member</th>
            <th className="py-2 pr-4 text-right font-semibold">Vote counts</th>
            <th className="py-2 pr-4 font-semibold">First choice</th>
            <th className="py-2 font-semibold">Last choice</th>
          </tr>
        </thead>
        <tbody>
          {ballots.map((b) => (
            <tr key={b.id}>
              <td className="py-2 pr-4">
                {b.name}
                {b.id === meId && <span className="text-fg-muted"> · you</span>}
              </td>
              <td className="py-2 pr-4 text-right font-semibold">{b.weight.toFixed(2)}</td>
              <td className="py-2 pr-4">{b.first}</td>
              <td className="py-2">{b.last}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- How votes count ----------

function Weights({ v }: { v: PickView }) {
  const rows = [...v.weights].sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
  return (
    <section aria-labelledby="weights">
      <h2 id="weights" className="flex items-center gap-1 text-heading">
        How weighted representation voting works <WeightedVotingTip />
      </h2>
      <ul className="list-fish mt-3 space-y-1 text-sm">
        <li>
          Each meeting in the last 12 months
          {v.marked ? ` (${v.marked} with attendance marked)` : ""} is worth up to one point: half for coming, half for finishing the book. A member&rsquo;s vote
          counts their points out of the most they could have had since joining, so a monthly club&rsquo;s year runs from 0 of 24 to 24 of 24.
        </li>
        <li>Finishing counts when the member says so in their review of the book, or the organizer ticks it in Who came.</li>
        <li>A first choice adds that number to a book; a last choice takes it away. The highest score wins, and on a tie the proposer decides.</li>
        <li>New members count by their own record from their first meeting. Someone who came to 1 of 12 meetings and finished that book counts 0.08.</li>
        <li>
          Proposing the three options is shared out the same way: each member earns a share of the picks equal to their share of the club&rsquo;s weight, and
          whoever is furthest behind their share goes next. Ties are broken at random, and who proposed is kept, so it counts in every later turn. Whoever
          proposed last waits a turn. The proposer must be at the meeting; if they aren&rsquo;t, the next in line who is proposes. Nobody can override it.
        </li>
        <li>Voting closes 6 hours after the next meeting starts. Every vote is shown with what it counts, since the counts differ anyway.</li>
        {v.rules.limit != null && <li>Books are measured in {v.rules.measure === "pages" ? "pages" : "audiobook hours"}. {lengthRule(v.rules)}</li>}
      </ul>
      {!v.marked && (
        <p className="mt-3 text-sm font-semibold">No attendance is marked yet, so every vote counts the same. Mark who came on each meeting&rsquo;s page.</p>
      )}
      <div className="mt-4 relative overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left" /* section-edge */>
              <th className="py-2 pr-4 font-semibold">Member</th>
              <th className="py-2 pr-4 text-right font-semibold">Came</th>
              <th className="py-2 pr-4 text-right font-semibold">Finished</th>
              <th className="py-2 pr-4 text-right font-semibold">Vote counts</th>
              <th className="py-2 pr-4 text-right font-semibold">Picks earned</th>
              <th className="py-2 pr-4 text-right font-semibold">Proposed</th>
              <th className="py-2 text-right font-semibold">Next in line</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((w) => (
              <tr key={w.person_id}>
                <td className="py-2 pr-4">
                  {w.name}
                  {w.person_id === v.meId && <span className="text-fg-muted"> · you</span>}
                </td>
                <td className="py-2 pr-4 text-right">
                  {w.basis === "no-record" ? "Not marked" : w.basis === "new" ? "No meetings yet" : `${w.came} of ${w.of}`}
                </td>
                <td className="py-2 pr-4 text-right">{w.basis === "attendance" ? `${w.finished} of ${w.of}` : ""}</td>
                <td className="py-2 pr-4 text-right">
                  <span className="font-semibold">{w.weight.toFixed(2)}</span>
                  {w.basis === "attendance" && <span className="block text-xs text-fg-muted">{w.came + w.finished} of {2 * w.of} points</span>}
                </td>
                <td className="py-2 pr-4 text-right">{pct(w.earned)}</td>
                <td className="py-2 pr-4 text-right">{w.had}</td>
                <td className="py-2 text-right">{v.current ? "After this pick" : w.earned > 0 ? w.place : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
