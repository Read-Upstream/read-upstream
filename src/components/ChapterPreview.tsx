import Link from "next/link";
import { CalendarIcon, ListIcon, ShareIcon } from "./ClubIcons";
import { FeatureCallouts, type Callout } from "./FeatureCallouts";
import { DemoPhone } from "./DemoPhone";
import { ClubPageView } from "@/app/c/[slug]/ClubPageView";
import { publicClub } from "@/lib/clubs";
import type { ChapterWithMeetings } from "@/lib/types";

/**
 * Homepage section "A page for your book club", shown rather than told:
 * the real club page (ClubPageView, the same component as /c/[slug]) in a DemoPhone, as a member sees it,
 * and what each part does beside it. Pass the Provo club. Because it is the real page
 * with real data, the demo changes whenever the club page or the club does.
 */

const TOP: Callout[] = [
  {
    icon: ListIcon,
    title: "Members propose the next book",
    body: "Anyone in the club can suggest a book and everyone votes. After each meeting, new switch-up picks from your club's reading mix keep good options coming.",
  },
  {
    icon: CalendarIcon,
    title: "Every meeting on one page",
    body: "The next book, date and place, with RSVPs and add to calendar in one tap. Nobody has to dig through a group chat.",
  },
  {
    icon: ShareIcon,
    title: "Invite anyone with one link",
    body: "Members tap Copy invite link and send it. A friend sees everything they need and joins in a minute.",
  },
];

const OTHER = [
  "Club emails and ready-made templates",
  "Reminders two days before each meeting",
  "Your shelf: every book, its stars and questions",
  "Share your review on Amazon or Goodreads",
  "Bring your past books from before",
  "Download your club's record any time",
  "Organizer settings for invites and proposals",
  "Add it to your phone's home screen",
];

/**
 * The demo shows the page as a member sees it, so the RSVP button and Copy invite link are in
 * the phone, but with only what visitors may see: publicClub drops the venue, schedule and exact
 * dates, and the member details are empty. Add to calendar is left out, since with only the month
 * its buttons can't turn on. The invite code is a placeholder (the phone is inert).
 */
const DEMO_MEMBER = { videoUrl: null, address: null, inviteCode: "example" };
const DEMO_RSVP = { mine: null, count: { yes: 0 } };

export function ChapterPreview({ chapter }: { chapter?: ChapterWithMeetings | null }) {
  const c = chapter ? publicClub(chapter) : null;

  return (
    <div className="grid items-start gap-10 md:grid-cols-[320px_1fr] md:gap-14">
      {c && (
        <DemoPhone label={`Example: the ${c.name} page, as a member sees it on a phone`} className="mx-auto">
          <ClubPageView c={c} signedIn role={null} member={DEMO_MEMBER} nextDetails={null} nextAddress={null} nextRsvp={DEMO_RSVP} calendar={false} />
        </DemoPhone>
      )}

      {/* What each part does */}
      <div>
        <FeatureCallouts items={TOP} more={OTHER} />
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/start" className="btn-primary">Start a book club with your community</Link>
          <Link href="/clubs" className="btn-secondary">See real ones</Link>
        </div>
      </div>
    </div>
  );
}
