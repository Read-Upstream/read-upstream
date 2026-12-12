import { formatDate } from "./dates";

/**
 * Ready-made club emails, filled in from the club's own details. Organizers can edit
 * them before sending; the automatic ones go out exactly as written here.
 * Anything the club hasn't filled in yet shows as [brackets] for the sender to replace.
 */

export type TemplateKind = "announce" | "details" | "recap" | "welcome" | "vote_open" | "picked";

export type TemplateMeeting = {
  id: string;
  number: number;
  date: string;
  title: string | null;
  author: string | null;
  time: string | null;
  place: string | null;
  host: string | null;
  /** Virtual clubs: the club meets by video call. `video` is the link, if set. */
  online?: boolean;
  video?: string | null;
};

export type TemplateData = {
  club: string;
  clubUrl: string;
  voting: boolean;
  sender: string;
  next: TemplateMeeting | null;
  /** The most recent meeting that has happened. */
  last: TemplateMeeting | null;
  openProposals: number;
  /** For welcome: the new member's name. */
  member?: string;
};

export type Template = { kind: TemplateKind; label: string; subject: string; body: string; meetingId: string | null };

const first = (name: string) => name.trim().split(/\s+/)[0] || name;
const book = (m: TemplateMeeting | null) => (m?.title ? `${m.title}${m.author ? ` by ${m.author}` : ""}` : "[book]");
const when = (m: TemplateMeeting | null) => (m ? `${formatDate(m.date)}${m.time ? `, ${m.time}` : ""}` : "[date]");
const where = (m: TemplateMeeting | null) =>
  m?.online ? ` virtually${m.video ? ` (video call: ${m.video})` : ""}` : m?.place ? ` at ${m.place}` : "";
const meetingUrl = (d: TemplateData, m: TemplateMeeting | null) => (m ? `${d.clubUrl}/m/${m.number}` : d.clubUrl);

export function buildTemplate(kind: TemplateKind, d: TemplateData): Template {
  const sign = first(d.sender);
  const n = d.next;
  switch (kind) {
    case "announce":
      return {
        kind,
        label: "Next book",
        meetingId: n?.id ?? null,
        subject: `Next book: ${n?.title ?? "[book]"}`,
        body: `Hi everyone,\n\nOur next book is ${book(n)}. We'll meet ${when(n)}${where(n)}.\n\nRSVP and add a question you'd like to talk about: ${meetingUrl(d, n)}\n\nHappy reading,\n${sign}`,
      };
    case "picked":
      return {
        kind,
        label: "We picked",
        meetingId: n?.id ?? null,
        subject: `We picked: ${n?.title ?? "[book]"}`,
        body: `Hi everyone,\n\nThe votes are in. We're reading ${book(n)} next, and we'll meet ${when(n)}${where(n)}.\n\nRSVP and add a question you'd like to talk about: ${meetingUrl(d, n)}\n\nThanks for voting,\n${sign}`,
      };
    case "details": {
      const lines = [
        `When: ${when(n)}`,
        n?.online ? `Where: Virtual${n.video ? `, ${n.video}` : ""}` : `Where: ${n?.place ?? "[place]"}`,
        n?.host ? `Host: ${n.host}` : null,
        n?.title ? `Book: ${book(n)}` : null,
      ].filter(Boolean);
      return {
        kind,
        label: "Meeting details",
        meetingId: n?.id ?? null,
        subject: `${d.club} meets ${n ? formatDate(n.date, { year: false }) : "[date]"}`,
        body: `Hi everyone,\n\nA quick note on our next meeting.\n\n${lines.join("\n")}\n\nPlease RSVP so ${n?.host ? first(n.host) : "we"} can plan: ${meetingUrl(d, n)}\n\n${sign}`,
      };
    }
    case "recap": {
      const l = d.last;
      const up = n?.title ? `\n\nNext up is ${book(n)}, ${when(n)}.` : "";
      return {
        kind,
        label: "Recap",
        meetingId: l?.id ?? null,
        subject: `Thanks for coming: ${l?.title ?? "[book]"}`,
        body: `Hi everyone,\n\nThanks to everyone who came to talk about ${l?.title ?? "[book]"}.\n\nIf you haven't yet, add your rating and a line about the book. It takes a minute and goes into the club's record: ${meetingUrl(d, l)}${up}\n\n${sign}`,
      };
    }
    case "vote_open":
      return {
        kind,
        label: "Vote is open",
        meetingId: null,
        subject: "Help pick our next book",
        body: `Hi everyone,\n\nIt's time to choose our next book. ${d.openProposals === 1 ? "One book is" : `${d.openProposals || "No"} books are`} proposed so far. Vote for the ones you'd like to read, or propose one of your own: ${d.clubUrl}\n\n${sign}`,
      };
    case "welcome": {
      const next = n ? ` Next we're reading ${book(n)}, and we meet ${when(n)}${where(n)}.` : "";
      return {
        kind,
        label: "Welcome",
        meetingId: null,
        subject: `Welcome to ${d.club}`,
        body: `Hi ${d.member ? first(d.member) : "[name]"},\n\nWelcome to ${d.club}!${next}\n\nOn the club page you can RSVP, see what we've read, and propose books you'd like to read together: ${d.clubUrl}\n\nGlad you're here,\n${sign}`,
      };
    }
  }
}

/** The templates offered on "Email the club", in order. Welcome goes to one person, so it's automatic only. */
export function pickerTemplates(d: TemplateData): Template[] {
  const kinds: TemplateKind[] = d.voting ? ["vote_open", "picked", "details", "recap"] : ["announce", "details", "recap"];
  return kinds.map((k) => buildTemplate(k, d));
}
