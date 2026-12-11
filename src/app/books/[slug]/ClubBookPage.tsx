import Link from "next/link";
import { Cover } from "@/components/Cover";
import { FeedbackBook } from "@/components/Feedback";
import { ClubsModule, CopiesModule, QuestionsModule } from "@/components/book/modules";
import { guideFor } from "@/data/book-guides";
import { bookReviewsFor, clubRecordsFor, copiesFor, type BookContext } from "@/lib/book-page";
import { clubBookRow, type ClubBook } from "@/lib/club-books";
import { isPublicDomain, yearLabel } from "@/lib/books";
import { GenreTag } from "@/components/GenreIcons";
import { Breadcrumbs } from "@/components/Breadcrumbs";

/** The page for a book a club added that isn't on any best-book list yet. */
export async function ClubBookPage({ c }: { c: ClubBook }) {
  const b = clubBookRow(c, 0);
  const clubs = await clubRecordsFor(b);
  const reviews = await bookReviewsFor(clubs);
  const publicDomain = isPublicDomain(b);
  const guide = guideFor(c.slug);
  const ctx = { b, clubs, reviews, copies: copiesFor(b), publicDomain, guide } as unknown as BookContext;
  const facts = [
    c.y ? `First published ${yearLabel(c.y)}` : null,
    c.pages ? `About ${c.pages.toLocaleString()} pages` : null,
  ].filter(Boolean);
  return (
    <div className="page py-10">
      <FeedbackBook slug={c.slug} title={c.t} />
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: c.t }]} />
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
        <Cover src={c.cover?.replace("-M.jpg", "-L.jpg")} title={c.t} author={c.a} className="w-36 shrink-0 sm:w-44" />
        <div className="min-w-0">
          {/* A book page's own cover header, like HeaderModule's; the badges sit under the title, never above it (Jordan, 11 Dec). */}
          <h1 className="text-title">{c.t}{/* token-exempt: book page cover header, matches HeaderModule */}</h1>
          {c.a && <p className="mt-1 text-base text-fg-muted">{c.a}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {c.genre && <GenreTag code={c.genre} />}
            <span className="badge">New to the catalog</span>
            {publicDomain && <span className="badge">Public domain</span>}
          </div>
          {facts.length > 0 && <p className="mt-3">{facts.join(" · ")}</p>}
          <p className="mt-3 max-w-2xl text-fg-muted">
            {c.clubs === 1 ? "A club" : `${c.clubs} clubs`} on Read Upstream added this book, so it joined the catalog. It isn&rsquo;t on any of
            the best-book lists we track yet. As more clubs read it, their members’ reviews, ratings and questions collect here.
          </p>
        </div>
      </div>

      {guide && (
        <section className="mt-14" aria-labelledby="guide-h">
          <h2 id="guide-h" className="text-headline">About the book</h2>
          <p className="serif mt-4 max-w-2xl text-subheading leading-snug">{guide.summary}</p>
          <p className="mt-4 max-w-2xl">{guide.whyNow}</p>
          <p className="mt-4 text-sm text-fg-muted">
            {guide.setting.place} · {guide.setting.time} · Themes: {guide.themes.join(", ")}
          </p>
          <div className="mt-10"><QuestionsModule ctx={ctx} /></div>
          <p className="mt-4 text-sm text-fg-muted">{guide.credits.join(" ")}</p>
        </section>
      )}

      <section className="mt-14" aria-labelledby="clubs-h">
        <h2 id="clubs-h" className="text-headline">What clubs thought</h2>
        <div className="mt-5"><ClubsModule ctx={ctx} /></div>
      </section>

      <section className="mt-14" aria-labelledby="copy-h">
        <h2 id="copy-h" className="text-headline">Get a copy</h2>
        <div className="mt-5"><CopiesModule ctx={ctx} /></div>
      </section>

      <section className="mt-14" aria-labelledby="about-h">
        <h2 id="about-h" className="text-headline">About this page</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Built automatically from club records.{" "}
          {c.olWork ? (
            <>Facts from <a className="link" href={`https://openlibrary.org/works/${c.olWork}`} rel="noopener">Open Library</a>, which may have matched the wrong edition.</>
          ) : (
            "We haven't found it on Open Library yet; we look again in the background."
          )}{" "}
          <Link href="/books" className="link">Find it in the catalog</Link>.
        </p>
      </section>
    </div>
  );
}
