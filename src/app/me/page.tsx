import { zoneShort } from "@/lib/where";
import { YourTime } from "@/components/YourTime";
import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clubsOf, currentPerson, remindersOn } from "@/lib/members";
import { RemindersToggle } from "./RemindersToggle";
import { ClubEmailsToggle } from "./ClubEmailsToggle";
import { clubEmailsOn } from "@/lib/club-email";
import { emailOn } from "@/lib/email";
import { AUDIENCE_LABEL, publicClub } from "@/lib/clubs";
import { OPEN_CLUBS } from "@/lib/site";
import { getMarathon } from "@/lib/marathons";
import { meetingDateLabel } from "@/lib/history";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { getChapter } from "@/lib/db";
import { detailsFor, historyOf, myRsvps, type Answer } from "@/lib/meetings";
import { Stars } from "@/components/Stars";
import { todayISO } from "@/lib/dates";
import { Cover } from "@/components/Cover";
import { marathonCover, marathonsOrganizedBy } from "@/lib/marathon-events";
import { dateLabel } from "@/lib/marathon-event-types";
import { appConfig, getConnection } from "@/lib/connections";

const ANSWER: Record<Answer, string> = { yes: "You're coming", maybe: "You said maybe", no: "You can't make it" };

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Events", robots: { index: false } };

export default async function Me() {
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/me");
  const [clubs, reminders, clubEmails, marathons] = await Promise.all([
    clubsOf(me.id),
    remindersOn(me.id),
    clubEmailsOn(me.id),
    marathonsOrganizedBy(me.id),
  ]);
  const today = todayISO();
  const nexts = await Promise.all(
    clubs.map(async (club) => {
      const c = await getChapter(club.slug);
      const m = c?.meetings.find((x) => x.date >= today) ?? null;
      return { club, c, m };
    }),
  );
  // Clubs open to every account (OPEN_CLUBS): their next meeting shows here as an invitation,
  // with only what visitors see (the month), until the person answers yes or maybe and joins.
  const invites = (
    await Promise.all(
      OPEN_CLUBS.filter((slug) => !clubs.some((c) => c.slug === slug)).map(async (slug) => {
        const full = await getChapter(slug).catch(() => null);
        if (!full) return null;
        const c = publicClub(full);
        const m = c.meetings.find((x) => x.date >= today) ?? null;
        return m ? { club: { slug, name: c.name }, c, m, invited: true } : null;
      }),
    )
  ).filter((x) => x !== null);
  const covers = await Promise.all(
    marathons.map((m) => {
      const book = getMarathon(m.marathonId);
      return book ? marathonCover(book).catch(() => null) : Promise.resolve(null);
    }),
  );
  const ids = [...nexts, ...invites].flatMap((x) => (x.m ? [x.m.id] : []));
  const [details, answers, history] = await Promise.all([detailsFor(ids), myRsvps(me.id, ids), historyOf(me.id)]);
  const read = nexts
    .flatMap(({ club, c }) => (c?.meetings ?? []).filter((m) => m.date <= today && history[m.id]).map((m) => ({ club, m, h: history[m.id] })))
    .sort((a, b) => b.m.date.localeCompare(a.m.date));
  const cameCount = read.filter((x) => x.h.attended).length;
  const finishedCount = read.filter((x) => x.h.finished).length;
  const app = appConfig();
  const linked = app ? await getConnection(me.id, app.id) : null;
  const upcoming = [...nexts.filter((x) => x.m).map((x) => ({ ...x, invited: false })), ...invites]
    .filter((x) => !(x.invited && answers[x.m!.id] === "no"))
    .sort((a, b) => a.m!.date.localeCompare(b.m!.date));

  return (
    <div className="page py-10">
      <p className="eyebrow">Signed in as {me.name}</p>
      <h1 className="mt-1 text-title">My Events</h1>

      {upcoming.length > 0 && (
        <section className="mt-6" aria-labelledby="coming-up">
          <h2 id="coming-up" className="text-heading">Coming up</h2>
          <ul className="mt-3 space-y-3">
            {upcoming.map(({ club, c, m, invited }) => {
              const d = invited ? undefined : details[m!.id];
              const a = answers[m!.id];
              // A time only when the day is set: a tentative date shows just its month.
              const time = m!.date_precision === "day" ? d?.start_time ?? c?.meeting_time ?? null : null;
              return (
                <li key={club.slug}>
                  <Link href={`/c/${club.slug}/m/${m!.number}`} className="card flex gap-4 p-4 no-underline hover:border-fg">
                    <Cover src={m!.book_cover_url} title={m!.book_title ?? "Book to be chosen"} author={m!.book_author} className="w-14 shrink-0 text-[7px]" />
                    <span className="min-w-0 flex-1">
                      <span className="eyebrow block">
                        {invited ? "You're invited · " : ""}
                        {meetingDateLabel(m!)}
                        {time ? `, ${time}` : ""}
                        {c?.virtual && c.time_zone && time ? ` ${zoneShort(c.time_zone)}` : ""}
                        {c?.virtual && c.time_zone && time ? <YourTime date={m!.date} time={time} tz={c.time_zone} className="normal-case" /> : null}
                      </span>
                      <span className="serif block text-subheading leading-tight text-fg">{m!.book_title ?? "Book to be chosen"}</span>
                      <span className="block text-sm text-fg-muted">{club.name}{c?.virtual ? " · Online" : (d?.place ?? c?.place) ? ` · ${d?.place ?? c?.place}` : c?.town ? ` · ${c.town}` : ""}</span>
                      <span className={`mt-1 block text-sm ${a ? "text-fg" : "font-semibold text-fg"}`}>{a ? ANSWER[a] : "RSVP now"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {clubs.length > 0 && <h2 className="mt-8 text-heading">Book clubs</h2>}
      {clubs.length === 0 ? (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
          <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {[...clubs].sort((a, b) => (a.role === b.role ? 0 : a.role === "organizer" ? -1 : 1)).map((c) => (
            <li key={c.slug}>
              <Link href={c.role === "organizer" ? `/c/${c.slug}/dashboard` : `/c/${c.slug}`} className="card flex items-center gap-4 p-4 no-underline hover:border-fg">
                <AudienceIcon audience={c.audience as Audience} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="serif block text-subheading leading-tight text-fg">{c.name}</span>
                  <span className="text-sm text-fg-muted">
                    {AUDIENCE_LABEL[c.audience as Audience] ?? "Book club"} · {c.role === "organizer" ? "Organizer" : "Member"}
                  </span>
                </span>
                {c.role === "organizer" ? (
                  <span className="btn-primary btn-sm shrink-0">Dashboard</span>
                ) : (
                  <span aria-hidden="true" className="text-heading text-fg">›</span>
                )}
              </Link>
              {c.role === "organizer" && (
                <span className="mt-2 ml-1 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <Link href={`/c/${c.slug}/organize`} className="link">Organizer tools</Link>
                  <Link href={`/c/${c.slug}`} className="link">Club page</Link>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {marathons.length > 0 && (
        <section className="mt-10" aria-labelledby="my-marathons">
          <h2 id="my-marathons" className="text-heading">Read-a-thons you organize</h2>
          <ul className="mt-3 space-y-3">
            {marathons.map((m, i) => (
              <li key={m.slug} className="card flex gap-4 p-4">
                <Cover src={covers[i]} title={m.title} author={getMarathon(m.marathonId)?.tradition ?? null} className="w-14 shrink-0 self-start text-[7px]" />
                <div className="min-w-0 flex-1">
                <p className="eyebrow">
                  {m.finalDate
                    ? dateLabel(m.finalDate, m.days, m.monthOnly)
                    : m.dates.length
                      ? `Choosing between ${m.dates.length} ${m.dates.length === 1 ? "date" : "dates"}`
                      : "No date yet"}
                  {m.town ? ` · ${m.town}` : ""}
                </p>
                <p className="serif mt-1 text-subheading leading-tight">{m.title}</p>
                <p className="text-sm text-fg-muted">{m.group}</p>
                <span className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
                  <Link href={`/read-a-thons/e/${m.slug}/organize?edit=1`} className="link">Edit</Link>
                  <Link href={`/read-a-thons/e/${m.slug}/organize`} className="link">Replies and headcount</Link>
                  <Link href={`/read-a-thons/e/${m.slug}`} className="link">Invite page</Link>
                </span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/start" className="btn-secondary">Start a book club with your community</Link>
        <Link href="/read-a-thons/invite" className="btn-quiet">Plan a read-a-thon</Link>
      </div>

      {read.length > 0 && (
        <section className="mt-10" aria-labelledby="my-reading">
          <h2 id="my-reading" className="text-heading">What I&rsquo;ve read</h2>
          <p className="mt-1 text-fg-muted">
            {cameCount} {cameCount === 1 ? "meeting" : "meetings"} attended · {finishedCount} {finishedCount === 1 ? "book" : "books"} finished
          </p>
          <ul className="mt-4 divide-y divide-line">
            {read.map(({ club, m, h }) => (
              <li key={m.id}>
                <Link href={`/c/${club.slug}/m/${m.number}`} className="flex items-center gap-4 py-3 no-underline">
                  <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-10 shrink-0 text-[5px]" />
                  <span className="min-w-0 flex-1">
                    <span className="serif block text-lg leading-tight text-fg">{m.book_title ?? `No. ${m.number}`}</span>
                    <span className="block text-sm text-fg-muted">
                      {club.name}
                      {meetingDateLabel(m, { weekday: false }) ? ` · ${meetingDateLabel(m, { weekday: false })}` : ""}
                      {h.attended ? " · came" : ""}
                    </span>
                  </span>
                  {h.stars ? <Stars value={h.stars} size={14} /> : h.finished === false ? <span className="text-xs text-fg-muted">Didn&rsquo;t finish</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {clubs.length > 0 && !emailOn() && (
        <p className="card mt-10 p-5 text-fg-muted">
          Meeting reminders and club emails are coming soon. Until then, use Add to calendar on each meeting.
        </p>
      )}
      {clubs.length > 0 && emailOn() && (
        <div className="card mt-10 space-y-4 p-5">
          <RemindersToggle initial={reminders} />
          <ClubEmailsToggle initial={clubEmails} />
        </div>
      )}

      <Link href="/me/connections" className="card mt-10 block p-5 no-underline hover:border-fg">
        <span className="eyebrow block">Connected apps</span>
        <span className="mt-1 block text-fg">
          {app && linked?.status === "active"
            ? `Your reading is sent to ${app.name}.`
            : app && linked
              ? `${app.name} needs reconnecting.`
              : app
                ? `Send your clubs, books and meetings to ${app.name}, or see apps you've connected.`
                : "Apps you've let see your reading."}
        </span>
      </Link>

      <div className="mt-10">
        <HomeScreenSteps />
      </div>
    </div>
  );
}
