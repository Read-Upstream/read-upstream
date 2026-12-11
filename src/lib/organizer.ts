import "server-only";
import { authorizeOrganizer, organizerViewFor, rawChapter, type OrganizerView } from "./db";
import { detailsFor, headCount, rsvpsFor } from "./meetings";
import { todayISO } from "./dates";
import { switchUpPicks, mixReport, type Pick, type MixReport } from "./switchups";
import { signupsFor, type Signup } from "./signups";
import { currentPerson, membersOf, openProposals, roleIn, type Member, type Proposal } from "./members";

export type OrganizerData = OrganizerView & {
  members: Member[];
  proposals: Proposal[];
  /** The signed-in person, if any. */
  me: { id: string; name: string } | null;
  /** The next meeting at a glance: head count and what's still missing. */
  /** Switch-up picks, new after each meeting (listed clubs with a mix set). */
  picks: Pick[];
  report: MixReport;
  /** Emails left on the club page (open sign-up). */
  signups: Signup[];
  next: { number: number; yes: number; people: number; maybe: number; host: string | null; missing: string[] } | null;
};

/** Organizer access: the private organizer link, or being signed in as one of the club's organizers. */
export async function organizerAccess(slug: string, key: string): Promise<OrganizerView | null> {
  const byKey = key ? await authorizeOrganizer(slug, key) : null;
  if (byKey) return byKey;
  const me = await currentPerson();
  if (!me) return null;
  const c = await rawChapter(slug);
  if (!c) return null;
  return (await roleIn(c.id, me.id)) === "organizer" ? organizerViewFor(slug) : null;
}

export async function withExtras(v: OrganizerView): Promise<OrganizerData> {
  const me = await currentPerson();
  const [members, proposals, signups] = await Promise.all([membersOf(v.chapter.id), openProposals(v.chapter.id), signupsFor(v.chapter.id)]);
  const m = v.chapter.meetings.find((x) => x.date >= todayISO());
  let next: OrganizerData["next"] = null;
  if (m) {
    const [details, rsvps] = await Promise.all([detailsFor([m.id]).then((d) => d[m.id]), rsvpsFor(m.id)]);
    const count = headCount(rsvps);
    const host = members.find((x) => x.id === details.host_id)?.name ?? null;
    const missing = [
      !m.book_title && "a book",
      v.chapter.virtual
        ? !(details.video_url ?? v.videoUrl) && "a video call link"
        : !(details.place ?? v.chapter.place) && "a place",
      !(details.start_time ?? v.chapter.meeting_time) && "a start time",
    ].filter(Boolean) as string[];
    next = { number: m.number, yes: count.yes, people: count.people, maybe: count.maybe, host, missing };
  }
  const picks = v.mix && v.listed ? switchUpPicks(v.chapter, v.mix) : [];
  const { window, counts, unknown } = mixReport(v.chapter);
  return { ...v, members, proposals, me: me ? { id: me.id, name: me.name } : null, next, picks, report: { window, counts, unknown }, signups };
}
