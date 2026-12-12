import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChapter } from "@/lib/db";
import { currentPerson, roleIn } from "@/lib/members";
import { historyOf } from "@/lib/meetings";
import { meetingDateLabel } from "@/lib/history";
import { todayISO } from "@/lib/dates";
import { isPast } from "@/lib/past-claims";
import { clubRoot } from "@/components/Breadcrumbs";
import { PageTitle } from "@/components/PageTitle";
import { PastClient, type PastRow } from "./PastClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your past meetings", robots: { index: false } };

/**
 * Your past meetings (Jordan, 12 Dec): every meeting the club has held, newest first, where a member ticks the ones
 * they came to and the books they read, with their rating. For a club that brought years of history, it's how each
 * member's record catches up in one sitting instead of a meeting page at a time.
 */
export default async function PastMeetingsPage({ params }: PageProps<"/c/[slug]/past">) {
  const { slug } = await params;
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();
  const crumbs = [clubRoot(Boolean(me), c.slug), { label: c.name, href: `/c/${c.slug}` }, { label: "Your past meetings" }];
  const role = me ? await roleIn(c.id, me.id) : null;
  if (!me || !role) {
    return (
      <div className="page py-10">
        <PageTitle crumbs={crumbs} title="Your past meetings">
          <p className="mt-3">
            Members say here which meetings they came to and which books they read.{" "}
            {me ? (
              <>Ask the club for its invite link to join.</>
            ) : (
              <Link href={`/signin?next=/c/${c.slug}/past`} className="link">Sign in</Link>
            )}
          </p>
        </PageTitle>
      </div>
    );
  }
  const history = await historyOf(me.id);
  const today = todayISO();
  const rows: PastRow[] = c.meetings
    .filter((m) => isPast(m, today) && m.book_title)
    .sort((a, b) => b.number - a.number)
    .map((m) => {
      const h = history[m.id];
      return {
        number: m.number,
        title: m.book_title!,
        author: m.book_author,
        when: meetingDateLabel(m, { weekday: false }),
        came: Boolean(h?.attended),
        finished: Boolean(h?.finished),
        stars: h?.finished && h.stars ? Number(h.stars) : null,
      };
    });

  return (
    <div className="page py-10">
      <PageTitle crumbs={crumbs} title="Your past meetings">
        <p className="mt-3 max-w-reading text-fg-muted">
          Tick the meetings you came to and the books you read, and rate the ones you read. It counts toward your
          reading record and your say in book picks. Only your club sees your ratings until you share one from its
          meeting page.
        </p>
      </PageTitle>
      {rows.length ? <PastClient slug={c.slug} rows={rows} /> : <p className="text-fg-muted">The club hasn&rsquo;t held a meeting with a book yet.</p>}
    </div>
  );
}
