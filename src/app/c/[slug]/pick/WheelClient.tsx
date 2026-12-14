"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookPicker, type PickedBook } from "@/components/BookPicker";
import { Cover } from "@/components/Cover";
import { formatDate } from "@/lib/dates";
import { cancelPick, chooseWheelBook, spinWheel } from "@/app/pick-actions";

/**
 * Spin the wheel (Jordan, 14 Dec, from David Evans's family book club, running since 2000): members at the meeting
 * who haven't picked yet this time around go on the wheel, and whoever it lands on chooses the next book. Once every
 * member has had a turn, everyone goes back on. The server draws who it lands on; the wheel only turns to show it.
 */

type Person = { id: string; name: string };
export type WheelView = {
  slug: string;
  forKids: boolean;
  meId: string;
  isOrganizer: boolean;
  /** Who is on the wheel: who was on it for the pick under way, else who would be if it were spun now. */
  on: Person[];
  /** Everyone at the meeting had already picked, so they all went back on. */
  fresh: boolean;
  had: Person[];
  /** Members who haven't picked yet this time around and weren't at the meeting. */
  away: Person[];
  /** The meeting the wheel is filled from. */
  from: number | null;
  /** The latest meeting held, when no one is marked as coming to it yet. */
  markFirst: number | null;
  current: { id: string; picker: Person | null; started: string } | null;
  proposals: { id: string; title: string; author: string | null; cover: string | null; by: string | null }[];
  history: { id: string; date: string; picker: string; title: string; author: string | null; cover: string | null; meetingNumber: number | null; on: number }[];
};

const SPIN_MS = 4500;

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
  return { pending, error, setError, router, run };
}

/** The angle, clockwise from the pointer at the top, that brings `i`'s slice under the pointer. */
const landing = (i: number, n: number) => 360 - ((i + 0.5) * 360) / n;

export function WheelClient({ v }: { v: WheelView }) {
  const act = useAct();
  const cur = v.current;
  const landedAt = cur?.picker ? v.on.findIndex((p) => p.id === cur.picker!.id) : -1;
  const [turn, setTurn] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState<string | null>(null);
  const angle = turn ?? (landedAt >= 0 ? landing(landedAt, v.on.length) : 0);

  function spin() {
    act.setError("");
    setSpinning(true);
    spinWheel(v.slug).then(
      (r) => {
        if (!r.ok) {
          setSpinning(false);
          return act.setError(r.error);
        }
        const i = Math.max(0, v.on.findIndex((p) => p.id === r.picker));
        setTurn(360 * 6 + landing(i, v.on.length));
        setTimeout(() => {
          setSpinning(false);
          setLanded(v.on[i]?.name ?? null);
          act.router.refresh();
        }, SPIN_MS);
      },
      () => {
        setSpinning(false);
        act.setError("The wheel didn't spin. Try again.");
      },
    );
  }

  const mine = cur?.picker?.id === v.meId;
  const heading = cur
    ? mine
      ? "It landed on you: choose the next book"
      : `It landed on ${cur.picker?.name ?? "a member"}`
    : v.on.length
      ? `${v.on.length} on the wheel`
      : "Nobody on the wheel yet";

  return (
    <div className="space-y-12">
      <section aria-labelledby="now" className="card p-5">
        <div className="grid items-center gap-6 md:grid-cols-2">
          <WheelDrawing people={v.on} angle={angle} spinning={spinning && turn != null} highlight={cur ? landedAt : -1} />
          <div>
            <h2 id="now" className="text-subheading">{landed && !cur ? `It landed on ${landed}` : heading}</h2>
            <p className="mt-1 text-sm text-fg-muted">
              {cur
                ? `Spun on ${formatDate(cur.started, { year: false })}${v.from != null ? `, from who came to No. ${v.from}` : ""}. ${mine ? "You" : "They"} choose the next book${v.isOrganizer && !mine ? ", or an organizer enters it for them" : ""}.`
                : v.markFirst != null
                  ? `The wheel is filled from who came to the meeting: mark who came to No. ${v.markFirst} first.`
                  : v.from != null
                    ? v.fresh
                      ? `Everyone who came to No. ${v.from} has picked already, so they all go back on.`
                      : `Everyone who came to No. ${v.from} and hasn’t picked yet this time around.`
                    : "Mark who came to a meeting, and everyone there who hasn't picked yet goes on the wheel."}
            </p>
            {!cur && v.on.length > 0 && (
              <ul className="mt-3 flex flex-wrap gap-2 text-sm" aria-label="On the wheel">
                {v.on.map((p) => (
                  <li key={p.id} className="rounded-full border border-line px-3 py-1">{p.name}</li>
                ))}
              </ul>
            )}
            {!cur && v.isOrganizer && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                {v.markFirst != null ? (
                  <Link href={`/c/${v.slug}/m/${v.markFirst}`} className="btn-primary">Mark who came to No. {v.markFirst}</Link>
                ) : (
                  <button type="button" disabled={spinning || !v.on.length} onClick={spin} className="btn-primary">
                    {spinning ? "Spinning…" : "Spin the wheel"}
                  </button>
                )}
              </div>
            )}
            {!cur && !v.isOrganizer && v.markFirst == null && <p className="mt-3">An organizer spins the wheel at the meeting.</p>}
            {act.error && <p role="alert" className="mt-3 font-semibold">{act.error}</p>}
          </div>
        </div>
        {cur && (mine || v.isOrganizer) && <ChooseForm v={v} roundId={cur.id} />}
        {cur && !mine && !v.isOrganizer && <p className="mt-4">The book shows here and on the club page once they&rsquo;ve chosen. Got an idea? Add it to the club&rsquo;s proposed books.</p>}
        {cur && v.isOrganizer && (
          <p className="mt-6 text-sm">
            <button type="button" disabled={act.pending} onClick={() => act.run(() => cancelPick(v.slug, cur.id))} className="link">
              Cancel this spin
            </button>
            <span className="text-fg-muted"> · they go back on the wheel</span>
          </p>
        )}
      </section>

      <section aria-labelledby="turns">
        <h2 id="turns" className="text-heading">This time around</h2>
        <dl className="mt-3 grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-semibold">Picked already</dt>
            <dd className="mt-1">{v.had.length ? v.had.map((p) => p.name).join(", ") : "Nobody yet"}</dd>
          </div>
          <div>
            <dt className="font-semibold">Still to pick, not at the meeting</dt>
            <dd className="mt-1">{v.away.length ? v.away.map((p) => p.name).join(", ") : "Nobody"}</dd>
          </div>
        </dl>
        <ul className="list-fish mt-4 space-y-1 text-sm">
          <li>Only members at the meeting go on the wheel, and only if they haven&rsquo;t picked yet this time around.</li>
          <li>Whoever it lands on chooses the next book, and it&rsquo;s set straight away.</li>
          <li>Once every member has had a turn, everyone goes back on. If everyone at a meeting has picked already, they all go back on.</li>
        </ul>
      </section>

      {v.history.length > 0 && (
        <section aria-labelledby="earlier">
          <h2 id="earlier" className="text-heading">Earlier spins</h2>
          <ul className="mt-4 space-y-4">
            {v.history.map((h) => (
              <li key={h.id} className="flex items-center gap-4">
                <Cover src={h.cover} title={h.title} author={h.author} className="w-12" />
                <div>
                  <p className="font-semibold">{h.title}</p>
                  <p className="text-sm text-fg-muted">
                    Chosen by {h.picker} · {formatDate(h.date, { year: false })} · {h.on} on the wheel
                    {h.meetingNumber != null && (
                      <>
                        {" · "}
                        <Link href={`/c/${v.slug}/m/${h.meetingNumber}`} className="link">No. {h.meetingNumber}</Link>
                      </>
                    )}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** The wheel: one slice per member on it, names along the slices, a pointer at the top. */
function WheelDrawing({ people, angle, spinning, highlight }: { people: Person[]; angle: number; spinning: boolean; highlight: number }) {
  const n = Math.max(1, people.length);
  const slice = 360 / n;
  const pt = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
  };
  // Alternate the brand's two strong colours; an odd count ends on the light one so neighbours never match.
  const fill = (i: number) => (n > 1 && i === n - 1 && n % 2 === 1 ? "var(--page)" : i % 2 ? "var(--band)" : "var(--accent)");
  const ink = (i: number) => (n > 1 && i === n - 1 && n % 2 === 1 ? "var(--fg)" : i % 2 ? "var(--on-band)" : "var(--on-accent)");
  const label = (s: string) => (s.length > 14 ? s.slice(0, 13) + "…" : s);
  return (
    <div className="relative mx-auto w-full max-w-80" role="img" aria-label={people.length ? `A wheel with ${people.map((p) => p.name).join(", ")}` : "An empty wheel"}>
      <svg viewBox="-104 -112 208 216" className="w-full">
        <g
          style={{ transform: `rotate(${angle}deg)`, transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.6, 0.1, 1)` : "none" }}
          className="motion-reduce:transition-none"
        >
          {people.length === 0 && <circle r="100" fill="var(--page)" stroke="var(--line-strong)" />}
          {people.length === 1 && <circle r="100" fill="var(--accent)" />}
          {people.length > 1 &&
            people.map((p, i) => (
              <path
                key={p.id}
                d={`M0 0 L${pt(i * slice, 100)} A100 100 0 ${slice > 180 ? 1 : 0} 1 ${pt((i + 1) * slice, 100)} Z`}
                fill={fill(i)}
                stroke="var(--line-strong)"
                strokeWidth={highlight === i ? 3 : 1}
              />
            ))}
          {people.map((p, i) => {
            const mid = n === 1 ? 0 : i * slice + slice / 2;
            return (
              <text
                key={p.id}
                transform={`rotate(${mid - 90}) translate(${n === 1 ? 0 : 92} 0)`}
                textAnchor={n === 1 ? "middle" : "end"}
                dominantBaseline="middle"
                fill={ink(i)}
                fontSize={n > 12 ? 7 : 9}
                fontWeight={highlight === i ? 700 : 600}
              >
                {n === 1 ? "" : label(p.name)}
              </text>
            );
          })}
          {n === 1 && people[0] && (
            <text textAnchor="middle" dominantBaseline="middle" fill="var(--on-accent)" fontSize="12" fontWeight="700">{label(people[0].name)}</text>
          )}
        </g>
        <circle r="100" fill="none" stroke="var(--line-strong)" />
        <circle r="10" fill="var(--surface)" stroke="var(--line-strong)" />
        <path d="M-8 -112 L8 -112 L0 -96 Z" fill="var(--fg)" />
      </svg>
    </div>
  );
}

function ChooseForm({ v, roundId }: { v: WheelView; roundId: string }) {
  const act = useAct();
  const [book, setBook] = useState<PickedBook | null>(null);
  const [proposalId, setProposalId] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="mt-6 max-w-xl space-y-4">
      {v.proposals.length > 0 && (
        <div>
          <label htmlFor="from-proposals" className="label">From the club&rsquo;s proposed books</label>
          <select
            id="from-proposals"
            value={proposalId}
            onChange={(e) => {
              const p = v.proposals.find((x) => x.id === e.target.value);
              setProposalId(p?.id ?? "");
              setBook(p ? { title: p.title, author: p.author ?? "", cover: p.cover ?? undefined } : null);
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
      {!proposalId && <BookPicker forKids={v.forKids} showTop={false} value={book} onPick={setBook} />}
      {book && (
        <div>
          <label htmlFor="why" className="label">Why this one? <span className="font-normal text-fg-muted">(optional)</span></label>
          <input id="why" value={note} maxLength={280} onChange={(e) => setNote(e.target.value)} className="field" />
        </div>
      )}
      {act.error && <p role="alert" className="font-semibold">{act.error}</p>}
      <button
        type="button"
        disabled={act.pending || !book}
        onClick={() => book && act.run(() => chooseWheelBook(v.slug, roundId, { title: book.title, author: book.author, note, proposalId: proposalId || null }))}
        className="btn-primary"
      >
        {act.pending ? "Saving…" : "Make it the next book"}
      </button>
    </div>
  );
}
