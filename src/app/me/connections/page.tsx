import Link from "next/link";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { clubsOf, currentPerson } from "@/lib/members";
import { getChapter } from "@/lib/db";
import { appConfig, getConnection, recentEvents, syncUpcoming, TOPICS, type SentEvent } from "@/lib/connections";
import { ClubSwitch, DisconnectButton, HistoryAsk, TopicSwitch } from "./ConnectionControls";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Connected apps", robots: { index: false } };

const ERRORS: Record<string, string> = {
  expired: "That took too long or was opened in another browser. Please try again.",
  declined: "Nothing was connected.",
  failed: "We couldn't finish connecting just now. Please try again in a minute.",
};

const WHAT: Record<string, string> = {
  "club.joined": "Joined a club",
  "club.left": "Left a club",
  "meeting.scheduled": "Upcoming meeting",
  "meeting.cancelled": "Meeting cancelled",
  "rsvp.set": "RSVP",
  "meeting.attended": "Went to a meeting",
  "book.finished": "Finished the book",
  "meeting.hosted": "Hosting a meeting",
  "question.added": "Discussion question",
  "marathon.joined": "Read-aloud marathon",
  "connection.test": "Connected",
};

function describe(e: SentEvent) {
  const d = e.payload.data as {
    club?: { name?: string };
    meeting?: { book?: { title?: string } | null; number?: number };
    marathon?: { name?: string };
    attended?: boolean;
    finished?: boolean;
    hosting?: boolean;
    answer?: string;
  };
  let what = WHAT[e.type] ?? e.type;
  if (e.type === "meeting.attended" && d.attended === false) what = "Not at a meeting";
  if (e.type === "book.finished" && d.finished === false) what = "Didn't finish the book";
  if (e.type === "meeting.hosted" && d.hosting === false) what = "No longer hosting";
  if (e.type === "rsvp.set" && d.answer) what = d.answer === "yes" ? "Coming to a meeting" : d.answer === "maybe" ? "Maybe coming" : "Can't make a meeting";
  const about = [d.meeting?.book?.title ?? (d.meeting?.number ? `Meeting ${d.meeting.number}` : null), d.club?.name ?? d.marathon?.name]
    .filter(Boolean)
    .join(" · ");
  return { what: e.payload.backfill ? `${what} (history)` : what, about };
}

const STATUS: Record<SentEvent["status"], string> = { sent: "Sent", pending: "Waiting to send", failed: "Didn't go through" };

export default async function Connections({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const app = appConfig();
  if (!app) notFound();
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/me/connections");
  const q = await searchParams;
  let conn = await getConnection(me.id, app.id);
  if (conn?.status === "active") {
    await syncUpcoming(me.id).catch((e) => console.error("connections sync", e));
    conn = await getConnection(me.id, app.id);
  }
  const clubs = await clubsOf(me.id);
  const clubRows = (
    await Promise.all(clubs.map(async (c) => ({ c, id: (await getChapter(c.slug))?.id ?? null })))
  ).filter((x): x is { c: (typeof clubs)[number]; id: string } => Boolean(x.id));
  const events = conn ? await recentEvents(me.id, app.id) : [];
  const connectHref = `/connect/${app.id}`;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/me" className="link text-sm">‹ My book clubs</Link>
      <p className="eyebrow mt-4">Connected apps</p>
      <h1 className="mt-1 text-title">{app.name}</h1>

      {q.error && ERRORS[q.error] && <p className="card mt-6 p-4">{ERRORS[q.error]}</p>}

      {!conn ? (
        <>
          <p className="mt-4 text-lg">
            Connect {app.name} and your reading shows up there on its own: the clubs you&rsquo;re in, the books you finish, and the
            meetings you go to or host.
          </p>
          <section className="card mt-6 p-5">
            <h2 className="text-subheading serif">What gets shared</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {TOPICS.filter((t) => t.on).map((t) => (
                <li key={t.id}>{t.label}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-fg-muted">
              Star ratings, reviews and questions stay here unless you turn them on. You can switch any of it off, or turn off a whole
              club, after you connect.
            </p>
            <h2 className="mt-5 text-subheading serif">Never shared</h2>
            <p className="mt-1 text-fg-muted">
              Other members&rsquo; names, emails, RSVPs or reviews, organizer links, and meeting addresses.
            </p>
          </section>
          <a href={connectHref} className="btn-primary mt-6">Connect {app.name}</a>
          <p className="mt-3 text-sm text-fg-muted">You&rsquo;ll sign in to {app.name} and approve it there, then come back here.</p>
        </>
      ) : (
        <>
          <p className="mt-4 text-lg">
            Connected{conn.account_label ? ` as ${conn.account_label}` : ""}. Your reading is sent to {app.name} as it happens.
          </p>

          {conn.status === "needs_reconnect" && (
            <div className="card mt-6 p-5">
              <p className="font-semibold">{app.name} isn&rsquo;t accepting updates from this link any more.</p>
              <p className="mt-1 text-fg-muted">Connect again to pick up where you left off.</p>
              <a href={connectHref} className="btn-primary mt-4">Connect again</a>
            </div>
          )}

          {conn.status === "active" && !conn.backfilled_at && <HistoryAsk appName={app.name} />}

          <section className="card mt-6 space-y-4 p-5" aria-labelledby="share">
            <h2 id="share" className="text-subheading serif">What to share</h2>
            {TOPICS.map((t) => (
              <TopicSwitch key={t.id} topic={t.id} label={t.label} initial={conn!.topics.includes(t.id)} />
            ))}
          </section>

          {clubRows.length > 0 && (
            <section className="card mt-6 space-y-4 p-5" aria-labelledby="which-clubs">
              <h2 id="which-clubs" className="text-subheading serif">Which clubs</h2>
              {clubRows.map(({ c, id }) => (
                <ClubSwitch key={id} chapterId={id} name={c.name} initial={!conn!.clubs_off.includes(id)} />
              ))}
            </section>
          )}

          <section className="mt-10" aria-labelledby="sent">
            <h2 id="sent" className="text-heading">What we&rsquo;ve sent</h2>
            {events.length === 0 ? (
              <p className="mt-2 text-fg-muted">Nothing yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {events.map((e) => {
                  const d = describe(e);
                  return (
                    <li key={e.id} className="flex items-baseline gap-3 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block">{d.what}</span>
                        {d.about && <span className="block text-sm text-fg-muted">{d.about}</span>}
                      </span>
                      <span className={`shrink-0 text-xs ${e.status === "failed" ? "font-semibold text-fg" : "text-fg-muted"}`}>
                        {STATUS[e.status]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="mt-10 border-t border-line pt-6">
            <DisconnectButton appName={app.name} />
          </div>
        </>
      )}
    </div>
  );
}
