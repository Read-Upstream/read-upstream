import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { clubRoot } from "@/components/Breadcrumbs";
import { PageTitle } from "@/components/PageTitle";
import { getChapter, pickRulesOf, rawChapter } from "@/lib/db";
import { currentPerson, membersOf, openProposals, roleIn } from "@/lib/members";
import { isKidsClub } from "@/lib/clubs";
import { attendanceOf, isWheel, pickState, roundsOf, type Round } from "@/lib/picks";
import { todayISO } from "@/lib/dates";
import { tally } from "@/lib/pick-math";
import { WEIGHTED_VOTING, WeightedVotingTip } from "@/components/WeightedVoting";
import { PickClient, type Ballot, type PickView, type ResultView } from "./PickClient";
import { WheelClient, type WheelView } from "./WheelClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Weighted representation voting", robots: { index: false } };

/** Every member's vote, with what it counted. Votes are open to members (Jordan, 12 Dec). */
function ballotsOf(r: Round, names: Map<string, string>): Ballot[] {
  const title = (id: string) => r.options.find((o) => o.id === id)?.title ?? "";
  return r.votes
    .map((v) => ({ name: names.get(v.person_id) ?? "A former member", id: v.person_id, weight: v.weight, first: title(v.first_id), last: title(v.last_id) }))
    .sort((a, b) => b.weight - a.weight || a.name.localeCompare(b.name));
}

/** Totals, the winner and every vote of a finished pick. */
function resultOf(r: Round, names: Map<string, string>): ResultView {
  const { totals } = tally(
    r.options.map((o) => o.id),
    r.votes,
  );
  return {
    id: r.id,
    date: (r.closed_at ?? r.created_at).slice(0, 10),
    proposer: r.proposer_id ? names.get(r.proposer_id) ?? "A former member" : "A former member",
    winnerId: r.winner_id,
    meetingNumber: r.meeting_number,
    voters: r.votes.length,
    ballots: ballotsOf(r, names),
    books: totals.map((t) => {
      const o = r.options.find((x) => x.id === t.id)!;
      return {
        id: o.id,
        title: o.title,
        author: o.author,
        cover: o.cover_url,
        score: t.score,
        firsts: t.firsts,
        lasts: t.lasts,
      };
    }),
  };
}

export default async function PickPage({ params }: PageProps<"/c/[slug]/pick">) {
  const { slug } = await params;
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();
  const crumbs = [clubRoot(Boolean(me), c.slug), { label: c.name, href: `/c/${c.slug}` }, { label: "Book voting" }];
  // One round to the database for everything below (a round whose time is up is settled on the way).
  const [role, raw, members, rounds, attendance, proposals] = me
    ? await Promise.all([roleIn(c.id, me.id), rawChapter(slug), membersOf(c.id), roundsOf(c.id), attendanceOf(c.meetings.map((m) => m.id)), openProposals(c.id)])
    : [null, null, [], [], [], []];
  if (!me || !role) {
    return (
      <div className="page py-10">
        <PageTitle crumbs={crumbs} title={<span className="inline-flex items-center gap-2">{WEIGHTED_VOTING}<WeightedVotingTip /></span>}>
          <p className="mt-3">
            The club&rsquo;s book picks are for members.{" "}
            {me ? (
              "Ask the organizer for an invite link."
            ) : (
              <Link href={`/signin?next=/c/${c.slug}/pick`} className="link">Sign in</Link>
            )}
          </p>
        </PageTitle>
      </div>
    );
  }

  const rules = pickRulesOf(raw ?? {});
  const state = await pickState(c, members, rounds, attendance);
  const names = new Map(members.map((m) => [m.id, m.name]));
  const proposalsView = proposals.map((p) => ({ id: p.id, title: p.title, author: p.author, cover: p.cover_url, by: p.by }));

  if (raw?.book_picking === "wheel") {
    const cur = state.current && isWheel(state.current) ? state.current : null;
    const w = state.wheel;
    const onNow = new Set(w.on.map((p) => p.id));
    // With no attendance marked on the latest meeting held, the organizer marks it before spinning.
    const held = c.meetings.filter((m) => m.date <= todayISO());
    const latest = held[held.length - 1];
    const wheel: WheelView = {
      slug: c.slug,
      forKids: isKidsClub(c.audience),
      meId: me.id,
      isOrganizer: role === "organizer",
      on: cur ? (cur.odds ?? []).map((o) => ({ id: o.person_id, name: names.get(o.person_id) ?? o.name })) : w.on,
      fresh: w.fresh,
      had: w.had,
      away: w.waiting.filter((p) => !onNow.has(p.id)),
      from: w.from,
      markFirst: state.markFirst ?? (!w.from && latest ? latest.number : null),
      current: cur ? { id: cur.id, picker: cur.proposer_id ? { id: cur.proposer_id, name: names.get(cur.proposer_id) ?? "A former member" } : null, started: cur.created_at.slice(0, 10) } : null,
      proposals: proposalsView,
      history: state.rounds
        .filter((r) => isWheel(r) && r.status === "closed" && r.options.length > 0)
        .map((r) => ({
          id: r.id,
          date: (r.closed_at ?? r.created_at).slice(0, 10),
          picker: r.proposer_id ? names.get(r.proposer_id) ?? "A former member" : "A former member",
          title: r.options[0].title,
          author: r.options[0].author,
          cover: r.options[0].cover_url,
          meetingNumber: r.meeting_number,
          on: r.odds?.length ?? 0,
        })),
    };
    return (
      <div className="page py-10">
        <PageTitle
          crumbs={[...crumbs.slice(0, -1), { label: "Book pick" }]}
          title="Spin the wheel"
          lead="Everyone at the meeting who hasn’t picked yet goes on the wheel, and whoever it lands on chooses the next book. Once every member has had a turn, everyone goes back on."
          action={
            role === "organizer" ? (
              <Link href={`/c/${c.slug}/organize#picking`} className="btn-secondary">Pick settings</Link>
            ) : undefined
          }
        />
        {/* A fresh wheel once a spin starts or ends, so the last spin's turn and name don't carry over. */}
        <WheelClient key={cur?.id ?? `idle-${wheel.history.length}`} v={wheel} />
      </div>
    );
  }
  const cur = state.current;
  const myVote = cur?.votes.find((v) => v.person_id === me.id) ?? null;
  const proposerEarned = cur?.odds?.find((o) => o.person_id === cur.proposer_id)?.earned ?? null;
  // Who's up if a pick starts now, and the runner-up: the next in line who could come.
  const upIdx = state.up ? state.order.findIndex((o) => o.person_id === state.up!.person_id) : -1;
  const runner = upIdx >= 0 ? state.order.slice(upIdx + 1).find((o) => o.earned > 0) ?? null : null;
  const tied = cur?.status === "tied" ? tally(cur.options.map((o) => o.id), cur.votes).top : [];

  const view: PickView = {
    slug: c.slug,
    forKids: isKidsClub(c.audience),
    on: raw?.book_picking === "turns",
    meId: me.id,
    isOrganizer: role === "organizer",
    rules,
    members: members.map((m) => ({ id: m.id, name: m.name })),
    current: cur
      ? {
          id: cur.id,
          status: cur.status as "proposing" | "voting" | "tied",
          proposerId: cur.proposer_id,
          proposer: cur.proposer_id ? names.get(cur.proposer_id) ?? "A former member" : null,
          earned: proposerEarned,
          started: cur.created_at.slice(0, 10),
          ends: cur.voting_ends,
          closesAt: cur.closes_at_meeting,
          voted: cur.votes.length,
          ballots: ballotsOf(cur, names),
          totals: tally(cur.options.map((o) => o.id), cur.votes).totals,
          options: cur.options.map((o) => ({ id: o.id, title: o.title, author: o.author, cover: o.cover_url, note: o.note, pages: o.pages, hours: o.hours })),
          myVote: myVote ? { first: myVote.first_id, last: myVote.last_id, weight: myVote.weight } : null,
          tied,
        }
      : null,
    // A pick recorded from before the club used the site has a proposer but no books: it counts in the line, not here.
    results: state.rounds.filter((r) => r.status === "closed" && r.options.length > 0 && !isWheel(r)).map((r) => resultOf(r, names)),
    weights: state.weights.map((w) => {
      const i = state.order.findIndex((o) => o.person_id === w.person_id);
      return { ...w, earned: state.order[i]?.earned ?? 0, had: state.order[i]?.had ?? 0, place: i + 1 };
    }),
    up: state.up && !cur ? { id: state.up.person_id, name: state.up.name } : null,
    runnerUp: runner && !cur ? { id: runner.person_id, name: runner.name } : null,
    marked: state.marked,
    drawFrom: state.drawFrom,
    markFirst: state.markFirst,
    proposerHere: Boolean(cur?.proposer_id && names.has(cur.proposer_id)),
    proposals: proposalsView,
  };

  return (
    <div className="page py-10">
      <PageTitle
        crumbs={crumbs}
        title={<span className="inline-flex items-center gap-2">{WEIGHTED_VOTING}<WeightedVotingTip /></span>}
        lead="The member furthest behind their earned share proposes three books. Everyone chooses a first and a last choice, and each vote counts by how often that member comes and finishes the book. Voting closes at the next meeting."
        action={
          role === "organizer" ? (
            <Link href={`/c/${c.slug}/organize#picking`} className="btn-secondary">Pick settings</Link>
          ) : undefined
        }
      />
      <PickClient v={view} />
    </div>
  );
}
