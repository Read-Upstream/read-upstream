import { type DayResult, FASTEST_TESTED_WPM, HARD, fmtDuration, fmtRange, fmtTime, paceWarning } from "@/lib/marathons";
import type { TimeFormat } from "@/lib/marathon-event-types";

/**
 * The reading schedule, one card per day: each chunk with its done-by time, and each break with its own
 * start and end ("6:50–7:35 PM") so a break never looks like it happens at the same time as the chunk above.
 * Used by the wall chart (Planner) and, read-only, on the invite families see.
 */
export function ReadingSchedule({ days, tf, headingLevel = "p" }: { days: DayResult[]; tf: TimeFormat; headingLevel?: "p" | "h3" }) {
  const Head = headingLevel;
  return (
    <div className={`grid gap-6 ${days.length > 1 ? "@4xl:grid-cols-2" : ""} print:block`}>
      {days.map((d, i) => (
        <div key={i} className="card overflow-hidden print:mb-6 print:break-inside-avoid print:border-fg">
          <Head className="band px-4 py-2 font-sans text-base font-semibold print:text-lg">
            {d.label} · {fmtTime(d.start, tf)} to {fmtTime(d.end, tf)}
          </Head>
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
                      {r.chunk.difficulty >= HARD && <span className="ml-2 badge">Strong readers</span>}
                    </td>
                  </tr>
                ) : (
                  <tr key={j} className="border-t border-line bg-page/70">
                    <td className="px-4 py-2 align-top text-sm whitespace-nowrap tabular-nums text-fg-muted">
                      {fmtRange(r.start, r.end, tf)}
                    </td>
                    <td className="py-2 pr-4 text-sm font-semibold">
                      {r.label} <span className="font-normal text-fg-muted">({fmtDuration(r.end - r.start)} break)</span>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      ))}
    </div>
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
      <strong>Fast pace: about {n} words a minute.</strong> That&rsquo;s {Math.round((wpm / FASTEST_TESTED_WPM) * 100)}% of the
      fastest we&rsquo;ve timed anyone reading aloud ({Math.round(FASTEST_TESTED_WPM)} words a minute), which is hard for a
      group to keep up for hours. More time slows it down.
    </p>
  );
}
