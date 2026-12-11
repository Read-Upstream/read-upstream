import Link from "next/link";
import { CalendarIcon, ListIcon, ShareIcon } from "./ClubIcons";
import { FeatureCallouts, type Callout } from "./FeatureCallouts";
import { DemoPhone } from "./DemoPhone";
import { ClubPageView } from "@/app/c/[slug]/ClubPageView";
import { detailsFor } from "@/lib/meetings";
import { todayISO } from "@/lib/dates";
import type { ChapterWithMeetings } from "@/lib/types";

/**
 * Homepage section "A page for your book club", shown rather than told:
 * the real club page (ClubPageView, the same component as /c/[slug]) in a DemoPhone,
 * and what each part does beside it. Pass the Provo club. Because it is the real page
 * with real data, the demo changes whenever the club page or the club does.
 */

const TOP: Callout[] = [
  {
    icon: ListIcon,
    title: "Members propose the next book",
    body: "Anyone in the club can suggest a book and everyone votes. Switch-up picks after each meeting, from your club's reading mix keep good options coming.",
  },
  {
    icon: CalendarIcon,
    title: "Every meeting on one page",
    body: "The next book, date and place, with RSVPs and add to calendar in one tap. Nobody has to dig through a group chat.",
  },
  {
    icon: ShareIcon,
    title: "Invite anyone with one link",
    body: "A short address and a QR code. A friend sees everything they need and joins in a minute.",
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

export async function ChapterPreview({ chapter }: { chapter?: ChapterWithMeetings | null }) {
  const c = chapter ?? null;
  const next = c?.meetings.find((m) => m.date >= todayISO()) ?? null;
  const nextDetails = next ? (await detailsFor([next.id]))[next.id] : null;

  return (
    <div className="grid items-start gap-10 md:grid-cols-[320px_1fr] md:gap-14">
      {c && (
        <DemoPhone label={`Example: the ${c.name} page, as a visitor sees it on a phone`} className="mx-auto">
          <ClubPageView c={c} signedIn={false} role={null} member={null} nextDetails={nextDetails} nextAddress={null} nextRsvp={null} />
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
