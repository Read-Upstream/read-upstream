"use client";

import { MAX_READING_TIMES, type DayHours, daySpan, fmtRange, otherTimes, parseTime, toInputTime } from "@/lib/reading-times";

/**
 * One day's hours and its reading times, for the read-a-thon invite form and the wall chart planner (Jordan, 12 Dec:
 * "I want to define the event times and the reading time frame(s) within it"). Controlled: the parent keeps the day.
 *
 * With no reading times set, the one reading time shown follows the event hours, so a day reads the whole time
 * as before. Changing it (or adding another) sets the reading times; the time outside them is time together, and
 * each stretch of it can be named ("Dinner and games").
 *
 * `name` (the invite form): fields are posted as `${name}start`, `${name}end`, `${name}r${j}start`,
 * `${name}r${j}end` and `${name}other${k}`.
 */
export function DayHoursFields<D extends DayHours>({
  id,
  legend,
  day,
  onChange,
  name,
  tf = "12h",
  error,
  children,
}: {
  id: string;
  legend: string;
  day: D;
  onChange: (d: D) => void;
  name?: string;
  tf?: "12h" | "24h";
  error?: string;
  /** Extra fields at the top (the planner's day name). */
  children?: React.ReactNode;
}) {
  const blocks = day.reading?.length ? day.reading : [{ start: day.start, end: day.end }];
  const custom = Boolean(day.reading?.length);
  const setBlock = (j: number, k: "start" | "end", v: string) =>
    onChange({ ...day, reading: blocks.map((b, i) => (i === j ? { ...b, [k]: v } : b)) });
  const add = () => {
    // A new reading time starts where the last one ends, for an hour, inside the hours if it fits.
    const { s, e } = daySpan(day);
    let from = parseTime(blocks[blocks.length - 1].end);
    while (from < s) from += 1440;
    onChange({ ...day, reading: [...blocks, { start: toInputTime(Math.min(from, e)), end: toInputTime(Math.min(from + 60, e)) }] });
  };
  const remove = (j: number) => {
    const rest = blocks.filter((_, i) => i !== j);
    onChange({ ...day, reading: rest.length ? rest : undefined });
  };
  const setOther = (k: number, v: string) => {
    const other = [...(day.otherTime ?? [])];
    while (other.length <= k) other.push("");
    other[k] = v;
    onChange({ ...day, otherTime: other });
  };
  const gaps = custom ? otherTimes(day) : [];
  const endValue = (v: string) => (v === "24:00" ? "00:00" : v);

  return (
    <fieldset className="inset space-y-4" id={id}>
      <legend className="px-1 text-sm font-semibold">{legend}</legend>
      {children}
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor={`${id}-s`}>Starts</label>
          <input id={`${id}-s`} name={name && `${name}start`} type="time" className="field" value={day.start} onChange={(x) => onChange({ ...day, start: x.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor={`${id}-e`}>Ends</label>
          <input id={`${id}-e`} name={name && `${name}end`} type="time" className="field" value={endValue(day.end)} onChange={(x) => onChange({ ...day, end: x.target.value })} />
        </div>
      </div>

      <div>
        <p className="label">Reading time</p>
        <p className="mb-2 text-sm text-fg-muted">
          {custom
            ? "Reading happens only in these times. The rest is time together, like a meal, games or an activity."
            : "The whole time, unless you change it. Set a shorter time, or add another, to leave time for a meal or games."}
        </p>
        <ul className="space-y-2">
          {blocks.map((b, j) => (
            <li key={j} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
              <div>
                <label className="label" htmlFor={`${id}-r${j}s`}>From</label>
                <input
                  id={`${id}-r${j}s`}
                  name={name && custom ? `${name}r${j}start` : undefined}
                  type="time"
                  className="field"
                  value={b.start}
                  onChange={(x) => setBlock(j, "start", x.target.value)}
                />
              </div>
              <div>
                <label className="label" htmlFor={`${id}-r${j}e`}>To</label>
                <input
                  id={`${id}-r${j}e`}
                  name={name && custom ? `${name}r${j}end` : undefined}
                  type="time"
                  className="field"
                  value={endValue(b.end)}
                  onChange={(x) => setBlock(j, "end", x.target.value)}
                />
              </div>
              {custom ? (
                <button type="button" className="link min-h-12 px-2 text-sm" onClick={() => remove(j)} aria-label={`Remove reading time ${j + 1}`}>
                  {blocks.length > 1 ? "Remove" : "Reset"}
                </button>
              ) : (
                <span />
              )}
            </li>
          ))}
        </ul>
        {blocks.length < MAX_READING_TIMES && (
          <button type="button" className="btn-quiet btn-sm mt-2" onClick={add}>
            Add another reading time
          </button>
        )}
        {error && <p role="alert" className="mt-1 font-semibold">{error}</p>}
      </div>

      {gaps.length > 0 && (
        <div className="space-y-2">
          <p className="label">The rest of the time (optional)</p>
          {gaps.map((g) => (
            <div key={g.index}>
              <label className="text-sm text-fg-muted" htmlFor={`${id}-o${g.index}`}>{fmtRange(g.start, g.end, tf)}</label>
              <input
                id={`${id}-o${g.index}`}
                name={name && `${name}other${g.index}`}
                className="field"
                maxLength={60}
                value={day.otherTime?.[g.index] ?? ""}
                onChange={(x) => setOther(g.index, x.target.value)}
                placeholder={g.index === 0 ? "e.g. Arrive, pizza and games" : "e.g. Dinner and a walk"}
              />
            </div>
          ))}
        </div>
      )}
    </fieldset>
  );
}
