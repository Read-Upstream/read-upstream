import Link from "next/link";
import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { notFound } from "next/navigation";
import { BOOKS, bookBySlug, LISTS } from "@/lib/books";
import { bookContext } from "@/lib/book-page";
import { AboutModule, consensusIntro, CopiesModule, GlanceModule, HeaderModule } from "@/components/book/modules";
import { ModuleRun, PAGE_SECTIONS, planPage } from "@/components/book/layout";
import { after } from "next/server";
import { clubBookBySlug, refreshClubBookLookups } from "@/lib/club-books";
import { ClubBookPage } from "./ClubBookPage";
import { FeedbackBook } from "@/components/Feedback";
import { Breadcrumbs } from "@/components/Breadcrumbs";

// The same for every visitor: cached, and refreshed at most once a minute.
export const revalidate = 60;

// The most-listed books are built ahead with each deploy, so the ones people click most never wait on a first render
// (Jordan, 12 Dec: a cold book page took one to two seconds). The rest render on their first visit, then come from
// the cache.
const BUILT_AHEAD = 150;
export async function generateStaticParams() {
  return [...BOOKS]
    .sort((x, y) => y.l.length - x.l.length)
    .slice(0, BUILT_AHEAD)
    .map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) {
    const c = await clubBookBySlug(slug).catch(() => null);
    return c
      ? shareMeta({
          path: `/books/${slug}`,
          title: `${c.t}${c.a ? ` by ${c.a}` : ""}: for book clubs`,
          description: `${c.t}, added to the Read Upstream catalog by a book club. What clubs thought and where to get a copy.`,
          preview: "What book clubs thought, and where to get a copy.",
        })
      : {};
  }
  return shareMeta({
    path: `/books/${b.slug}`,
    title: `${b.t} by ${b.a}: for book clubs`,
    description: `Is ${b.t} right for your book club? On ${b.l.length} of ${LISTS.length} best-book lists. Length, difficulty, discussion questions and what other clubs thought. Free.`,
    preview: `Is ${b.t} right for your book club? Discussion questions and what clubs thought.`,
  });
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-20" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-headline">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-fg-muted">{intro}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function BookPage({ params }: PageProps<"/books/[slug]">) {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) {
    const c = await clubBookBySlug(slug).catch(() => null);
    if (!c) notFound();
    if (!c.olWork) after(() => refreshClubBookLookups().catch((e) => console.error("book lookups", e)));
    return <ClubBookPage c={c} />;
  }
  const ctx = await bookContext(b);
  const { featured, more } = planPage(ctx);
  const sections = PAGE_SECTIONS.map((s) => ({
    ...s,
    intro: s.id === "read" ? consensusIntro(ctx) : s.id === "inside" && ctx.analysis?.method === "word-counts" ? "Patterns we measured from HathiTrust’s word counts for a scanned edition (we never see the text). These charts give away the shape of the story." : s.intro,
    featured: featured.filter((m) => m.section === s.title),
    more: more.filter((m) => m.section === s.title),
  }));
  const shown = sections.filter((s) => s.featured.length);
  const hidden = sections.filter((s) => s.more.length);

  return (
    <div className="page py-10">
      <FeedbackBook slug={b.slug} title={b.t} />
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: b.t }]} />

      <div className="mt-4"><HeaderModule ctx={ctx} /></div>
      <div className="mt-8"><GlanceModule ctx={ctx} /></div>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {shown.map((s) => <a key={s.id} className="link" href={`#${s.id}`}>{s.title.replace("?", "")}</a>)}
        <Link className="link font-semibold" href={`/books/${b.slug}/analysis`}>In-depth analysis</Link>
        {more.length > 0 && <a className="link" href="#more">More about this book</a>}
        <a className="link" href="#copy">Get a copy</a>
        <a className="link" href="#about">About this page</a>
      </nav>

      {shown.map((s) => (
        <Section key={s.id} id={s.id} title={s.title} intro={s.intro}>
          <ModuleRun slots={s.featured} ctx={ctx} />
          {s.id === "inside" && (
            <p className="mt-8">
              <Link href={`/books/${b.slug}/analysis`} className="btn-secondary">See the in-depth analysis</Link>
            </p>
          )}
        </Section>
      ))}

      {more.length > 0 && (
        <details id="more" className="disclosure mt-14 scroll-mt-20">
          <summary>
            <span>
              <span className="text-heading font-normal">More about this book</span>
              <span className="ml-2 font-normal text-fg-muted">{more.length} more {more.length === 1 ? "section" : "sections"}</span>
            </span>
          </summary>
          <div>
            {hidden.map((s) => (
              <section key={s.id} className="mt-8" aria-label={s.title}>
                <h2 className="text-subheading">{s.title}</h2>
                <div className="mt-4"><ModuleRun slots={s.more} ctx={ctx} /></div>
              </section>
            ))}
          </div>
        </details>
      )}

      <Section id="copy" title="Get a copy">
        <CopiesModule ctx={ctx} />
      </Section>

      <Section id="about" title="About this page">
        <AboutModule ctx={ctx} />
      </Section>
    </div>
  );
}
