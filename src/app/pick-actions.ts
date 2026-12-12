"use server";

import { getChapter, pickRulesOf, rawChapter } from "@/lib/db";
import { currentPerson, getProposal, membersOf, roleIn } from "@/lib/members";
import { lookupBook } from "@/lib/covers";
import { bookByTitle } from "@/lib/books";
import { bookPages } from "@/lib/book-search-remote";
import { MIN_WEIGHT, lengthCheck, tally, type Measure } from "@/lib/pick-math";
import { attendanceOf, cancelRound, castVote, finish, openVoting, pickState, roundsOf, startRound, votingCloses, type NewOption } from "@/lib/picks";
import { detailsFor } from "@/lib/meetings";
import { todayISO } from "@/lib/dates";

/**
 * Book picks by turns (see src/lib/picks.ts): start a pick, propose three books, vote, break a tie.
 * Members act signed in; the organizer steps are for the club's organizers.
 */

type Res = { ok: true } | { ok: false; error: string };
const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, len);

async function load(slug: string) {
  const me = await currentPerson();
  if (!me) return { error: "Please sign in first." } as const;
  const [c, raw] = await Promise.all([getChapter(slug), rawChapter(slug)]);
  if (!c || !raw) return { error: "That club isn't here anymore." } as const;
  const [role, members, rounds, attendance] = await Promise.all([
    roleIn(c.id, me.id),
    membersOf(c.id),
    roundsOf(c.id),
    attendanceOf(c.meetings.map((m) => m.id)),
  ]);
  if (!role) return { error: "Only members of this club can take part." } as const;
  const state = await pickState(c, members, rounds, attendance);
  return { me, c, raw, role, members, state, rules: pickRulesOf(raw) } as const;
}

export async function startPick(slug: string): Promise<Res> {
  const L = await load(slug);
  if ("error" in L) return { ok: false, error: L.error! };
  if (L.role !== "organizer") return { ok: false, error: "Only an organizer can start a pick." };
  if (L.raw.book_picking !== "turns") return { ok: false, error: "Switch the club to taking turns first, in Edit club." };
  if (L.state.current) return { ok: false, error: "A pick is already under way." };
  if (L.state.markFirst != null)
    return { ok: false, error: `Mark who came to No. ${L.state.markFirst} first. The proposer is drawn from who was there.` };
  if (!L.state.up) return { ok: false, error: "Nobody who came has earned a turn yet. Mark who came and who finished the book." };
  const r = await startRound(L.c.id, L.state.order, L.state.up.person_id);
  return r === "open" ? { ok: false, error: "A pick is already under way." } : { ok: true };
}

/** An organizer calls off a pick (say the proposer has left the club). The next draw starts fresh. */
export async function cancelPick(slug: string, roundId: string): Promise<Res> {
  const L = await load(slug);
  if ("error" in L) return { ok: false, error: L.error! };
  if (L.role !== "organizer") return { ok: false, error: "Only an organizer can cancel a pick." };
  if (L.state.current?.id !== roundId) return { ok: false, error: "That pick has already finished." };
  await cancelRound(roundId);
  return { ok: true };
}

export type ProposedBook = { title: string; author?: string; note?: string; pages?: number | null; hours?: number | null; proposalId?: string | null };

/** The proposer (or an organizer for them) puts forward three books, which opens voting. */
export async function proposeThree(slug: string, roundId: string, books: ProposedBook[]): Promise<Res> {
  const L = await load(slug);
  if ("error" in L) return { ok: false, error: L.error! };
  const r = L.state.current;
  if (!r || r.id !== roundId || r.status !== "proposing") return { ok: false, error: "Voting has already started." };
  if (r.proposer_id !== L.me.id) return { ok: false, error: "It's someone else's turn to propose." };
  if (!Array.isArray(books) || books.length !== 3) return { ok: false, error: "Propose three books." };
  const picked: NewOption[] = [];
  for (const [i, b] of books.entries()) {
    let title = clean(b.title, 200);
    let author = clean(b.author, 120) || null;
    let cover_url: string | null = null;
    let proposal_id: string | null = null;
    if (b.proposalId) {
      const p = await getProposal(String(b.proposalId));
      if (p && p.chapter_id === L.c.id && p.status === "open") {
        title = p.title;
        author = p.author;
        cover_url = p.cover_url;
        proposal_id = p.id;
      }
    }
    if (!title) return { ok: false, error: `Choose book ${i + 1}.` };
    if (!cover_url) {
      const known = bookByTitle(title);
      if (known) {
        author = known.a || author;
        cover_url = known.c ? `https://covers.openlibrary.org/b/id/${known.c}-M.jpg` : null;
      } else {
        const found = await lookupBook(author ? `${title} ${author}` : title);
        author = author ?? found.author;
        cover_url = found.cover_url;
      }
    }
    const pages = b.pages != null && Number(b.pages) > 0 ? Math.min(10000, Math.round(Number(b.pages))) : null;
    const hours = b.hours != null && Number(b.hours) > 0 ? Math.min(500, Math.round(Number(b.hours) * 10) / 10) : null;
    picked.push({ position: i + 1, title, author, cover_url, note: clean(b.note, 280) || null, pages, hours, proposal_id });
  }
  const keys = new Set(picked.map((p) => p.title.toLowerCase()));
  if (keys.size < 3) return { ok: false, error: "Choose three different books." };
  const check = lengthCheck(picked, L.rules.measure, L.rules.limit, L.rules.rule);
  if (!check.ok) return { ok: false, error: check.message };
  const upcoming = L.c.meetings.filter((m) => m.date >= todayISO()).map((m) => m.id);
  const details = await detailsFor(upcoming);
  const { ends, meeting } = votingCloses(L.c, Object.fromEntries(upcoming.map((id) => [id, details[id]?.start_time ?? null])), L.rules.days, r.created_at.slice(0, 10));
  await openVoting(roundId, picked, ends, meeting);
  return { ok: true };
}

/** A member's first and last choice. Counts by their attendance now; they can change it until voting closes. */
export async function votePick(slug: string, roundId: string, firstId: string, lastId: string): Promise<Res> {
  const L = await load(slug);
  if ("error" in L) return { ok: false, error: L.error! };
  const r = L.state.current;
  if (!r || r.id !== roundId || r.status !== "voting") return { ok: false, error: "Voting has closed." };
  const ids = new Set(r.options.map((o) => o.id));
  if (!ids.has(firstId) || !ids.has(lastId)) return { ok: false, error: "Choose a first and a last choice." };
  if (firstId === lastId) return { ok: false, error: "Your first and last choice need to be different books." };
  const weight = L.state.weights.find((w) => w.person_id === L.me.id)?.weight ?? MIN_WEIGHT;
  await castVote({ round_id: roundId, person_id: L.me.id, first_id: firstId, last_id: lastId, weight });
  return { ok: true };
}

/** On a tie, the proposer decides (or an organizer, if the proposer has left the club). */
export async function breakTie(slug: string, roundId: string, optionId: string): Promise<Res> {
  const L = await load(slug);
  if ("error" in L) return { ok: false, error: L.error! };
  const r = L.state.current;
  if (!r || r.id !== roundId || r.status !== "tied") return { ok: false, error: "This pick isn't waiting on a tie." };
  const proposerHere = r.proposer_id != null && L.members.some((m) => m.id === r.proposer_id);
  if (r.proposer_id !== L.me.id && !(L.role === "organizer" && !proposerHere))
    return { ok: false, error: "The member who proposed these books breaks the tie." };
  const { top } = tally(
    r.options.map((o) => o.id),
    r.votes,
  );
  if (!top.includes(optionId)) return { ok: false, error: "Choose one of the tied books." };
  await finish(L.c, r, optionId);
  return { ok: true };
}

/** Pages and Audible listening hours for a book, when we know them (the proposer can change both). */
export async function bookLength(title: string, author: string): Promise<{ pages: number | null; hours: number | null }> {
  const t = clean(title, 200);
  if (!t) return { pages: null, hours: null };
  const known = bookByTitle(t);
  const pages = await bookPages(t, clean(author, 100)).catch(() => null);
  return { pages: pages ?? null, hours: known?.hrs ?? null };
}

export type { Measure };
