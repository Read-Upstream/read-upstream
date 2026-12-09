import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clubsOf, currentPerson } from "@/lib/members";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { SignOutButton } from "./SignOutButton";
import { getChapter } from "@/lib/db";
import { detailsFor, myRsvps, type Answer } from "@/lib/meetings";
import { formatDate, todayISO } from "@/lib/dates";
import { Cover } from "@/components/Cover";

const ANSWER: Record<Answer, string> = { yes: "You're coming", maybe: "You said maybe", no: "You can't make it" };

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My book clubs", robots: { index: false } };

export default async function Me() {
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/me");
  const clubs = await clubsOf(me.id);
  const today = todayISO();
  const nexts = await Promise.all(
    clubs.map(async (club) => {
      const c = await getChapter(club.slug);
      const m = c?.meetings.find((x) => x.date >= today) ?? null;
      return { club, c, m };
    }),
  );
  const ids = nexts.flatMap((x) => (x.m ? [x.m.id] : []));
  const [details, answers] = await Promise.all([detailsFor(ids), myRsvps(me.id, ids)]);
  const upcoming = nexts.filter((x) => x.m).sort((a, b) => a.m!.date.localeCompare(b.m!.date));

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="eyebrow">Signed in as {me.name}</p>
      <h1 className="mt-1 text-title">My book clubs</h1>

      {upcoming.length > 0 && (
        <section className="mt-6" aria-labelledby="coming-up">
          <h2 id="coming-up" className="text-heading">Coming up</h2>
          <ul className="mt-3 space-y-3">
            {upcoming.map(({ club, c, m }) => {
              const d = details[m!.id];
              const a = answers[m!.id];
              return (
                <li key={club.slug}>
                  <Link href={`/c/${club.slug}/m/${m!.number}`} className="card flex gap-4 p-4 no-underline hover:border-fg">
                    <Cover src={m!.book_cover_url} title={m!.book_title ?? "Book to be chosen"} author={m!.book_author} className="w-14 shrink-0 text-[7px]" />
                    <span className="min-w-0 flex-1">
                      <span className="eyebrow block">
                        {formatDate(m!.date)}
                        {(d?.start_time ?? c?.meeting_time) ? `, ${d?.start_time ?? c?.meeting_time}` : ""}
                      </span>
                      <span className="serif block text-subheading leading-tight text-fg">{m!.book_title ?? "Book to be chosen"}</span>
                      <span className="block text-sm text-fg-muted">{club.name}{(d?.place ?? c?.place) ? ` · ${d?.place ?? c?.place}` : ""}</span>
                      <span className={`mt-1 block text-sm ${a ? "text-fg" : "font-semibold text-fg"}`}>{a ? ANSWER[a] : "RSVP now"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {clubs.length > 0 && <h2 className="mt-8 text-heading">Clubs</h2>}
      {clubs.length === 0 ? (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
          <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
        </div>
      ) : (
        <ul className="mt-3 space-y-3">
          {clubs.map((c) => (
            <li key={c.slug}>
              <Link href={`/c/${c.slug}`} className="card flex items-center gap-4 p-4 no-underline hover:border-fg">
                <AudienceIcon audience={c.audience as Audience} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="serif block text-subheading leading-tight text-fg">{c.name}</span>
                  <span className="text-sm text-fg-muted">
                    {AUDIENCE_LABEL[c.audience as Audience] ?? "Book club"} · {c.role === "organizer" ? "Organizer" : "Member"}
                  </span>
                </span>
                <span aria-hidden="true" className="text-heading text-fg">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href="/start" className="btn-secondary mt-6">Start a book club with your community</Link>

      <div className="mt-10">
        <HomeScreenSteps />
      </div>

      <div className="mt-10 border-t border-line pt-6">
        <SignOutButton />
      </div>
    </div>
  );
}
