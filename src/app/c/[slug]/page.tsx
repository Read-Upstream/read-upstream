import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { chapterPrivate, getChapter } from "@/lib/db";
import { currentPerson, membersOf, openProposals, roleIn } from "@/lib/members";
import { isKidsClub, publicWhere, AUDIENCE_LABEL } from "@/lib/clubs";
import { MemberArea } from "./MemberArea";
import { ClubPageView } from "./ClubPageView";
import { todayISO } from "@/lib/dates";
import { switchUpPicks } from "@/lib/switchups";
import { detailsFor, headCount, meetingAddress, myRsvps, rsvpsFor, takesFor } from "@/lib/meetings";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getChapter(slug).catch(() => null);
  return c
    ? shareMeta({
        path: `/c/${c.slug}`,
        title: c.name,
        description: `${c.name}: a book club for ${AUDIENCE_LABEL[c.audience].toLowerCase()}${publicWhere(c) ? `. ${publicWhere(c)}` : ""}. ${c.about ? c.about.slice(0, 140) : "Free on Read Upstream."}`,
      })
    : {};
}

export default async function ChapterPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const { joined } = await searchParams;
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();
  const role = me ? await roleIn(c.id, me.id) : null;
  const member =
    me && role
      ? await (async () => {
          const [priv, proposals, members] = await Promise.all([chapterPrivate(slug), openProposals(c.id), membersOf(c.id)]);
          const canInvite = role === "organizer" || priv?.whoCanInvite === "members";
          const picks = priv?.mix && priv.listed ? switchUpPicks(c, priv.mix, [], undefined, 20) : [];
          return {
            proposals,
            count: members.length,
            // The Copy invite link button at the top, unless the organizer switched off encouraging invites.
            inviteCode: canInvite && priv?.invitePrompt !== false ? priv?.inviteCode ?? null : null,
            voting: priv?.bookPicking === "vote",
            together: priv?.bookPicking === "group",
            picks,
            cap: priv?.proposalCap ?? null,
            videoUrl: priv?.videoUrl ?? null,
            address: priv?.address ?? null,
          };
        })()
      : null;

  const next = c.meetings.find((m) => m.date >= todayISO());
  const nextDetails = next ? (await detailsFor([next.id]))[next.id] : null;
  // Members only: where exactly the next meeting is.
  const nextAddress = next && member && !c.virtual ? (await meetingAddress(next.id))?.address ?? member.address : null;
  const nextRsvp =
    next && me && member
      ? await Promise.all([myRsvps(me.id, [next.id]), rsvpsFor(next.id)]).then(([mine, all]) => ({ mine: mine[next.id] ?? null, count: headCount(all) }))
      : null;

  const pastIds = c.meetings.filter((m) => m.date < todayISO()).map((m) => m.id);
  const takes = await takesFor(pastIds, Boolean(member));

  return (
    <ClubPageView
      takes={takes}
      c={c}
      signedIn={Boolean(me)}
      role={role}
      member={member}
      nextDetails={nextDetails}
      nextAddress={nextAddress}
      nextRsvp={nextRsvp}
      homeScreen={Boolean(member) && joined === "1"}
      memberArea={
        me &&
        member && (
          <MemberArea
            slug={c.slug}
            clubName={c.name}
            proposals={member.proposals}
            myId={me.id}
            isOrganizer={role === "organizer"}
            forKids={isKidsClub(c.audience)}
            memberCount={member.count}
            joined={joined === "1"}
            voting={member.voting}
            together={member.together}
            picks={member.picks}
            cap={member.cap}
          />
        )
      }
    />
  );
}
