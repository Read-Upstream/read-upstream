import Link from "next/link";
import type { Metadata } from "next";
import { StartForm } from "./StartForm";
import { CalendarIcon, ListIcon, RecordIcon, ShareIcon } from "@/components/ClubIcons";

export const metadata: Metadata = {
  title: "Start a book club",
  description:
    "Start a book club with your community. A page for your club, book lists, a simple format and a record of every meeting. No cost. Completely free.",
};

const GET = [
  { icon: ShareIcon, title: "A page for your club", body: "One link with where and when you meet, the next book and everything you’ve read." },
  { icon: ListIcon, title: "Books worth reading", body: "Pick from books that many trusted best-book lists agree on." },
  { icon: CalendarIcon, title: "Dates that stick", body: "Members add each meeting to their calendar in one tap." },
  { icon: RecordIcon, title: "A record of every meeting", body: "Two minutes on your phones: stars, the questions it raised, the next book." },
];

export default async function Start({ searchParams }: PageProps<"/start">) {
  const { existing } = await searchParams;
  const bring = existing === "1";
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <p className="eyebrow">No cost. Completely free.</p>
      {bring ? (
        <>
          <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">Bring your book club</h1>
          <p className="mt-3 max-w-2xl text-lg">
            Keep your name, your people and your schedule. Answer a few questions, then paste in the books you&rsquo;ve
            already read and invite your members. About five minutes.
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">Start a book club with your community</h1>
          <p className="mt-3 max-w-2xl text-lg">
            Three people and a book is enough. Answer two questions and your club&rsquo;s page is ready. Then take two minutes
            to set the place, the time and the first book. Already meeting? Choose &ldquo;A club that already meets&rdquo;.
          </p>
        </>
      )}

      <div className="mt-10">
        <StartForm key={bring ? "existing" : "new"} initialKind={bring ? "existing" : "new"} />
      </div>

      <section className="mt-16 border-t border-rule pt-10" aria-labelledby="get">
        <h2 id="get" className="text-2xl sm:text-3xl">What your club gets</h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2">
          {GET.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-4">
              <span className="mt-0.5 shrink-0"><Icon size={36} /></span>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-0.5 text-muted">{body}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-muted">
          No accounts, no ads, no affiliate links. See a club in action:{" "}
          <Link href="/c/provo-dads" className="font-semibold text-ink underline">Dad Book Club, Provo</Link>.
        </p>
      </section>
    </div>
  );
}
