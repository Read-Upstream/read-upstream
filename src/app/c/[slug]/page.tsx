import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { chapterPrivate, chapterForPage } from "@/lib/db";
import { currentPerson, memberCount, membersOf, openProposals, pastProposals, roleIn } from "@/lib/members";
import { attendanceOf, lineup, roundsOf, isOpen, isWheel, wheelOf } from "@/lib/picks";
import { isKidsClub, publicWhere, AUDIENCE_LABEL } from "@/lib/clubs";
import { MemberArea } from "./MemberArea";
import { ClubPageView } from "./ClubPageView";
import { todayISO } from "@/lib/dates";
import { switchUpPicks } from "@/lib/switchups";
import { detailsFor, headCount, meetingAddress, myRsvps, rsvpsFor, takesFor } from "@/lib/meetings";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/c/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await chapterForPage(slug).catch(() => null);
  return c
    ? shareMeta({
        path: `/c/${c.slug}`,
        title: c.name,
        description: `${c.name}: a book club for ${AUDIENCE_LABEL[c.audience].toLowerCase()}${publicWhere(c) ? `. ${publicWhere(c)}` : ""}. ${c.about ? c.about.slice(0, 140) : "Free on Read Upstream."}`,
        // The club's own "about" stays out of the preview: a shared club link showed it as a paragraph over the link (Jordan, 12 Dec).
        preview: `A book club for ${AUDIENCE_LABEL[c.audience].toLowerCase()}${publicWhere(c) ? `. ${publicWhere(c)}` : ""}. Free on Read Upstream.`,
      })
    : {};
}

export default async function ChapterPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const { joined } = await searchParams;
  const [c, me] = await Promise.all([chapterForPage(slug), currentPerson()]);
  if (!c) notFound();
  // Everything below is asked of the database in two rounds, not one query after another (Jordan, 12 Dec: clicks were
  // slow). Round one: the visitor's role, the next meeting's details, and, for visitors, the past meetings' takes.
  const today = todayISO();
  const next = c.meetings.find((m) => m.date >= today);
  const pastIds = c.meetings.filter((m) => m.date < today).map((m) => m.id);
  // The member count shows to everyone, above the fold (Jordan, 12 Dec); the names only to members, in round two.
  const [role, nextDetails, visitorTakes, count] = await Promise.all([
    me ? roleIn(c.id, me.id) : null,
    next ? detailsFor([next.id]).then((d) => d[next.id]) : null,
    me ? null : takesFor(pastIds, false),
    memberCount(c.id),
  ]);
  // Round two, for members: what only members see.
  const isMember = Boolean(me && role);
  const [member, nextAddress, nextRsvp, takes] = await Promise.all([
    me && role
      ? Promise.all([chapterPrivate(slug), openProposals(c.id), membersOf(c.id), roundsOf(c.id), attendanceOf(c.meetings.map((m) => m.id)), pastProposals(c.id)]).then(([priv, proposals, members, rounds, participation, past]) => {
          const round = rounds[0];
          // Book picks by turns: a line about the pick under way, linking to /c/[slug]/pick.
          const turns = priv?.bookPicking === "turns";
          const open = turns && round && isOpen(round) ? round : null;
          const wheelOpen = priv?.bookPicking === "wheel" && round && isOpen(round) && isWheel(round) ? round : null;
          const pick = priv?.bookPicking === "wheel"
            ? {
                state: "wheel" as const,
                picker: wheelOpen ? members.find((m) => m.id === wheelOpen.proposer_id)?.name ?? "A member" : null,
                mine: wheelOpen?.proposer_id === me.id,
                left: wheelOf(members, rounds, new Set(), null).waiting.length,
              }
            : !turns
            ? null
            : !open
              ? (() => {
                  const l = lineup(c, members, rounds, participation);
                  return { state: "none" as const, up: l?.up.name ?? null, runnerUp: l?.runnerUp?.name ?? null };
                })()
              : open.status === "proposing"
                ? { state: "proposing" as const, proposer: members.find((m) => m.id === open.proposer_id)?.name ?? null, mine: open.proposer_id === me.id }
                : open.status === "tied" || (open.voting_ends != null && open.voting_ends <= new Date().toISOString())
                  ? { state: "closing" as const }
                  : { state: "voting" as const, voted: open.votes.some((v) => v.person_id === me.id), count: open.votes.length, meeting: open.closes_at_meeting };
          const canInvite = role === "organizer" || priv?.whoCanInvite === "members";
          // Switch-up picks: members' past proposals that fit first, then the site's book lists. Books already on the
          // open list above are left out, so the two rows don't repeat each other.
          const picks = priv?.mix && priv.listed ? switchUpPicks(c, priv.mix, proposals.map((p) => p.title), undefined, 20, past) : [];
          return {
            proposals,
            count: members.length,
            // Who's in, for the member list. Names as each member chose to show them (lib/names); never emails.
            members,
            // The Copy invite link button at the top, unless the organizer switched off encouraging invites.
            inviteCode: canInvite && priv?.invitePrompt !== false ? priv?.inviteCode ?? null : null,
            voting: priv?.bookPicking === "vote",
            pick,
            together: priv?.bookPicking === "group",
            picks,
            cap: priv?.proposalCap ?? null,
            videoUrl: priv?.videoUrl ?? null,
            address: priv?.address ?? null,
          };
        })
      : null,
    // Members only: where exactly the next meeting is (the club's own address when the meeting has none, below).
    next && isMember && !c.virtual ? meetingAddress(next.id).then((a) => a?.address ?? null) : null,
    next && me && isMember
      ? Promise.all([myRsvps(me.id, [next.id]), rsvpsFor(next.id)]).then(([mine, all]) => ({ mine: mine[next.id] ?? null, count: headCount(all) }))
      : null,
    visitorTakes ?? takesFor(pastIds, isMember),
  ]);
  const nextAddressOrClub = next && member && !c.virtual ? nextAddress ?? member.address : null;

  return (
    <ClubPageView
      takes={takes}
      c={c}
      signedIn={Boolean(me)}
      role={role}
      member={member}
      memberCount={member?.count ?? count}
      myId={me?.id ?? null}
      nextDetails={nextDetails}
      nextAddress={nextAddressOrClub}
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
            pick={member.pick}
          />
        )
      }
    />
  );
}
