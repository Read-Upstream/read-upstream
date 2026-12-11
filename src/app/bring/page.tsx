import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { CalendarIcon, KeyIcon, ListIcon, RecordIcon, ShareIcon, ShelfIcon } from "@/components/ClubIcons";
import { CLUBS } from "@/data/club-reads";

export const metadata: Metadata = shareMeta({
  path: "/bring",
  title: "Bring your book club",
  description:
    "Your club isn't the only one reading upstream. Join a network of book clubs led by parents, with free tools to run your club and read-a-thons. Free forever, no ads.",
});

const REASONS = [
  {
    title: "Allies, not an audience",
    body: "Your club joins other parents who want their families on the other side of the feed. No feed, no likes, no social scene. Just clubs doing the same hard thing.",
  },
  {
    title: "Your next book, from clubs like yours",
    body: "Every club’s shelf, ratings and questions are open to the others, so picking a book is never a guess.",
  },
  {
    title: "Everything your club needs, free forever",
    body: "Run your meetings, your members and your read-a-thons in one place. No ads, no affiliate links, open source. Nothing to sell you.",
  },
];

const CLUB_TOOLS = [
  { icon: ShareIcon, title: "A page for your club", body: "One link with where and when you meet, the next book, and every book you’ve read together." },
  { icon: ShelfIcon, title: "Your history, on day one", body: "Paste your old list from a spreadsheet or notes. We number your meetings from your real count and find the covers." },
  { icon: CalendarIcon, title: "Dates that stick", body: "Members add each meeting to their calendar in one tap, whatever day and time you meet." },
  { icon: KeyIcon, title: "Members and invites", body: "Invite by link or QR code. Decide whether only organizers or any member can invite. Share the running of it with co-organizers." },
  { icon: ListIcon, title: "Book proposals and lists", body: "Members propose books; you make one the next book in a tap. Browse books that many trusted best-book lists agree on." },
  { icon: RecordIcon, title: "A record of every meeting", body: "Two minutes on your phones: stars, the questions it raised, who should read it. Download your whole record any time." },
];

const MARATHON_TOOLS = [
  { title: "Plans with done-by times", body: "Read a whole book aloud in a day or a weekend, split into chunks with a time each one should be done by." },
  { title: "Pacing calculator", body: "Time your own group’s reading speed and see when you’ll finish." },
  { title: "Wall chart", body: "Print every chunk and its done-by time for the wall." },
  { title: "Invites with date voting", body: "Offer a few dates. Families say which work and who’s coming; you pick the winner." },
];

const STEPS = [
  ["Your club as it is", "Its own name, town, who it’s for, and the month you started."],
  ["When and where you meet", "Any day, any time, how often, and the place."],
  ["What you’ve read", "Paste your list. Dates, authors and ratings are optional. Check the preview, then save."],
  ["Your next meeting", "The date, and the book if you’ve chosen it."],
  ["Bring your members", "A ready-to-paste message for your group text, an invite link and a QR code."],
];

const FAQ = [
  ["Does it cost anything?", "No. Read Upstream is a program of the 21st Century Parenting Foundation. It’s free forever, with no ads and no affiliate links, and the code is open source."],
  ["Do we have to stop using our group text?", "No. Keep talking wherever you talk. Your club page is the one link for the facts: the next book, the date, and everything you’ve read."],
  ["Do members need an account?", "Anyone can see your page and fill in a meeting’s record on their phone. Members create a free account to join, propose books and see member-only tools. Kids join through a parent."],
  ["Can we leave?", "Any time. Download your club’s record as a spreadsheet file, and it’s yours."],
  ["When does our club show up on What clubs are reading?", "After your first meeting on Read Upstream that 3 or more people finish and rate. Until then your page, with your whole history, is yours to share. It keeps the list to real clubs."],
  ["Can we keep our club private?", "Your page is public, like a sign on the door. You can keep your club off What clubs are reading, and if you meet at home, the street address never goes on the page."],
];

export default function BringPage() {
  const flagship = CLUBS.find((c) => c.key === "bentonville");
  return (
    <div className="page py-10 sm:py-14">
      <p className="eyebrow">For book clubs that already meet</p>
      <h1 className="mt-2 max-w-reading text-title leading-tight sm:text-display">Your club isn&rsquo;t the only one reading upstream.</h1>
      <p className="serif mt-4 max-w-2xl text-subheading leading-snug sm:text-heading">
        Join a network of book clubs, led by parents, keeping their families reading in a post-literate age. See what other clubs
        read, how they rated it, and the questions it raised. Bring your club&rsquo;s history with you. Free forever, no ads.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Link href="/start?existing=1" className="btn-primary">Bring your club</Link>
        <Link href="/clubs" className="btn-secondary">See what clubs are reading</Link>
      </div>
      {flagship && (
        <p className="mt-4 text-fg-muted">
          {flagship.name} has met in {flagship.place.split(",")[0]} since {flagship.founded}. About five minutes to set up.
        </p>
      )}

      <section className="mt-14 grid gap-6 md:grid-cols-3" aria-label="Why clubs join">
        {REASONS.map((r, i) => (
          <div key={r.title} className="border-t-4 border-accent pt-4">
            <p className="eyebrow">{i + 1}</p>
            <h2 className="mt-1 text-heading leading-tight">{r.title}</h2>
            <p className="mt-2">{r.body}</p>
          </div>
        ))}
      </section>

      <section className="mt-16" aria-labelledby="tools">
        <h2 id="tools" className="text-headline">Tools to run your club</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">Everything an organizer does, on a phone, in a few minutes a month.</p>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {CLUB_TOOLS.map(({ icon: Icon, title, body }) => (
            <li key={title} className="card p-5">
              <Icon size={36} />
              <p className="mt-3 text-lg font-semibold">{title}</p>
              <p className="mt-1 text-fg-muted">{body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 band rounded-lg p-6 sm:p-10" aria-labelledby="marathons">
        <p className="eyebrow text-on-band/80">Read-a-thons</p>
        <h2 id="marathons" className="mt-1 max-w-2xl text-headline text-on-band sm:text-headline">Read a whole book aloud, together, in one go</h2>
        <p className="mt-3 max-w-2xl">
          Once a year, try something your club will talk about for years: a whole book, cover to cover, one voice at a time. We give
          you the plan and the paperwork.
        </p>
        <ul className="mt-6 grid gap-5 sm:grid-cols-2">
          {MARATHON_TOOLS.map((t) => (
            <li key={t.title} className="border-l-2 border-accent pl-4">
              <p className="font-semibold text-on-band">{t.title}</p>
              <p className="mt-1 text-on-band/85">{t.body}</p>
            </li>
          ))}
        </ul>
        <Link href="/read-a-thons" className="btn-primary mt-8">See the read-a-thons</Link>
      </section>

      <section className="mt-16" aria-labelledby="how">
        <h2 id="how" className="text-headline">How bringing your club works</h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-5">
          {STEPS.map(([title, body], i) => (
            <li key={title} className="card p-4">
              <p className="serif text-headline text-accent">{i + 1}</p>
              <p className="mt-1 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-fg-muted">{body}</p>
            </li>
          ))}
        </ol>
        <Link href="/start?existing=1" className="btn-primary mt-8">Bring your club</Link>
      </section>

      <section className="mt-16 max-w-reading" aria-labelledby="faq">
        <h2 id="faq" className="text-headline">Questions organizers ask</h2>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          {FAQ.map(([q, a]) => (
            <div key={q} className="py-4">
              <dt className="font-semibold">{q}</dt>
              <dd className="mt-1 text-fg-muted">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
