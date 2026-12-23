import { fmtDate, type Answer, type RosterEntry } from "@/lib/marathon-event-types";

const ANSWER: Record<Answer, string> = { yes: "Yes", maybe: "Maybe", no: "No" };
const weekday = (iso: string) => fmtDate(iso, { weekday: "short" });
const monthDay = (iso: string) => fmtDate(iso, { month: "short", day: "numeric" });
const short = (iso: string) => fmtDate(iso, { weekday: "short", month: "short", day: "numeric" });

/**
 * Who's replied, near the top of the invite (Jordan, 12 Dec: "I want people to know which families, kids,
 * chaperones have signed up ... and which dates they can make work"). First names of the adults who replied and a
 * count of kids, never kids' names (Jordan, 22 Dec) or contact details.
 * Once the date is set, anyone who said no to it drops off the list.
 *
 * Jordan, 17 Dec: "show more and say less". Date totals are a bar per date (yes in ink, maybe in salmon, the
 * same colours as RsvpSummary), and each person's answers are icons in a grid, one column per date. The second-night
 * moon goes by whoever the form asked about: the kids' count on a family RSVP, the name on a chaperone sign-up.
 */
export function WhosComing({ roster, dates, finalDate }: { roster: RosterEntry[]; dates: string[]; finalDate: string | null }) {
  const shown = finalDate ? roster.filter((r) => r.dates[finalDate] !== "no") : roster;
  const families = shown.filter((r) => r.kids > 0);
  const kids = families.reduce((a, r) => a + r.kids, 0);
  const chaperones = shown.filter((r) => r.chaperone).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const cols = finalDate ? [] : dates;
  const anyMaybe = shown.some((r) => cols.some((d) => r.dates[d] === "maybe") || (finalDate && r.dates[finalDate] === "maybe"));
  const anyNo = shown.some((r) => cols.some((d) => r.dates[d] === "no"));
  const anyNight = shown.some((r) => r.secondNight);

  return (
    <section id="coming" className="@container mt-8 scroll-mt-6" aria-labelledby="coming-h">
      <h2 id="coming-h" className="text-heading">Who&rsquo;s coming</h2>
      {shown.length === 0 ? (
        <p className="mt-1 text-fg-muted">
          No replies yet. Be the first: <a href="#reply" className="link">RSVP for your family</a>.
        </p>
      ) : (
        <>
          <p className="mt-1">
            {plural(families.length, "family", "families")} · {plural(kids, "kid", "kids")} · {plural(chaperones, "chaperone", "chaperones")}
          </p>

          {cols.length > 1 && <DateBars dates={cols} roster={shown} />}

          <div className="inset mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-y-2 text-left">
              <caption className="sr-only">Each reply{cols.length ? " and the dates it can make" : ""}</caption>
              {cols.length > 0 && (
                <thead>
                  <tr>
                    <th scope="col" className="sr-only">Name</th>
                    {cols.map((d) => (
                      <th key={d} scope="col" className="w-14 px-1 text-center align-bottom text-xs font-semibold leading-tight">
                        <span className="block text-fg-muted">{weekday(d)}</span>
                        {monthDay(d)}
                      </th>
                    ))}
                  </tr>
                </thead>
              )}
              <tbody>
                {shown.map((r, i) => (
                  <tr key={i}>
                    <th scope="row" className="pr-2 align-middle font-normal">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <span className="font-semibold">{r.name}</span>
                        {r.chaperone && <span className="badge">Chaperone</span>}
                        {/* The family form asks whether the kids are staying; the chaperone sign-up asks about the adult (Jordan, 17 Dec). */}
                        {r.secondNight && r.kids === 0 && <IconNight />}
                        {finalDate && r.dates[finalDate] === "maybe" && <AnswerIcon a="maybe" />}
                      </span>
                      {r.kids > 0 && (
                        <span className="flex items-center gap-1.5 text-sm text-fg-muted">
                          {plural(r.kids, "kid", "kids")}
                          {r.secondNight && <IconNight label="Kids staying the second night" small />}
                        </span>
                      )}
                    </th>
                    {cols.map((d) => (
                      <td key={d} className="px-1 text-center align-middle">
                        <AnswerIcon a={r.dates[d]} date={short(d)} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-muted" aria-label="Key">
            {cols.length > 0 && <KeyItem icon={<AnswerIcon a="yes" decorative />} text="Yes" />}
            {anyMaybe && <KeyItem icon={<AnswerIcon a="maybe" decorative />} text="Maybe" />}
            {anyNo && <KeyItem icon={<AnswerIcon a="no" decorative />} text="No" />}
            {anyNight && <KeyItem icon={<IconNight decorative />} text="Staying the second night" />}
          </ul>
        </>
      )}
    </section>
  );
}

/** One bar per date option: yes in ink, maybe in salmon, out of everyone who replied. The leading date is marked. */
function DateBars({ dates, roster }: { dates: string[]; roster: RosterEntry[] }) {
  const total = roster.length;
  const rows = dates.map((d) => ({
    d,
    yes: roster.filter((r) => r.dates[d] === "yes").length,
    maybe: roster.filter((r) => r.dates[d] === "maybe").length,
  }));
  const best = Math.max(...rows.map((r) => r.yes * 2 + r.maybe));
  const pct = (n: number) => `${total ? (n / total) * 100 : 0}%`;
  return (
    <ul className="mt-4 space-y-3" aria-label="Replies by date">
      {rows.map(({ d, yes, maybe }) => {
        const top = best > 0 && yes * 2 + maybe === best;
        return (
          <li key={d}>
            <p className="flex items-baseline justify-between gap-3 text-sm">
              <span className={top ? "font-semibold" : undefined}>
                {short(d)}
                {top && <span className="ml-2 badge">Most can come</span>}
              </span>
              <span className="whitespace-nowrap text-fg-muted">
                {yes} yes{maybe ? ` · ${maybe} maybe` : ""}
              </span>
            </p>
            <div
              className="mt-1 flex h-3 gap-0.5 overflow-hidden rounded-full bg-line"
              role="img"
              aria-label={`${short(d)}: ${yes} yes, ${maybe} maybe, out of ${total} replies`}
            >
              <span className="bg-fg" style={{ width: pct(yes) }} />
              <span className="bg-accent" style={{ width: pct(maybe) }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Yes: ink disc with a tick. Maybe: salmon disc with a question mark. No: outlined disc with a cross. No answer: a faint dot. */
function AnswerIcon({ a, date, decorative }: { a?: Answer; date?: string; decorative?: boolean }) {
  const label = decorative ? undefined : `${date ? `${date}: ` : ""}${a ? ANSWER[a] : "No answer"}`;
  const svg = { viewBox: "0 0 24 24", className: "inline-block size-6 align-middle", role: label ? "img" : undefined, "aria-label": label, "aria-hidden": label ? undefined : true } as const;
  if (a === "yes")
    return (
      <svg {...svg}>
        <circle cx="12" cy="12" r="11" fill="var(--fg)" />
        <path d="M7 12.5l3.2 3.2L17 8.8" fill="none" stroke="var(--page)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (a === "maybe")
    return (
      <svg {...svg}>
        <circle cx="12" cy="12" r="11" fill="var(--accent)" />
        <path d="M9.4 9.4a2.7 2.7 0 1 1 3.8 2.5c-.8.4-1.2 1-1.2 1.8v.4" fill="none" stroke="var(--on-accent)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="12" cy="17.4" r="1.2" fill="var(--on-accent)" />
      </svg>
    );
  if (a === "no")
    return (
      <svg {...svg}>
        <circle cx="12" cy="12" r="10.2" fill="none" stroke="var(--line-strong)" strokeWidth="1.6" />
        <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" stroke="var(--fg-muted)" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  return (
    <svg {...svg}>
      <circle cx="12" cy="12" r="2.5" fill="var(--line-strong)" />
    </svg>
  );
}

/** A crescent moon: staying the second night. */
function IconNight({ decorative, label = "Staying the second night", small }: { decorative?: boolean; label?: string; small?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`inline-block align-middle ${small ? "size-4" : "size-5"}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : label}
      aria-hidden={decorative ? true : undefined}
    >
      <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" fill="none" stroke="var(--fg)" strokeWidth="1.7" strokeLinejoin="round" />
    </svg>
  );
}

function KeyItem({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <li className="flex items-center gap-1.5">
      {icon}
      {text}
    </li>
  );
}
