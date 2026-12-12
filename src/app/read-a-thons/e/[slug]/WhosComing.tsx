import { fmtDate, type Answer, type RosterEntry } from "@/lib/marathon-event-types";

const ANSWER: Record<Answer, string> = { yes: "Yes", maybe: "Maybe", no: "No" };
const short = (iso: string) => fmtDate(iso, { weekday: "short", month: "short", day: "numeric" });

/**
 * Who's replied, near the top of the invite (Jordan, 12 Dec: "I want people to know which families, kids,
 * chaperones have signed up ... and which dates they can make work"). First names only, never contact details.
 * Once the date is set, anyone who said no to it drops off the list.
 */
export function WhosComing({ roster, dates, finalDate }: { roster: RosterEntry[]; dates: string[]; finalDate: string | null }) {
  const shown = finalDate ? roster.filter((r) => r.dates[finalDate] !== "no") : roster;
  const families = shown.filter((r) => r.kids.length > 0);
  const kids = families.reduce((a, r) => a + r.kids.length, 0);
  const chaperones = shown.filter((r) => r.chaperone).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

  return (
    <section id="coming" className="mt-8 scroll-mt-6" aria-labelledby="coming-h">
      <h2 id="coming-h" className="text-heading">Who&rsquo;s coming</h2>
      {shown.length === 0 ? (
        <p className="mt-1 text-fg-muted">
          No replies yet. Be the first: <a href="#reply" className="link">RSVP for your family</a>.
        </p>
      ) : (
        <>
          <p className="mt-1">
            <strong>{plural(families.length, "family", "families")}</strong> · <strong>{plural(kids, "kid", "kids")}</strong> ·{" "}
            <strong>{plural(chaperones, "chaperone", "chaperones")}</strong>
            {finalDate ? " so far." : " so far, across the date options."}
          </p>
          {!finalDate && dates.length > 1 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {dates.map((d) => {
                const yes = shown.filter((r) => r.dates[d] === "yes").length;
                const maybe = shown.filter((r) => r.dates[d] === "maybe").length;
                return (
                  <li key={d} className="inset text-sm">
                    <span className="font-semibold">{short(d)}</span>: {yes} yes{maybe ? `, ${maybe} maybe` : ""}
                  </li>
                );
              })}
            </ul>
          )}
          <ul className="mt-4 grid gap-3 @xl:grid-cols-2">
            {shown.map((r, i) => (
              <li key={i} className="inset">
                <p className="font-semibold">
                  {r.name}
                  {r.chaperone && <span className="ml-2 badge">Chaperone</span>}
                </p>
                {r.kids.length > 0 && <p className="text-sm">Kids: {r.kids.join(", ")}</p>}
                {r.secondNight && <p className="text-sm">Staying the second night</p>}
                {finalDate ? (
                  r.dates[finalDate] === "maybe" && <p className="text-sm text-fg-muted">Maybe</p>
                ) : (
                  <p className="text-sm text-fg-muted">
                    {dates.map((d) => `${short(d)}: ${r.dates[d] ? ANSWER[r.dates[d]] : "no answer"}`).join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
