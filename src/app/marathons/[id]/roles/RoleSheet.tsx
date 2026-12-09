"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { rosterKey } from "@/lib/marathon-event-types";
import { type PublicChunk, type Reader, HARD, STEADY_WPM, assignRoles, fmtDuration } from "@/lib/marathons";

const STRENGTH = [
  [1, "1 · Just starting"],
  [2, "2"],
  [3, "3 · Steady"],
  [4, "4"],
  [5, "5 · Our strongest"],
] as const;

const TURNS = [
  [160, "About 1 minute"],
  [320, "About 2 minutes"],
  [480, "About 3 minutes"],
] as const;

const blank = (): Reader => ({ name: "", strength: 3 });

export function RoleSheet({ id, title, unit }: { id: string; title: string; unit: "verse" | "paragraph" | "part" }) {
  const [chunks, setChunks] = useState<PublicChunk[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [readers, setReaders] = useState<Reader[]>(() => [blank(), blank(), blank(), blank()]);
  const [turnWords, setTurnWords] = useState(320);
  const [made, setMade] = useState(false);

  useEffect(() => {
    let live = true;
    fetch(`/marathons/${id}.json`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => live && setChunks(d.chunks))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id]);

  // Readers sent over from a marathon invite's replies, saved on this device.
  const fromInvite = useSyncExternalStore(
    () => () => {},
    () => {
      try {
        return localStorage.getItem(rosterKey(id));
      } catch {
        return null;
      }
    },
    () => null,
  );
  const invited: Reader[] = useMemo(() => {
    try {
      return fromInvite ? (JSON.parse(fromInvite) as Reader[]) : [];
    } catch {
      return [];
    }
  }, [fromInvite]);

  const named = readers.filter((r) => r.name.trim());
  const sheet = useMemo(
    () => (made && chunks ? assignRoles(chunks, readers, turnWords, unit) : []),
    [made, chunks, readers, turnWords, unit],
  );

  const totals = useMemo(() => {
    const t = readers.map(() => ({ words: 0, turns: 0, hard: 0 }));
    for (const c of sheet)
      for (const turn of c.turns) {
        t[turn.reader].words += turn.words;
        t[turn.reader].turns += 1;
        if (c.hard) t[turn.reader].hard += 1;
      }
    return t;
  }, [sheet, readers]);

  const strong = named.filter((r) => r.strength >= 4).length;
  const set = (i: number, r: Partial<Reader>) => setReaders((xs) => xs.map((x, j) => (j === i ? { ...x, ...r } : x)));

  return (
    <div>
      <section className="card p-5 print:hidden" aria-labelledby="readers-h">
        <h2 id="readers-h" className="text-2xl">Your readers</h2>
        <p className="mt-1 text-muted">
          Add everyone who will read, and rate how strong a reader each one is. First names are enough. Nothing you type leaves this
          device.
        </p>
        {invited.length > 0 && (
          <p className="mt-3 rounded-md bg-paper p-3">
            {invited.length} readers from your invite replies are ready.{" "}
            <button type="button" className="font-semibold underline" onClick={() => { setReaders(invited.map((r) => ({ ...r }))); setMade(false); }}>
              Use them
            </button>
          </p>
        )}
        <ul className="mt-4 space-y-2">
          {readers.map((r, i) => (
            <li key={i} className="grid grid-cols-[1fr_9.5rem_auto] gap-2">
              <input
                aria-label={`Reader ${i + 1} name`}
                className="field"
                placeholder={`Reader ${i + 1}`}
                value={r.name}
                onChange={(e) => set(i, { name: e.target.value })}
              />
              <select aria-label={`Reader ${i + 1} strength`} className="field" value={r.strength} onChange={(e) => set(i, { strength: Number(e.target.value) })}>
                {STRENGTH.map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
              <button
                type="button"
                className="min-h-12 px-1 text-sm font-semibold underline"
                onClick={() => setReaders((xs) => (xs.length > 1 ? xs.filter((_, j) => j !== i) : [blank()]))}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => setReaders((xs) => [...xs, blank()])}>
          Add a reader
        </button>

        <div className="mt-5 max-w-xs">
          <label className="label" htmlFor="turn">Each turn</label>
          <select id="turn" className="field" value={turnWords} onChange={(e) => setTurnWords(Number(e.target.value))}>
            {TURNS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <p className="mt-1 text-sm text-muted">{unit === "part" ? "Turns are rough lengths; pass the book on at the nearest paragraph." : `Turns end at a ${unit} break and never cross into a new chapter.`}</p>
        </div>

        {named.length > 0 && strong < 2 && (
          <p className="mt-4 border-l-4 border-salmon pl-3">
            Rate at least two readers 4 or 5. The hard sections go only to strong readers; until then they go to your two highest-rated.
          </p>
        )}

        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" className="btn-primary" disabled={named.length === 0 || !chunks} onClick={() => setMade(true)}>
            {made ? "Update the role sheet" : "Make the role sheet"}
          </button>
          {made && (
            <button type="button" className="btn-secondary" onClick={() => window.print()}>
              Print
            </button>
          )}
        </div>
        {failed && <p className="mt-3 text-salmon-deep">Couldn&rsquo;t load the reading plan. Check your connection and reload.</p>}
      </section>

      {made && sheet.length > 0 && (
        <div className="mt-8">
          <p className="hidden print:block serif text-3xl">{title}: role sheet</p>
          <section aria-labelledby="who-h">
            <h2 id="who-h" className="text-2xl">Who reads how much</h2>
            <table className="mt-3 w-full max-w-2xl text-left">
              <thead>
                <tr className="border-b border-ink text-sm">
                  <th className="py-2">Reader</th>
                  <th className="py-2">Turns</th>
                  <th className="py-2">Hard-section turns</th>
                  <th className="py-2">Reading time</th>
                </tr>
              </thead>
              <tbody>
                {readers.map((r, i) =>
                  r.name.trim() ? (
                    <tr key={i} className="border-b border-rule">
                      <td className="py-2 font-semibold">{r.name}</td>
                      <td className="py-2 tabular-nums">{totals[i].turns}</td>
                      <td className="py-2 tabular-nums">{totals[i].hard}</td>
                      <td className="py-2 tabular-nums">about {fmtDuration(totals[i].words / STEADY_WPM)}</td>
                    </tr>
                  ) : null,
                )}
              </tbody>
            </table>
          </section>

          <section className="mt-8" aria-labelledby="turns-h">
            <h2 id="turns-h" className="text-2xl">Turn by turn</h2>
            <p className="mt-1 text-muted print:hidden">If someone arrives late or leaves early, change the list above and update the sheet.</p>
            <div className="mt-4 space-y-5">
              {sheet.map((c) => (
                <div key={c.chunk.n} className="card overflow-hidden print:break-inside-avoid print:border-ink">
                  <p className="flex flex-wrap items-baseline justify-between gap-2 bg-ink px-4 py-2 text-paper">
                    <span className="serif text-lg">{c.chunk.label}</span>
                    {c.chunk.difficulty >= HARD && <span className="text-xs font-semibold">Strong readers</span>}
                  </p>
                  <ol className="grid gap-x-6 px-4 py-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                    {c.turns.map((t, j) => (
                      <li key={j} className="flex justify-between gap-3 border-b border-rule/60 py-1">
                        <span className="tabular-nums">{t.ref}</span>
                        <span className="font-semibold">{readers[t.reader].name}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
