import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { bookBySlug, type Book } from "@/lib/books";
import { getPoll, myVote } from "@/lib/book-polls";
import { CompareTable } from "@/components/book/Compare";
import { CopyShare } from "@/components/CopyShare";
import { SITE } from "@/lib/site";
import { vote } from "../actions";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/books/choose/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = await getPoll(id).catch(() => null);
  return { title: p?.poll.title ? `${p.poll.title}: vote` : "Help us choose: vote", robots: { index: false } };
}

export default async function PollPage({ params, searchParams }: PageProps<"/books/choose/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const p = await getPoll(id);
  if (!p) notFound();
  const books = p.poll.slugs.map((s) => bookBySlug(s)).filter((b): b is Book => !!b);
  const voter = (await cookies()).get("ru_voter")?.value;
  const mine = voter ? await myVote(id, voter) : null;
  const url = `${SITE.url}/books/choose/${id}`;
  const lead = Math.max(...Object.values(p.counts));
  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: "Help us choose", href: "/books/choose" }, { label: "Vote" }]} />
      <h1 className="mt-2 serif text-title">{p.poll.title ?? "Which book should we read?"}</h1>
      {sp.new && (
        <div className="mt-4 card p-5">
          <p className="font-semibold">Your vote link is ready. Send it to your club.</p>
          <div className="mt-3"><CopyShare url={url} title={p.poll.title ?? "Which book should we read?"} text="Vote on our next book" shareLabel="Send to my club" copyLabel="Copy link" /></div>
        </div>
      )}
      <p className="mt-3 text-lg">
        {p.total === 0 ? "No votes yet." : `${p.total} ${p.total === 1 ? "vote" : "votes"} so far.`}
        {mine ? " You voted; tap another book to change your vote." : " Tap the book you want to read."}
      </p>
      <div className="mt-8">
        <CompareTable
          books={books}
          actions={(b) => (
            <form action={vote}>
              <input type="hidden" name="poll" value={id} />
              <input type="hidden" name="slug" value={b.slug} />
              <button type="submit" className={mine === b.slug ? "btn-primary btn-sm w-full" : "btn-secondary btn-sm w-full"} aria-pressed={mine === b.slug}>
                {mine === b.slug ? "Your vote" : "Vote for this"}
              </button>
              {p.total > 0 && (
                <p className="mt-2 text-sm">
                  <span className="font-semibold tabular-nums">{p.counts[b.slug]}</span> {p.counts[b.slug] === 1 ? "vote" : "votes"}
                  {p.counts[b.slug] === lead && lead > 0 ? " · leading" : ""}
                </p>
              )}
            </form>
          )}
        />
      </div>
      {!sp.new && (
        <div className="mt-8">
          <CopyShare url={url} title={p.poll.title ?? "Which book should we read?"} text="Vote on our next book" shareLabel="Send to my club" copyLabel="Copy link" secondary />
        </div>
      )}
    </div>
  );
}
