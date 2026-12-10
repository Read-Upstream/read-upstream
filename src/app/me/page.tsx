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
import { INTEGRATED_APPS, OPEN_CLUBS } from "@/lib/site";
import { getMarathon } from "@/lib/marathons";
import { meetingDateLabel } from "@/lib/history";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { EventRow } from "@/components/EventRow";
import { ShareReview } from "./ShareReview";
import { storeLinksForTitle } from "@/lib/store-links";
import { AccountSettings } from "./AccountSettings";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { getChapter } from "@/lib/db";
import { detailsFor, historyOf, myRsvps, type Answer } from "@/lib/meetings";
import { Stars } from "@/components/Stars";
import { addDays, todayISO } from "@/lib/dates";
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

  const roles = new Map(clubs.map((c) => [c.slug, c.role]));
  // Club meetings and read-a-thons share one "Coming up" list, soonest first, in one row format.
  const meetingRows = upcoming.map(({ club, c, m, invited }) => {
    const d = invited ? undefined : details[m!.id];
    const a = answers[m!.id];
    // A time only when the day is set: a tentative date shows just its month.
    const time = m!.date_precision === "day" ? d?.start_time ?? c?.meeting_time ?? null : null;
    const organizer = roles.get(club.slug) === "organizer";
    return {
      key: `m-${m!.id}`,
      when: m!.date,
      row: (
        <EventRow
          href={`/c/${club.slug}/m/${m!.number}`}
          art={<Cover src={m!.book_cover_url} title={m!.book_title ?? "Book to be chosen"} author={m!.book_author} className="w-14" />}
          eyebrow={
            <>
              {invited ? "You're invited · " : ""}
              {meetingDateLabel(m!)}
              {time ? `, ${time}` : ""}
              {c?.virtual && c.time_zone && time ? ` ${zoneShort(c.time_zone)}` : ""}
              {c?.virtual && c.time_zone && time ? <YourTime date={m!.date} time={time} tz={c.time_zone} className="normal-case" /> : null}
            </>
          }
          title={m!.book_title ?? "Book to be chosen"}
          sub={`${club.name}${c?.virtual ? " · Online" : (d?.place ?? c?.place) ? ` · ${d?.place ?? c?.place}` : c?.town ? ` · ${c.town}` : ""}`}
          status={a ? ANSWER[a] : "RSVP now"}
          statusStrong={!a}
          manage={organizer ? { href: `/c/${club.slug}/dashboard` } : undefined}
        />
      ),
    };
  });
  const marathonRows = marathons.map((m, i) => {
    const first = m.finalDate ?? [...m.dates].sort()[0] ?? null;
    const last = m.finalDate ? addDays(m.finalDate, m.days - 1) : [...m.dates].sort().at(-1) ?? null;
    const past = Boolean(last && last < today);
    return {
      key: `r-${m.slug}`,
      when: first ?? "9999",
      past,
      row: (
        <EventRow
          href={`/read-a-thons/e/${m.slug}`}
          art={<Cover src={covers[i]} title={m.title} author={getMarathon(m.marathonId)?.tradition ?? null} className="w-14" />}
          eyebrow={`Read-a-thon · ${
            m.finalDate
              ? dateLabel(m.finalDate, m.days, m.monthOnly)
              : m.dates.length
                ? `Choosing between ${m.dates.length} ${m.dates.length === 1 ? "date" : "dates"}`
                : "No date yet"
          }`}
          title={m.title}
          sub={[m.group, m.town].filter(Boolean).join(" · ")}
          status={past ? "You organized it" : "You're organizing"}
          manage={{ href: `/read-a-thons/e/${m.slug}/organize` }}
        />
      ),
    };
  });
  const coming = [...meetingRows, ...marathonRows.filter((r) => !r.past)].sort((a, b) => a.when.localeCompare(b.when));
  const pastMarathons = marathonRows.filter((r) => r.past).sort((a, b) => b.when.localeCompare(a.when));

  return (
    <div className="page py-10">
      <p className="eyebrow">Signed in as {me.name}</p>
      <h1 className="mt-1 text-title">My Events</h1>

      {coming.length > 0 && (
        <section className="mt-6" aria-labelledby="coming-up">
          <h2 id="coming-up" className="text-heading">Coming up</h2>
          <ul className="mt-3 space-y-3">
            {coming.map((x) => (
              <li key={x.key}>{x.row}</li>
            ))}
          </ul>
        </section>
      )}

      {clubs.length > 0 && <h2 className="mt-10 text-heading">Book clubs</h2>}
      {clubs.length === 0 ? (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
          <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {[...clubs].sort((a, b) => (a.role === b.role ? 0 : a.role === "organizer" ? -1 : 1)).map((c) => (
            <li key={c.slug}>
              <EventRow
                href={`/c/${c.slug}`}
                art={<AudienceIcon audience={c.audience as Audience} size={44} />}
                title={c.name}
                sub={`${AUDIENCE_LABEL[c.audience as Audience] ?? "Book club"} · ${c.role === "organizer" ? "Organizer" : "Member"}`}
                manage={c.role === "organizer" ? { href: `/c/${c.slug}/dashboard` } : undefined}
              />
            </li>
          ))}
        </ul>
      )}

      {pastMarathons.length > 0 && (
        <section className="mt-10" aria-labelledby="past-marathons">
          <h2 id="past-marathons" className="text-heading">Read-a-thons you ran</h2>
          <ul className="mt-3 space-y-3">
            {pastMarathons.map((x) => (
              <li key={x.key}>{x.row}</li>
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
              <li key={m.id} className="py-3">
                <Link href={`/c/${club.slug}/m/${m.number}`} className="flex items-center gap-4 no-underline">
                  <Cover src={m.book_cover_url} title={m.book_title ?? "Untitled"} author={m.book_author} className="w-10 shrink-0" />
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
                {!h.attended && roles.get(club.slug) === "organizer" && (
                  <p className="mt-1 pl-14 text-sm text-fg-muted">
                    Were you there?{" "}
                    <Link href={`/c/${club.slug}/m/${m.number}#came`} className="link">Mark who came</Link> and it counts as a meeting attended.
                  </p>
                )}
                {(h.review || h.stars) && m.book_title && (
                  <div className="mt-2 space-y-1 pl-14">
                    {h.review && <p className="max-w-reading text-fg">&ldquo;{h.review}&rdquo;</p>}
                    <ShareReview links={storeLinksForTitle(m.book_title, m.book_author)} review={h.review} stars={h.stars} />
                  </div>
                )}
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

      <section className="card mt-10 p-5" aria-labelledby="connected-apps">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="connected-apps" className="eyebrow font-sans">Connected apps</h2>
          <Link href="/me/connections" className="link text-sm">Apps you&rsquo;ve connected</Link>
        </div>
        <ul className="mt-3 divide-y divide-line">
          {INTEGRATED_APPS.map((x) => {
            const live = app && (app.id === x.id || app.name === x.name) ? app : null;
            const conn = live ? linked : null;
            return (
              <li key={x.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
                <span className="min-w-0 flex-1">
                  <a href={x.url} target="_blank" rel="noopener noreferrer" className="serif block text-subheading leading-tight text-fg no-underline hover:underline">{x.name}</a>
                  <span className="block text-sm text-fg-muted">
                    {x.blurb}{" "}
                    {conn?.status === "active"
                      ? `Gets ${x.sees}.`
                      : conn
                        ? "Needs reconnecting."
                        : live
                          ? `Connect it and it gets ${x.sees}. Nothing else.`
                          : "Connecting is coming soon."}
                  </span>
                </span>
                {conn?.status === "active" ? (
                  <Link href="/me/connections" className="btn-secondary btn-sm shrink-0">Connected · Manage</Link>
                ) : live ? (
                  <a href={`/connect/${live.id}`} className="btn-primary btn-sm shrink-0">{conn ? "Reconnect" : "Connect"}</a>
                ) : (
                  <span className="shrink-0 text-sm text-fg-muted">Coming soon</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <AccountSettings name={me.name} email={me.email} />

      <div className="mt-10">
        <HomeScreenSteps />
      </div>
    </div>
  );
}
