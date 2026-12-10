"use client";

import { useMemo, useState } from "react";
import {
  type Marathon,
  type Plan,
  HARD,
  STEADY_WPM,
  TYPICAL_HIGH,
  TYPICAL_LOW,
  autoNight,
  fmtDuration,
  fmtHours,
  fmtTime,
  paceVerdict,
  planFromPreset,
  readingHours,
  schedule,
  toInputTime,
} from "@/lib/marathons";

export function Planner({ m }: { m: Marathon }) {
  const [presetId, setPresetId] = useState(m.presets[0]?.id ?? "");
  const [plan, setPlan] = useState<Plan>(() => planFromPreset(m.presets[0]));
  const { days, night } = useMemo(() => schedule(m, plan), [m, plan]);
  const two = plan.days.length > 1;
  const [tf, setTf] = useState<"12h" | "24h">("12h");
  const set = (p: Partial<Plan>) => setPlan((x) => ({ ...x, ...p }));

  const choosePreset = (id: string) => {
    const p = m.presets.find((x) => x.id === id);
    if (!p) return;
    setPresetId(id);
    setPlan((x) => ({ ...planFromPreset(p), mode: x.mode, wpm: x.wpm }));
  };

  const setDay = (i: number, k: "label" | "start" | "end", v: string) =>
    set({ days: plan.days.map((d, j) => (j === i ? { ...d, [k]: v } : d)) });

  const setBreak = (i: number, k: "after" | "label" | "minutes", v: string) =>
    set({
      breaks: plan.breaks.map((b, j) =>
        j === i ? { ...b, [k]: k === "label" ? v : Math.max(0, Number(v) || 0) } : b,
      ),
    });

  return (
    <div>
      <section className="card p-5 print:hidden" aria-labelledby="plan-h">
        <h2 id="plan-h" className="text-heading">Plan your read-a-thon</h2>
        <p className="mt-1 text-fg-muted">
          Set your times and breaks. The done-by times stretch to fit.
        </p>

        {m.presets.length > 1 && (
          <div className="mt-5">
            <p className="label">Format</p>
            <div className="flex flex-wrap gap-2">
              {m.presets.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => choosePreset(p.id)}
                  aria-pressed={presetId === p.id}
                  className="chip text-sm"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {plan.days.map((d, i) => (
            <fieldset key={i} className="rounded-md border border-line p-3">
              <legend className="px-1 text-sm font-semibold">{two ? `Day ${i + 1}` : "The day"}</legend>
              <label className="label" htmlFor={`dl${i}`}>Name</label>
              <input id={`dl${i}`} className="field" value={d.label} onChange={(e) => setDay(i, "label", e.target.value)} />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor={`ds${i}`}>Start</label>
                  <input id={`ds${i}`} type="time" className="field" value={d.start} onChange={(e) => setDay(i, "start", e.target.value)} />
                </div>
                <div>
                  <label className="label" htmlFor={`de${i}`}>End</label>
                  <input
                    id={`de${i}`}
                    type="time"
                    className="field"
                    value={d.end === "24:00" ? "00:00" : d.end}
                    onChange={(e) => setDay(i, "end", e.target.value)}
                  />
                </div>
              </div>
            </fieldset>
          ))}
        </div>

        {two && (
          <div className="mt-4 max-w-xl">
            <label className="label" htmlFor="night">Stop for the night after</label>
            <select
              id="night"
              className="field"
              value={plan.nightAfter ?? "auto"}
              onChange={(e) => set({ nightAfter: e.target.value === "auto" ? null : Number(e.target.value) })}
            >
              <option value="auto">Choose for me (even pace both days): {m.chunks[autoNight(m, plan) - 1].label}</option>
              {m.chunks.slice(0, -1).map((c) => (
                <option key={c.n} value={c.n}>{c.label}</option>
              ))}
            </select>
          </div>
        )}

        <div className="mt-5">
          <p className="label">Breaks</p>
          <p className="mb-2 text-sm text-fg-muted">Meals and activities. Snacks stay out all day.</p>
          <ul className="space-y-2">
            {plan.breaks.map((b, i) => (
              <li key={i} className="grid grid-cols-[1fr_auto] gap-2 border-b border-line pb-2 sm:grid-cols-[10rem_1fr_6rem_auto] sm:border-0 sm:pb-0">
                <input aria-label="Break name" className="field col-span-2 sm:col-span-1" value={b.label} onChange={(e) => setBreak(i, "label", e.target.value)} />
                <select aria-label="After chunk" className="field col-span-2 sm:col-span-1" value={b.after} onChange={(e) => setBreak(i, "after", e.target.value)}>
                  {m.chunks.map((c) => (
                    <option key={c.n} value={c.n}>after {c.label}</option>
                  ))}
                </select>
                <input
                  aria-label="Minutes"
                  type="number"
                  min={0}
                  step={5}
                  className="field"
                  value={b.minutes}
                  onChange={(e) => setBreak(i, "minutes", e.target.value)}
                />
                <button
                  type="button"
                  className="link min-h-12 px-2 text-sm"
                  onClick={() => set({ breaks: plan.breaks.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="link text-sm"
              onClick={() =>
                set({ breaks: [...plan.breaks, { after: Math.min(m.chunks.length, Math.ceil(m.chunks.length / 2)), label: "Break", minutes: 20 }] })
              }
            >
              Add a break
            </button>
            <label className="flex items-center gap-2 text-sm font-semibold">
              Time to finish together
              <input
                type="number"
                min={0}
                step={5}
                className="field w-24"
                value={plan.finishMinutes}
                onChange={(e) => set({ finishMinutes: Math.max(0, Number(e.target.value) || 0) })}
              />
              min
            </label>
          </div>
        </div>

        <fieldset className="mt-5">
          <legend className="label">Show times as</legend>
          <div className="flex flex-wrap gap-x-6">
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="tf" checked={tf === "12h"} onChange={() => setTf("12h")} />
              12-hour (5:00 PM)
            </label>
            <label className="flex min-h-11 items-center gap-2">
              <input type="radio" name="tf" checked={tf === "24h"} onChange={() => setTf("24h")} />
              24-hour (17:00)
            </label>
          </div>
        </fieldset>

        <fieldset className="mt-5">
          <legend className="label">Pace</legend>
          <label className="flex min-h-11 items-center gap-2">
            <input type="radio" name="mode" checked={plan.mode === "fit"} onChange={() => set({ mode: "fit" })} />
            Stretch the reading to fit our times
          </label>
          <label className="flex min-h-11 flex-wrap items-center gap-2">
            <input type="radio" name="mode" checked={plan.mode === "pace"} onChange={() => set({ mode: "pace" })} />
            Read at a set pace of
            <input
              type="number"
              min={60}
              max={300}
              step={5}
              aria-label="Words a minute"
              className="field w-24"
              value={plan.wpm}
              onChange={(e) => set({ mode: "pace", wpm: Math.max(60, Number(e.target.value) || STEADY_WPM) })}
            />
            words a minute
          </label>
          <PaceTimer m={m} onUse={(wpm) => set({ mode: "pace", wpm })} />
        </fieldset>

        <Replan m={m} plan={plan} onChange={(replan) => set({ replan })} />
      </section>

      <section className="mt-8" aria-labelledby="wall-h">
        <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
          <h2 id="wall-h" className="text-heading">Wall chart</h2>
          <button type="button" className="btn-secondary" onClick={() => window.print()}>
            Print the wall chart
          </button>
        </div>
        <p className="hidden print:block serif text-headline">{m.title}: read-a-thon</p>

        <div className="mt-4 space-y-3 print:hidden">
          {days.map((d, i) => {
            const v = paceVerdict(d.wpm);
            return (
              <p key={i} className={`rounded-md p-3 ${v === "ok" ? "bg-surface" : "border-l-4 border-accent bg-surface"}`}>
                <strong>{d.label}:</strong> {d.words.toLocaleString()} words
                {plan.mode === "fit" ? (
                  <> in {fmtDuration(d.readingMinutes)} of reading, so about <strong>{Math.round(d.wpm)} words a minute</strong>.</>
                ) : (
                  <>
                    {" "}at {plan.wpm} words a minute finishes at <strong>{fmtTime(d.finishAt, tf)}</strong>
                    {Math.abs(d.overrun) < 5
                      ? ", right on time."
                      : d.overrun > 0
                        ? `, ${fmtDuration(d.overrun)} past your end time.`
                        : `, ${fmtDuration(-d.overrun)} early.`}
                  </>
                )}
                {plan.mode === "fit" && v === "fast" && (
                  <>
                    {" "}Faster than most groups read aloud ({TYPICAL_LOW} to {TYPICAL_HIGH}). Add time or trim breaks.
                  </>
                )}
                {plan.mode === "fit" && v === "slow" && <> Unhurried: room for longer breaks.</>}
              </p>
            );
          })}
        </div>

        <div className={`mt-4 grid gap-6 ${two ? "lg:grid-cols-2" : ""} print:block`}>
          {days.map((d, i) => (
            <div key={i} className="card overflow-hidden print:mb-6 print:break-inside-avoid print:border-fg">
              <p className="bg-band px-4 py-2 font-semibold text-on-band print:text-lg">
                {d.label} · {fmtTime(d.start, tf)} to {fmtTime(d.end, tf)}
              </p>
              <table className="w-full text-left">
                <thead>
                  <tr className="text-xs font-semibold tracking-wide text-fg-muted uppercase">
                    <th className="px-4 pt-2 pb-1">Done by</th>
                    <th className="pt-2 pb-1">Read</th>
                  </tr>
                </thead>
                <tbody>
                  {d.rows.map((r, j) =>
                    r.kind === "chunk" ? (
                      <tr key={j} className={`border-t border-line ${r.done ? "text-fg-muted line-through" : ""}`}>
                        <td className="w-32 px-4 py-2 align-top font-semibold whitespace-nowrap tabular-nums print:text-lg">
                          {r.done ? "Done" : fmtTime(r.end, tf)}
                        </td>
                        <td className="py-2 pr-4 print:text-lg">
                          <span className="serif text-lg print:text-subheading">{r.chunk.label}</span>
                          {r.chunk.difficulty >= HARD && (
                            <span className="ml-2 badge">Strong readers</span>
                          )}
                        </td>
                      </tr>
                    ) : (
                      <tr key={j} className="border-t border-line bg-page/70">
                        <td className="px-4 py-2 align-top text-sm whitespace-nowrap tabular-nums text-fg-muted">{fmtTime(r.start, tf)}</td>
                        <td className="py-2 pr-4 text-sm font-semibold">
                          {r.kind === "break" ? `${r.label}, ${fmtDuration(r.end - r.start)}` : `Finish together, ${fmtDuration(r.end - r.start)}`}
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        {two && (
          <p className="mt-3 text-sm text-fg-muted print:hidden">
            Overnight stop after {m.chunks[night - 1].label}.
          </p>
        )}
      </section>
    </div>
  );
}

function PaceTimer({ m, onUse }: { m: Marathon; onUse: (wpm: number) => void }) {
  const [n, setN] = useState(1);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [result, setResult] = useState<number | null>(null);
  const [minutes, setMinutes] = useState("");
  const c = m.chunks[n - 1];

  const stop = () => {
    if (startedAt === null) return;
    const mins = (Date.now() - startedAt) / 60000;
    setStartedAt(null);
    if (mins > 0.2) setResult(Math.round(c.words / mins));
  };

  const fromMinutes = () => {
    const mins = Number(minutes);
    if (mins > 0) setResult(Math.round(c.words / mins));
  };

  return (
    <details className="mt-3 rounded-md border border-line p-3">
      <summary className="cursor-pointer font-semibold">Not sure of your pace? Time a chunk</summary>
      <p className="mt-2 text-sm text-fg-muted">
        Read one chunk aloud with a few readers taking turns. Most groups manage {TYPICAL_LOW} to {TYPICAL_HIGH} words a minute.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="timer-chunk">Chunk</label>
          <select id="timer-chunk" className="field" value={n} onChange={(e) => { setN(Number(e.target.value)); setResult(null); }}>
            {m.chunks.map((x) => (
              <option key={x.n} value={x.n}>{x.label} ({x.words.toLocaleString()} words)</option>
            ))}
          </select>
        </div>
        {startedAt === null ? (
          <button type="button" className="btn-secondary" onClick={() => { setResult(null); setStartedAt(Date.now()); }}>
            Start stopwatch
          </button>
        ) : (
          <button type="button" className="btn-primary" onClick={stop}>
            Stop: we finished
          </button>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
        <label htmlFor="timer-min" className="font-semibold">Or it took</label>
        <input id="timer-min" type="number" min={1} className="field w-24" value={minutes} onChange={(e) => setMinutes(e.target.value)} />
        <span>minutes</span>
        <button type="button" className="link" onClick={fromMinutes}>Work out our pace</button>
      </div>
      {result !== null && (
        <p className="mt-3">
          Your group read at about <strong>{result} words a minute</strong>. At that pace the whole book takes about{" "}
          {fmtHours(readingHours(m.words, result))} hours of reading.{" "}
          <button type="button" className="link" onClick={() => onUse(result)}>
            Plan with this pace
          </button>
        </p>
      )}
    </details>
  );
}

function Replan({ m, plan, onChange }: { m: Marathon; plan: Plan; onChange: (r: Plan["replan"]) => void }) {
  const [chunk, setChunk] = useState(plan.replan?.chunk ?? 2);
  const [time, setTime] = useState(plan.replan?.time ?? "");

  return (
    <details className="mt-5 rounded-md border border-line p-3" open={plan.replan !== null}>
      <summary className="cursor-pointer font-semibold">On the day: behind or ahead? Re-plan from here</summary>
      <p className="mt-2 text-sm text-fg-muted">
        Pick the chunk you&rsquo;re starting and the time. The rest of the day re-times from there.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_9rem_auto_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="rp-chunk">We&rsquo;re starting</label>
          <select id="rp-chunk" className="field" value={chunk} onChange={(e) => setChunk(Number(e.target.value))}>
            {m.chunks.map((c) => (
              <option key={c.n} value={c.n}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="rp-time">At</label>
          <input id="rp-time" type="time" className="field" value={time} onChange={(e) => setTime(e.target.value)} />
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            const t = time || toInputTime(new Date().getHours() * 60 + new Date().getMinutes());
            setTime(t);
            onChange({ chunk, time: t });
          }}
        >
          Re-plan
        </button>
        {plan.replan && (
          <button type="button" className="link min-h-12 text-sm" onClick={() => onChange(null)}>
            Clear
          </button>
        )}
      </div>
    </details>
  );
}
