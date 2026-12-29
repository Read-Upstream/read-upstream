import type { ReactNode } from "react";
import Link from "next/link";
import type { Dashboard, Upcoming } from "@/lib/dashboard";
import { formatDate } from "@/lib/dates";
import { monthLabel } from "@/lib/history";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { RsvpSummary } from "@/components/RsvpSummary";
import { SITE } from "@/lib/site";
import { Starter } from "./Starter";
import { GenreIcon } from "@/components/GenreIcons";

const pct = (x: number) => `${Math.round(x * 100)}%`;
const one = (x: number) => (Math.round(x * 10) / 10).toFixed(1);
const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/**
 * One club's organizer dashboard, everything under its title: next meeting, stats, attendance, reading,
 * the Meetings table, members, picking and growth. My Account's Organizer tab shows every club you organize, one
 * after another (Jordan, 11 Dec).
 * `idp` keeps heading ids unique when several clubs share a page. `next={false}` leaves out the Next
 * meeting card where the page already shows that meeting. `preview` draws every link as plain text, for the
 * invented sample club on /bring, whose meetings have no pages.
 */
export function ClubDashboard({
  d,
  slug,
  organize,
  clubName,
  inviteCode,
  idp = "",
  next = true,
  preview = false,
}: {
  d: Dashboard;
  slug: string;
  organize: string;
  clubName: string;
  inviteCode: string;
  idp?: string;
  next?: boolean;
  preview?: boolean;
}) {
  const started = d.booksRead > 0 || d.attendance.marked > 0;
  return (
    <>
    {next && <NextUp d={d} slug={slug} organize={organize} idp={idp} preview={preview} />}

    {d.starter ? (
      <>
        <Starter
          idp={idp}
          d={d}
          s={d.starter}
          slug={slug}
          organize={organize}
          clubName={clubName}
          inviteUrl={`${SITE.url}/c/${slug}/join?i=${encodeURIComponent(inviteCode)}`}
          history={<MeetingHistory d={d} slug={slug} idp={idp} preview={preview} />}
        />
        {d.picking.open > 0 && (
          <div className="mt-6 max-w-xl">
            <Picking d={d} organize={organize} idp={idp} preview={preview} />
          </div>
        )}
      </>
    ) : started ? (
      <>
        <section aria-label="Key numbers" className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Books read" value={String(d.booksRead)} note={d.since ? `since ${monthLabel(d.since)}` : "so far"} />
          <Stat
            label="Club rating"
            value={d.rating.value != null ? `${one(d.rating.value)} ★` : "–"}
            note={d.rating.value != null ? `average of ${plural(d.rating.books, "book")}` : "after 3 members rate a book"}
          />
          <Stat
            label="Finish rate"
            value={d.finish.rate != null ? pct(d.finish.rate) : "–"}
            note={d.finish.rate != null ? `of members who rated, last ${plural(d.finish.meetings, "book")}` : "when members rate books"}
          />
          <Stat
            label="Attendance"
            value={d.attendance.avg != null ? one(d.attendance.avg) : "–"}
            note={
              d.attendance.avg == null
                ? "mark who came on each meeting"
                : d.attendance.prevAvg != null
                  ? `average, last 12 · was ${one(d.attendance.prevAvg)}`
                  : "average per meeting"
            }
          />
          <Stat label="Active members" value={`${d.active.count} of ${d.active.of}`} note="came, RSVP'd yes or reviewed in 6 months" />
        </section>

        <Attendance d={d} idp={idp} />

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Reading d={d} idp={idp} />
          <Landed d={d} slug={slug} idp={idp} preview={preview} />
        </div>

        <MeetingHistory d={d} slug={slug} idp={idp} preview={preview} />
      </>
    ) : null}

    {!d.starter && (
    <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
      <Members d={d} idp={idp} />
      <div className="space-y-4">
        <Picking d={d} organize={organize} idp={idp} preview={preview} />
        <Growth d={d} idp={idp} />
      </div>
    </div>
    )}
    </>
  );
}

/**
 * Every past meeting, newest first, in a table that scrolls inside its card: who came, how many finished, the
 * rating and the questions. Was "Your first meetings", the first three only; this one keeps working at meeting
 * 100 (Jordan, 11 Dec). The header row stays put while the rows scroll.
 */
function MeetingHistory({ d, slug, idp, preview }: { d: Dashboard; slug: string; idp: string; preview: boolean }) {
  if (!d.history.length) return null;
  return (
    <section aria-labelledby={`history${idp}`} className="card mt-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`history${idp}`} className="text-heading">Meetings</h2>
        <p className="text-sm text-fg-muted">{plural(d.history.length, "meeting")}, newest first</p>
      </div>
      <div className="mt-3 max-h-96 overflow-auto" tabIndex={0} aria-label="Past meetings, scrollable">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-surface text-xs text-fg-muted">
            <tr>
              <th scope="col" className="py-2 pr-3 font-semibold">Meeting</th>
              <th scope="col" className="px-2 py-2 font-semibold">Came</th>
              <th scope="col" className="px-2 py-2 font-semibold">Finished</th>
              <th scope="col" className="px-2 py-2 font-semibold">Rating</th>
              <th scope="col" className="py-2 pl-2 font-semibold">Questions</th>
            </tr>
          </thead>
          <tbody>
            {d.history.map((m) => (
              <tr key={m.number}>
                <td className="py-2 pr-3">
                  <L preview={preview} href={`/c/${slug}/m/${m.number}`} className="no-underline hover:underline">
                    <span className="block">{m.title ?? `Meeting ${m.number}`}</span>
                    <span className="block text-xs text-fg-muted">No. {m.number} · {formatDate(m.date, { weekday: false })}</span>
                  </L>
                </td>
                <td className="px-2 py-2">{m.came ?? <span className="text-fg-muted">not marked</span>}</td>
                <td className="px-2 py-2">{m.rated ? `${m.finished} of ${m.rated}` : "–"}</td>
                <td className="px-2 py-2">{m.stars != null ? <Stars value={Math.round(m.stars * 2) / 2} size={13} label={`${m.stars.toFixed(1)} out of 5`} /> : "–"}</td>
                <td className="py-2 pl-2">{m.questions || "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Stat({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <div className="card p-4">
      <p className="text-sm font-semibold">{label}</p>
      <p className="serif mt-1 text-headline leading-none">{value}</p>
      <p className="mt-2 text-xs text-fg-muted">{note}</p>
    </div>
  );
}

function when(u: Upcoming) {
  return u.date ? formatDate(u.date) + (u.time ? `, ${u.time}` : "") : "Date not set";
}

function NextUp({ d, slug, organize, idp, preview }: { d: Dashboard; slug: string; organize: string; idp: string; preview: boolean }) {
  const n = d.next;
  if (!n)
    return (
      <section className="card mt-6 p-5">
        <p className="serif text-subheading">No meeting on the calendar.</p>
        <p className="mt-1 text-fg-muted">
          <L preview={preview} href={organize} className="link">Add the next date</L> so members can RSVP.
        </p>
      </section>
    );
  return (
    <section aria-labelledby={`next-up${idp}`} className="card mt-6 grid gap-6 p-5 md:grid-cols-[2fr_1.3fr_1fr]">
      <L preview={preview} href={`/c/${slug}/m/${n.number}`} className="flex gap-4 no-underline">
        <Cover src={n.cover} title={n.title ?? "Book to be chosen"} author={n.author} className="w-16 shrink-0" />
        <span className="min-w-0">
          <span id={`next-up${idp}`} className="eyebrow block">Next meeting · {when(n)}</span>
          <span className="serif mt-1 block text-heading leading-tight text-fg">{n.title ?? "Book to be chosen"}</span>
          <span className="mt-1 block text-sm text-fg-muted">
            {[n.place, n.host && `hosted by ${n.host}`, n.questions && plural(n.questions, "question") + " posted"].filter(Boolean).join(" · ")}
          </span>
          {n.missing.length > 0 && <span className="mt-2 block text-sm font-semibold text-fg">Still needs {n.missing.join(", ")}</span>}
        </span>
      </L>
      <div>
        <p className="text-sm font-semibold">RSVPs</p>
        <RsvpSummary rsvp={n.rsvp} className="mt-2" />
      </div>
      <div>
        <p className="text-sm font-semibold">After that</p>
        {d.later.length ? (
          <ul className="mt-2 space-y-1 text-sm">
            {d.later.map((u) => (
              <li key={u.number}>
                <L preview={preview} href={`/c/${slug}/m/${u.number}`} className="no-underline hover:underline">
                  {u.date ? formatDate(u.date, { weekday: false }) : "Date not set"} · {u.title ?? <span className="font-semibold">no book yet</span>}
                </L>
              </li>
            ))}
            {d.undatedLater > 0 && <li className="text-fg-muted">and {d.undatedLater} more</li>}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-fg-muted">
            Nothing yet. <L preview={preview} href={organize} className="link">Plan ahead</L>
          </p>
        )}
      </div>
    </section>
  );
}

function Attendance({ d, idp }: { d: Dashboard; idp: string }) {
  if (d.chart.length < 2)
    return (
      <section className="card mt-6 p-5">
        <h2 className="text-heading">Attendance over time</h2>
        <p className="mt-1 text-fg-muted">
          The chart starts once who came is marked on a couple of meetings. After each meeting, open it and tick who was there.
        </p>
      </section>
    );
  const max = Math.max(...d.chart.map((x) => x.count), 4);
  const n = d.chart.length;
  const line = d.chart.map((x, i) => `${((i + 0.5) / n) * 100},${100 - (x.avg / max) * 100}`).join(" ");
  const first = d.chart[0];
  const last = d.chart[n - 1];
  return (
    <section aria-labelledby={`att${idp}`} className="card mt-6 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={`att${idp}`} className="text-heading">Attendance over time</h2>
        <ul className="flex gap-4 text-sm text-fg-muted">
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="inline-block size-2.5 rounded-sm bg-accent" />People who came</li>
          <li className="flex items-center gap-1.5"><span aria-hidden="true" className="inline-block h-0.5 w-4 bg-fg" />6-meeting average</li>
        </ul>
      </div>
      <div /* token-exempt: the chart's baseline, not a divider */ className="relative mt-4 h-44 border-b border-line-strong">
        <div className="absolute inset-0 flex items-end gap-0.5">
          {d.chart.map((x) => (
            <div key={x.number} className="group relative flex h-full flex-1 items-end" title={`${formatDate(x.date, { weekday: false })}: ${x.count} came${x.title ? ` · ${x.title}` : ""}`}>
              <div className="w-full rounded-t bg-accent group-hover:bg-accent-deep" style={{ height: `${(x.count / max) * 100}%` }} />
            </div>
          ))}
        </div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
          <polyline points={line} fill="none" stroke="var(--fg)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        </svg>
      </div>
      <div className="mt-1 flex justify-between text-xs text-fg-muted">
        <span>{formatDate(first.date, { weekday: false })}</span>
        <span>{formatDate(last.date, { weekday: false })}</span>
      </div>
      {/* A table ignores sr-only's 1px width and widens the page on a phone, so the box around it is what hides it. */}
      <div className="sr-only">
        <table>
          <caption>People who came to each meeting</caption>
          <tbody>
            {d.chart.map((x) => (
              <tr key={x.number}><td>{x.date}</td><td>{x.title}</td><td>{x.count}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {d.best && (
        <p className="mt-3 text-sm text-fg-muted">
          Best turnout: {d.best.count} for {d.best.title ?? "a meeting"} on {formatDate(d.best.date, { weekday: false })}.
        </p>
      )}
    </section>
  );
}

function Reading({ d, idp }: { d: Dashboard; idp: string }) {
  const maxY = Math.max(...d.years.map((y) => y.books), 1);
  const maxG = Math.max(...d.genres.map((g) => g.books), 1);
  const hasTargets = d.genres.some((g) => g.target);
  return (
    <section aria-labelledby={`read${idp}`} className="card p-5">
      <h2 id={`read${idp}`} className="text-heading">What you&rsquo;ve read</h2>
      {d.years.length > 1 && (
        <>
          <p className="text-sm font-semibold mt-4">Books per year</p>
          <div className="mt-2 flex h-28 items-end gap-1.5" role="img" aria-label={d.years.map((y) => `${y.year}: ${y.books}`).join(", ")}>
            {d.years.map((y) => (
              <div key={y.year} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${y.year}: ${plural(y.books, "book")}`}>
                <span className="text-xs text-fg-muted">{y.books}</span>
                <div className="w-full rounded-t bg-accent" style={{ height: `${(y.books / maxY) * 70}%` }} />
                <span className="text-xs text-fg-muted">&rsquo;{String(y.year).slice(2)}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {d.genres.length > 0 && (
        <>
          <p className="text-sm font-semibold mt-5">By type{hasTargets ? " · tick shows your target" : ""}</p>
          <ul className="mt-2 space-y-2">
            {d.genres.map((g) => {
              const share = d.tagged ? g.books / d.tagged : 0;
              return (
                <li key={g.code} className="grid grid-cols-[minmax(0,12rem)_1fr_2.5rem] items-center gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-1.5" title={g.label}><GenreIcon code={g.code} className="size-4 shrink-0" /><span className="truncate">{g.label}</span></span>
                  <span className="relative h-2.5 rounded-full bg-line">
                    <span className="absolute inset-y-0 left-0 rounded-full bg-fg" style={{ width: `${(g.books / maxG) * 100}%` }} />
                    {g.target != null && (
                      <span
                        className="absolute -inset-y-1 w-0.5 bg-accent-deep"
                        style={{ left: `${Math.min(100, ((g.target / 100) * d.tagged / maxG) * 100)}%` }}
                        title={`Target ${g.target}%`}
                      />
                    )}
                  </span>
                  <span className="text-right text-fg-muted">{pct(share)}</span>
                </li>
              );
            })}
          </ul>
          {d.topTags.length > 0 && <p className="mt-4 text-sm text-fg-muted">Most read: {d.topTags.join(", ")}.</p>}
          {d.tagged < d.booksRead && <p className="mt-1 text-xs text-fg-muted">{d.booksRead - d.tagged} of {d.booksRead} books aren&rsquo;t sorted by type yet.</p>}
        </>
      )}
      {d.years.length <= 1 && d.genres.length === 0 && <p className="mt-2 text-fg-muted">This fills in as the club reads.</p>}
    </section>
  );
}

function Landed({ d, slug, idp, preview }: { d: Dashboard; slug: string; idp: string; preview: boolean }) {
  return (
    <section aria-labelledby={`landed${idp}`} className="card p-5">
      <h2 id={`landed${idp}`} className="text-heading">How the books landed</h2>
      {d.topRated.length ? (
        <>
          <p className="text-sm font-semibold mt-4">Highest rated</p>
          <ul className="mt-1">
            {d.topRated.map((b) => (
              <li key={b.number} className="flex items-center justify-between gap-3 py-2">
                <L preview={preview} href={`/c/${slug}/m/${b.number}`} className="min-w-0 truncate no-underline hover:underline">{b.title}</L>
                <span className="flex shrink-0 items-center gap-2 text-sm text-fg-muted">
                  {one(b.rating!)}
                  <Stars value={Math.round(b.rating! * 2) / 2} size={14} label={`${one(b.rating!)} out of 5`} />
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-fg-muted">Ratings show here once 3 or more members rate a book.</p>
      )}
      {d.leastFinished.length > 0 && (
        <>
          <p className="text-sm font-semibold mt-5">Fewest finished</p>
          <ul className="mt-1">
            {d.leastFinished.map((b) => (
              <li key={b.number} className="flex items-center justify-between gap-3 py-2">
                <L preview={preview} href={`/c/${slug}/m/${b.number}`} className="min-w-0 truncate no-underline hover:underline">{b.title}</L>
                <span className="shrink-0 text-sm text-fg-muted">{pct(b.finishRate!)} finished</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

function Members({ d, idp }: { d: Dashboard; idp: string }) {
  const quiet = d.members.filter((m) => m.quiet);
  const tracked = d.attendance.marked > 0;
  return (
    <section aria-labelledby={`members${idp}`} className="card p-5">
      <h2 id={`members${idp}`} className="text-heading">Members</h2>
      {d.members.length === 0 ? (
        <p className="mt-2 text-fg-muted">No one has joined yet.</p>
      ) : (
        <div role="region" aria-label="Members, scrollable" tabIndex={0} className="mt-3 relative overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-fg-muted">
              <tr>
                <th scope="col" className="py-2 pr-3 font-semibold">Name</th>
                {tracked && <th scope="col" className="px-2 py-2 font-semibold">Last 12</th>}
                {tracked && <th scope="col" className="px-2 py-2 font-semibold" title="Meetings in a row, most recent first">Streak</th>}
                <th scope="col" className="px-2 py-2 font-semibold">Reviews</th>
                {tracked && <th scope="col" className="py-2 pl-2 font-semibold">Last came</th>}
              </tr>
            </thead>
            <tbody>
              {d.members.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 pr-3">
                    {m.name}
                    {m.role === "organizer" && <span className="ml-1 text-xs text-fg-muted">organizer</span>}
                  </td>
                  {tracked && <td className="px-2 py-2">{m.came}</td>}
                  {tracked && <td className="px-2 py-2">{m.streak}</td>}
                  <td className="px-2 py-2">{m.reviews}</td>
                  {tracked && <td className="py-2 pl-2 whitespace-nowrap text-fg-muted">{m.lastCame ? formatDate(m.lastCame, { weekday: false }) : "–"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {quiet.length > 0 && (
        <p className="mt-3 text-sm text-fg-muted">
          {quiet.length === 1 ? `${quiet[0].name} has` : `${quiet.map((m) => m.name).join(", ")} have`} missed the last 3 or more meetings. A personal note often brings people back.
        </p>
      )}
      {!tracked && d.members.length > 0 && <p className="mt-3 text-sm text-fg-muted">Mark who came on each meeting page to see attendance and streaks here.</p>}
    </section>
  );
}

const PICKING = { organizer: "Organizer picks", vote: "Members vote", group: "Decided together at the meeting", turns: "Weighted representation voting", wheel: "Spin the wheel" } as const;

function Picking({ d, organize, idp, preview }: { d: Dashboard; organize: string; idp: string; preview: boolean }) {
  const p = d.picking;
  return (
    <section aria-labelledby={`picking${idp}`} className="card p-5">
      <h2 id={`picking${idp}`} className="text-heading">Picking the next book</h2>
      <dl className="mt-2 text-sm">
        <Row k="How you pick" v={PICKING[p.mode]} />
        <Row k="Open proposals" v={p.open ? `${p.open} from ${plural(p.proposers, "member")}` : "None"} />
        {p.mode === "vote" && <Row k="Members who've voted" v={`${p.voters} of ${d.growth.total}`} />}
        {p.leading && <Row k="Leading" v={`${p.leading.title} · ${plural(p.leading.votes, "vote")}`} />}
      </dl>
      <p className="mt-3 text-sm"><L preview={preview} href={organize} className="link">See proposals</L></p>
    </section>
  );
}

function Growth({ d, idp }: { d: Dashboard; idp: string }) {
  const g = d.growth;
  const s = d.signups;
  const maxW = s ? Math.max(...s.weeks.map((w) => w.count), 1) : 1;
  return (
    <section aria-labelledby={`growth${idp}`} className="card p-5">
      <h2 id={`growth${idp}`} className="text-heading">Growth</h2>
      <dl className="mt-2 text-sm">
        <Row k="Members" v={String(g.total)} />
        <Row k="Joined in the last year" v={String(g.newThisYear)} />
        {g.cameBack != null && <Row k="New members who came back" v={`${g.cameBack} of ${g.newcomers}`} />}
        {s && <Row k="Email sign-ups" v={`${s.total} · ${s.last30} in the last 30 days`} />}
        {g.firstIn != null && <Row k="First meeting" v={g.firstIn === 0 ? "Today" : `In ${plural(g.firstIn, "day")}`} />}
      </dl>
      {s && s.total > 0 && (
        <>
          <p className="text-sm font-semibold mt-4">Sign-ups, last 8 weeks</p>
          <div className="mt-2 flex h-16 items-end gap-1" role="img" aria-label={s.weeks.map((w) => `week of ${w.week}: ${w.count}`).join(", ")}>
            {s.weeks.map((w) => (
              <div key={w.week} className="flex h-full flex-1 items-end" title={`Week of ${formatDate(w.week, { weekday: false })}: ${w.count}`}>
                <div className="w-full rounded-t bg-accent" style={{ height: `${Math.max(w.count ? 8 : 2, (w.count / maxW) * 100)}%` }} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-4 py-2">
      <dt className="text-fg-muted">{k}</dt>
      <dd className="text-right">{v}</dd>
    </div>
  );
}

/** A link, or with `preview` (the sample club on /bring) the same text with nowhere to go. */
function L({ preview, href, className, children }: { preview: boolean; href: string; className?: string; children: ReactNode }) {
  if (preview) return <span className={className?.replace(/\b(link|hover:underline|no-underline)\b/g, "").trim() || undefined}>{children}</span>;
  return <Link href={href} className={className}>{children}</Link>;
}
