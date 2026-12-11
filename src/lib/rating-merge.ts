/**
 * One rating per person per meeting.
 *
 * A book's results come from two places: anonymous ratings from the shared record page (one per phone,
 * never a name) and signed-in members' own reviews. The same person can do both: rate on the record page
 * at the meeting, then mark the book finished from their account. Added together, that counted them twice
 * (Jordan, 10 Dec: the Dad Book Club's first meeting showed "Finished 2 of 2" with 1 person there).
 *
 * Anonymous ratings can't be matched to a person, so once attendance is marked they stand in only for
 * people who came and haven't left their own review: at most (came − those who came and reviewed) of
 * them count, the newest first. Reviews always count, once per person. With no attendance marked, every
 * anonymous rating counts, as before.
 *
 * Since 11 Dec 2026 there is no record page or record code, so no new anonymous ratings arrive: members
 * rate signed in on the meeting page. The older anonymous ones still count, merged as above.
 */

export type AnonRating = { meeting_id: string; finished: boolean; stars: number | null; updated_at?: string };
export type PersonRating = { meeting_id: string; person_id: string; finished: boolean; stars: number | null };
export type Attendee = { meeting_id: string; person_id: string };
export type MergedRating = { meeting_id: string; finished: boolean; stars: number | null };

export function mergeRatings(anon: AnonRating[], reviews: PersonRating[], attendance: Attendee[] = []): MergedRating[] {
  const out: MergedRating[] = [];
  const ids = new Set([...anon, ...reviews].map((r) => r.meeting_id));
  for (const id of ids) {
    const mine = new Map<string, PersonRating>();
    for (const r of reviews) if (r.meeting_id === id) mine.set(r.person_id, r);
    out.push(...[...mine.values()].map(({ meeting_id, finished, stars }) => ({ meeting_id, finished, stars })));

    const came = new Set(attendance.filter((a) => a.meeting_id === id).map((a) => a.person_id));
    const phones = anon
      .filter((r) => r.meeting_id === id)
      .sort((a, b) => (b.updated_at ?? "").localeCompare(a.updated_at ?? ""));
    const room = came.size ? Math.max(0, [...came].filter((p) => !mine.has(p)).length) : phones.length;
    out.push(...phones.slice(0, room).map(({ meeting_id, finished, stars }) => ({ meeting_id, finished, stars })));
  }
  return out;
}
