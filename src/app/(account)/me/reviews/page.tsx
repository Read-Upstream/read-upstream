import type { Metadata } from "next";
import Link from "next/link";
import { chaptersFor } from "@/lib/db";
import { historyOf } from "@/lib/meetings";
import { meetingDateLabel } from "@/lib/history";
import { storeLinksForTitle } from "@/lib/store-links";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { ShareReview } from "@/components/ShareReview";
import { requireAccount } from "../account";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My Reviews · My Account", robots: { index: false } };

/**
 * My Account › My Reviews (Jordan, 11 Dec): every book you've rated or reviewed, newest first, each tagged with
 * where you read it (the club, linking to that meeting), with your stars, your words and the links to share them.
 * Each says who sees it: a review only the club sees never reaches the book's page.
 * Read-a-thons don't take reviews yet; when they do, they get a tag here the same way.
 */
export default async function MyReviewsTab() {
  const { me, clubs } = await requireAccount("/me/reviews");
  const [history, full] = await Promise.all([historyOf(me.id), chaptersFor(clubs.map((c) => c.slug)).then((m) => clubs.map((c) => m.get(c.slug) ?? null)).catch(() => clubs.map(() => null))]);
  const reviews = full
    .flatMap((c) => (c ? c.meetings.map((m) => ({ c, m, h: history[m.id] })) : []))
    .filter(({ m, h }) => h && m.book_title && (h.review || h.stars))
    .sort((a, b) => b.m.date.localeCompare(a.m.date));

  return (
    <div className="page py-8">
      <PageTitle title="My Reviews">
        {reviews.length > 0 && (
          <p className="mt-3 text-fg-muted">
            {reviews.length} {reviews.length === 1 ? "book" : "books"}, newest first.
          </p>
        )}
      </PageTitle>
      {reviews.length ? (
        <>
          <ul>
            {reviews.map(({ c, m, h }) => (
              <li key={m.id} className="flex gap-4 py-5">
                <Link href={`/c/${c.slug}/m/${m.number}`} className="shrink-0 no-underline" tabIndex={-1} aria-hidden="true">
                  <Cover src={m.book_cover_url} title={m.book_title!} author={m.book_author} className="w-16" />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={`/c/${c.slug}/m/${m.number}`} className="serif text-subheading leading-tight text-fg no-underline hover:underline">
                      {m.book_title}
                    </Link>
                    {h!.stars ? <Stars value={h!.stars} size={14} label={`You gave it ${h!.stars} out of 5`} /> : null}
                  </div>
                  <p className="text-sm text-fg-muted">{[m.book_author, meetingDateLabel(m, { weekday: false })].filter(Boolean).join(" · ")}</p>
                  <p className="mt-2">
                    <Link href={`/c/${c.slug}/m/${m.number}`} className="tag">{c.name}</Link>
                    {" "}
                    <span className="text-sm text-fg-muted">
                      {h!.shown === "members" ? "Only your club sees it" : "Everyone sees it, on the book’s page too"}
                      {" · "}
                      <Link href={`/c/${c.slug}/m/${m.number}#review`} className="link">Change</Link>
                    </span>
                  </p>
                  {h!.review ? (
                    <div className="mt-3 space-y-1">
                      <p className="max-w-reading text-fg">&ldquo;{h!.review}&rdquo;</p>
                      <ShareReview links={storeLinksForTitle(m.book_title!, m.book_author)} review={h!.review} stars={h!.stars} />
                    </div>
                  ) : (
                    <p className="mt-2 text-sm">
                      <Link href={`/c/${c.slug}/m/${m.number}#review`} className="link">Add a few words</Link>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">No reviews yet.</p>
          <p className="mt-1 text-fg-muted">After a meeting, open it and add your take: your rating and a few words. They show up here.</p>
        </div>
      )}
    </div>
  );
}
