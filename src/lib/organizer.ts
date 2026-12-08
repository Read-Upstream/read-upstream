import "server-only";
import { authorizeOrganizer, organizerViewFor, rawChapter, type OrganizerView } from "./db";
import { currentPerson, membersOf, openProposals, roleIn, type Member, type Proposal } from "./members";

export type OrganizerData = OrganizerView & {
  members: Member[];
  proposals: Proposal[];
  /** The signed-in person, if any. */
  me: { id: string; name: string } | null;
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
  const [members, proposals] = await Promise.all([membersOf(v.chapter.id), openProposals(v.chapter.id)]);
  return { ...v, members, proposals, me: me ? { id: me.id, name: me.name } : null };
}
