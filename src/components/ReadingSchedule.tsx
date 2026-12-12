import { type DayResult, HARD, HARD_LABEL, HARD_NOTE, fmtDuration, fmtRange, fmtTime, paceWarning } from "@/lib/marathons";
import type { TimeFormat } from "@/lib/marathon-event-types";
import { OTHER_TIME_LABEL } from "@/lib/reading-times";

/**
 * The reading schedule, one card per day: each chunk with its done-by time, and each break with its own
 * start and end ("6:50–7:35 PM") so a break never looks like it happens at the same time as the chunk above.
 * Used by the wall chart (Planner) and, read-only, on the invite families see. With reading times set inside the
 * day's hours, the time outside them shows as its own row ("Dinner and games · no reading").
 */
export function ReadingSchedule({ days, tf, headingLevel = "p" }: { days: DayResult[]; tf: TimeFormat; headingLevel?: "p" | "h3" }) {
  const Head = headingLevel;
  const anyHard = days.some((d) => d.rows.some((r) => r.kind === "chunk" && r.chunk.difficulty >= HARD));
  return (
    <>
    <div className={`grid gap-6 ${days.length > 1 ? "@4xl:grid-cols-2" : ""} print:block`}>
      {days.map((d, i) => (
        <div key={i} className="card overflow-hidden print:mb-6 print:break-inside-avoid print:border-fg">
          <Head className="band px-4 py-2 font-sans text-base font-semibold print:text-subheading">
            {d.label} · {fmtTime(d.start, tf)} to {fmtTime(d.end, tf)}
            {d.reading && (
              <span className="block text-sm font-normal">
                Reading {d.reading.map((w) => fmtRange(w.s, w.e, tf)).join(" and ")}
              </span>
            )}
          </Head>
          <table className="w-full text-left">
            <thead>
              <tr className="text-sm font-semibold text-fg-muted">
                <th className="px-4 pt-2 pb-1">Done by</th>
                <th className="pt-2 pb-1">Read</th>
              </tr>
            </thead>
            <tbody>
              {d.rows.map((r, j) =>
                r.kind === "chunk" ? (
                  <tr key={j} className={r.done ? "text-fg-muted line-through" : undefined}>
                    <td className="w-32 px-4 py-2 align-top font-semibold whitespace-nowrap tabular-nums print:text-subheading">
                      {r.done ? "Done" : fmtTime(r.end, tf)}
                    </td>
                    <td className="py-2 pr-4 print:text-subheading">
                      <span>{r.chunk.label}</span>
                      {r.chunk.difficulty >= HARD && <HardBadge />}
                    </td>
                  </tr>
                ) : r.event ? (
                  <tr key={j} className="bg-page/70">
                    <td className="px-4 py-2 align-top text-sm whitespace-nowrap tabular-nums text-fg-muted">
                      {fmtRange(r.start, r.end, tf)}
                    </td>
                    <td className="py-2 pr-4 text-sm">
                      <span className="font-semibold">{r.label || OTHER_TIME_LABEL}</span>
                      <span className="text-fg-muted"> · no reading</span>
                    </td>
                  </tr>
                ) : (
                  <tr key={j} className="bg-page/70">
                    <td className="px-4 py-2 align-top text-sm whitespace-nowrap tabular-nums text-fg-muted">
                      {fmtRange(r.start, r.end, tf)}
                    </td>
                    <td className="py-2 pr-4 text-sm text-fg-muted">
                      {r.label} ({fmtDuration(r.end - r.start)})
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      ))}
    </div>
    {anyHard && (
      <p className="mt-3 text-sm text-fg-muted">
        <HardBadge /> {HARD_NOTE}
      </p>
    )}
    </>
  );
}

/** The tag on a chunk that's harder to read aloud (marathons HARD). Says what it means on hover and to screen readers. */
export function HardBadge({ className = "ml-2" }: { className?: string }) {
  return (
    <span className={`${className} badge`} title={`${HARD_LABEL}: ${HARD_NOTE}`}>
      {HARD_LABEL}
    </span>
  );
}

/**
 * A note on any schedule whose overall pace is 80% or more of the fastest pace tested aloud (PACE_WARNING_WPM).
 * Nothing changes the organizer's hours; this only says what they mean.
 */
export function PaceWarning({ wpm, className = "" }: { wpm: number; className?: string }) {
  if (!paceWarning(wpm)) return null;
  const n = Math.round(wpm);
  return (
    <p role="note" className={`rounded-md border-l-4 border-accent bg-surface p-3 text-sm ${className}`}>
      <strong>Fast pace: about {n} words a minute.</strong>
    </p>
  );
}
