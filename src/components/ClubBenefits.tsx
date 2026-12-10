import Link from "next/link";
import type { ReactNode } from "react";
import { IconChapter, IconGoRound, IconGrowth, IconLists, IconRecord } from "./Icons";
import { ShelfIcon, FishBullet } from "./ClubIcons";

/**
 * "What your club gets" on /start, in the homepage's book club format (big engraved icon, a headline, one lead line),
 * and different for a new club and a club that already meets (Jordan, 10 Dec).
 */
type Benefit = { icon: ReactNode; title: string; lead: string; href?: string; cta?: string };

const PAGE: Benefit = {
  icon: <IconChapter className="size-14" />,
  title: "A page for your book club",
  lead: "One link for everything your club needs to know, so nobody has to dig through a group chat.",
};
const REFLECT: Benefit = {
  icon: <IconRecord className="size-14" />,
  title: "Reflection and inspiration",
  lead: "A lasting record of everything your club has read, and plenty of ideas for what to read next from other clubs.",
  href: "/clubs",
  cta: "See what clubs are reading",
};

const NEW: Benefit[] = [
  PAGE,
  {
    icon: <IconLists className="size-14" />,
    title: "Book lists you can trust",
    lead: "Books rise by how many trusted best-book lists agree, so your first pick is never a guess.",
    href: "/lists",
    cta: "See the lists",
  },
  {
    icon: <IconGoRound className="size-14" />,
    title: "A format that works",
    lead: "Four steps to get going, and one simple way to run every meeting after that.",
  },
  REFLECT,
];

const EXISTING: Benefit[] = [
  PAGE,
  {
    icon: <ShelfIcon size={56} />,
    title: "Your history, on day one",
    lead: "Paste the books you’ve already read from a spreadsheet or notes. We number your meetings from your real count and find the covers.",
  },
  {
    icon: <IconGrowth className="size-14" />,
    title: "An organizer dashboard",
    lead: "For a club that’s been going a while: who keeps coming back, attendance and ratings over time, the mix of books you’ve read, and what needs doing before the next meeting.",
  },
  REFLECT,
];

const ALSO = {
  new: ["Members add each meeting to their calendar in one tap", "Invite by link or QR code", "A two-minute meeting record on your phones", "Download your club’s record any time"],
  existing: ["Keep your name, day and time", "Invite by link or QR code", "Share the running of it with co-organizers", "Download your club’s record any time"],
};

export function ClubBenefits({ kind }: { kind: "new" | "existing" }) {
  const items = kind === "existing" ? EXISTING : NEW;
  return (
    <section className="mt-16 border-t border-line pt-10" aria-labelledby="get">
      <h2 id="get" className="text-headline">{kind === "existing" ? "What your club gets when you bring it" : "What your club gets"}</h2>
      <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-2">
        {items.map(({ icon, title, lead, href, cta }) => (
          <li key={title} className="flex items-start gap-4">
            <span className="shrink-0">{icon}</span>
            <div>
              <h3 className="text-heading">{title}</h3>
              <p className="mt-1 text-lg">
                {lead}
                {href && (
                  <>
                    {" "}
                    <Link href={href} className="link">{cta}</Link>
                  </>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
      <div className="mt-8 border-t border-line pt-5">
        <p className="label">Also included</p>
        <ul className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
          {ALSO[kind].map((m) => (
            <li key={m} className="flex gap-2 text-sm">
              <FishBullet size={16} className="mt-0.5 shrink-0" />
              <span>{m}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-8 text-fg-muted">
        No ads, no affiliate links. See a club in action: <Link href="/c/provo-dads" className="link">Dad Book Club</Link> in Provo.
      </p>
    </section>
  );
}
