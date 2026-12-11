import Link from "next/link";
import type { Metadata } from "next";
import { BOOKS, bookBySlug, bookHref } from "@/lib/books";
import { bookContext, type BookContext } from "@/lib/book-page";
import { BOOK_KINDS, MODULES, moduleCoverage, SECTIONS, type BookModule } from "@/lib/book-modules";
import {
  AboutModule, BookMapModule, ChooseModule, ShelvesModule, VocabSheetLink, AdaptationsModule, AuthorShelfModule, ClubQuestionsModule, AwardsModule, CampsModule, CastModule, ClubsModule, ConsensusModule,
  CopiesModule, DifficultyModule, FirstLineModule, FitModule, GlanceModule, HeaderModule, KidsNotesModule, MarathonModule,
  MoodArcModule, PresenceModule, QuestionsModule, SentenceModule, SettingMapModule, SimilarModule, TimelineModule,
  WhyModule, WordsModule,
} from "@/components/book/modules";
import { FEATURED, RANK_DEFAULT, RANK_KIDS } from "@/components/book/layout";
import { Breadcrumbs } from "@/components/Breadcrumbs";

// The same for every visitor: cached, and refreshed at most once a minute.
export const revalidate = 60;

export const metadata: Metadata = {
  title: "Book page modules",
  description: "Every building block of a Read Upstream book page, the rule for when it appears, and how many books get it.",
  robots: { index: false },
};

const RENDER: Record<string, (ctx: BookContext) => React.ReactNode> = {
  M1: (c) => <HeaderModule ctx={c} titleAs="p" />,
  M2: (c) => <GlanceModule ctx={c} />,
  M3: (c) => <WhyModule ctx={c} />,
  M4: (c) => <CampsModule ctx={c} />,
  M5: (c) => <ConsensusModule ctx={c} />,
  M6: (c) => <SimilarModule ctx={c} />,
  M7: (c) => <AuthorShelfModule ctx={c} />,
  M8: (c) => <FitModule ctx={c} />,
  M9: (c) => <KidsNotesModule ctx={c} />,
  M10: (c) => <DifficultyModule ctx={c} />,
  M12: (c) => <QuestionsModule ctx={c} />,
  M13: (c) => <MarathonModule ctx={c} />,
  M14: (c) => <MoodArcModule ctx={c} open />,
  M15: (c) => <CastModule ctx={c} />,
  M16: (c) => <PresenceModule ctx={c} />,
  M17: (c) => <WordsModule ctx={c} />,
  M18: (c) => <ClubsModule ctx={c} />,
  M19: (c) => <CopiesModule ctx={c} />,
  M20: (c) => <AboutModule ctx={c} />,
  P1: (c) => <SettingMapModule ctx={c} />,
  P2: (c) => <TimelineModule ctx={c} />,
  P4: (c) => <AwardsModule ctx={c} />,
  P5: (c) => <AdaptationsModule ctx={c} />,
  P7: (c) => <SentenceModule ctx={c} />,
  P8: (c) => <FirstLineModule ctx={c} />,
  P11: (c) => <VocabSheetLink ctx={c} />,
  P12: (c) => <ClubQuestionsModule ctx={c} />,
  P20: (c) => <BookMapModule ctx={c} />,
  P14: (c) => <ChooseModule ctx={c} />,
  P19: (c) => <ShelvesModule ctx={c} />,
};
/** Modules without a pilot example borrow a book that has the data. */
const EXAMPLE_FALLBACK: Record<string, string> = { M13: "a-christmas-carol" };

function CoverageLine({ m, n }: { m: BookModule; n: number }) {
  if (n < 0) return <span>Coverage depends on data we don&rsquo;t have yet</span>;
  const pct = Math.round((n / BOOKS.length) * 100);
  return (
    <span className="flex items-center gap-2">
      <span className="h-2 w-24 overflow-hidden rounded-sm bg-line" aria-hidden="true">
        <span className="block h-full bg-accent" style={{ width: `${Math.max(n ? 2 : 0, pct)}%` }} />
      </span>
      {m.status === "live" ? "On" : "Would be on"} {n.toLocaleString()} of {BOOKS.length.toLocaleString()} pages
    </span>
  );
}

const PROCESS: { title: string; body: string; status: string }[] = [
  { title: "Every book, automatically", status: "Done", body: "M1, M2, M4–M8, M18–M20 and P2 build themselves from the lists, so all 1,690 books already have a page." },
  { title: "Enrichment run for every book", status: "Done 9 Dec; re-run any time", body: "First run: facts for 1,575 of 1,690 books (1,194 matched on Wikidata, 1,558 on Open Library). A GitHub Action looks each book up in Wikidata (CC0) and Open Library, matching on title and author surname, and commits the facts: settings with coordinates, awards, adaptations, genres, page counts. Wrong matches are fixed by hand in data/enrichment/overrides.json. Turns on P1, P4 and P5 and fills page counts into M8." },
  { title: "Text analysis for public domain books", status: "Batches of 25", body: "291 books, most-listed first. For each batch I find the Project Gutenberg edition, set the chapter pattern and draft a cast list from the names the text uses most; the Action computes everything; I check chapter counts against the table of contents and screenshot a few pages. Turns on M10 and M14–M17." },
  { title: "Club guides", status: "Batches of 10 to 25", body: "Order: books clubs here have read or proposed, then the 67 books on four or more lists, then the top of the kids’ lists. Each guide is original writing, spoiler-free summary, facts only for in-copyright books. Turns on M3, M9 and M12." },
  { title: "Corrections", status: "Ongoing", body: "No review step (your call, 9 Dec). Anyone can use Suggest a change on a page; each fix ships as a new guide version in the changelog." },
  { title: "Quality gates on every batch", status: "Each PR", body: "Lint and build pass, three pages screenshotted in light and dark, no quoted text from in-copyright books, no spoilers above the reveal, every fact traceable to a source in About this page." },
  { title: "Tracking", status: "Live", body: "The coverage bars on this page update by themselves as modules reach more books. The batch queue lives in ops/QUEUE.md." },
];

export default async function ModulesPage() {
  const cov = moduleCoverage();
  const slugs = new Set([...MODULES.map((m) => m.example), ...Object.values(EXAMPLE_FALLBACK)].filter((s): s is string => !!s));
  const ctxs = new Map<string, BookContext>();
  await Promise.all(
    [...slugs].map(async (s) => {
      const b = bookBySlug(s);
      if (b) ctxs.set(s, await bookContext(b));
    }),
  );
  const live = MODULES.filter((m) => m.status === "live");
  const proposed = MODULES.filter((m) => m.status !== "live");
  const name = (id: string) => MODULES.find((m) => m.id === id)?.name ?? id;

  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: "Book page modules" }]} />
      <h1 className="mt-2 text-title">Book page modules</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Every book page is built from these modules. Each one has a rule for when it appears, so feedback on a module changes every page that uses it.
        {" "}{live.length} are live; {proposed.length} more are proposed.
      </p>
      <p className="mt-2 max-w-2xl text-fg-muted">To give feedback, name the module by its number (for example, &ldquo;M12: add a question about the ending&rdquo;).</p>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a className="link" href="#layout">Page layout</a>
        <a className="link" href="#kinds">Kinds of book</a>
        {SECTIONS.map((s) => <a key={s} className="link" href={`#${s.replace(/\W+/g, "-").toLowerCase()}`}>{s}</a>)}
        <a className="link" href="#proposed">Proposed modules</a>
        <a className="link" href="#process">Filling out every page</a>
        <a className="link" href="#decisions">Decisions</a>
      </nav>

      <section id="layout" className="mt-12 scroll-mt-20" aria-labelledby="layout-h">
        <h2 id="layout-h" className="text-headline">Page layout</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">
          Target length: the header and at-a-glance cards, then the top {FEATURED} modules that apply to the book, then one closed
          &ldquo;More about this book&rdquo; panel with every other module that applies, then Get a copy and About this page. Up-front modules
          appear in reading order (by section), not rank order. A module that doesn&rsquo;t apply is skipped, so the next one moves up: an
          in-copyright book without text analysis shows more of the lists, the map, awards and adaptations instead.
        </p>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          {[["Most books", RANK_DEFAULT], ["Kids books", RANK_KIDS]].map(([label, rank]) => (
            <div key={label as string} className="card p-5">
              <h3 className="text-subheading">{label as string}</h3>
              <ol className="mt-3 space-y-1 text-sm">
                {(rank as string[]).map((id, i) => (
                  <li key={id} className={i < FEATURED ? "" : "text-fg-muted"}>
                    <span className="inline-block w-6 tabular-nums">{i + 1}</span><a href={`#${id}`} className="link">{id}</a> {name(id)}
                    {i === FEATURED - 1 && <span className="mt-2 block border-t border-dashed border-line-strong pt-1 text-xs text-fg-muted">Below this line: in the closed panel, if the twelve above all apply</span>}
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <p className="mt-3 text-sm text-fg-muted">M18 What clubs thought drops to the bottom of the ranking until a club has read the book. Header (M1), at a glance (M2), Help us choose (P14), Get a copy (M19) and About (M20) are always shown and don&rsquo;t count.</p>
      </section>

      <section id="kinds" className="mt-12 scroll-mt-20" aria-labelledby="kinds-h">
        <h2 id="kinds-h" className="text-headline">Kinds of book</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">What a page looks like depends mostly on two things: whether the book is public domain (so we can analyze the text) and whether it has a club guide.</p>
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-fg-muted">
                <th className="py-2 pr-4 font-semibold">Kind</th>
                <th className="py-2 pr-4 text-right font-semibold">Books</th>
                <th className="py-2 pr-4 font-semibold">Live modules most of them get</th>
                <th className="py-2 font-semibold">Example</th>
              </tr>
            </thead>
            <tbody>
              {BOOK_KINDS.map((k) => {
                                const ex = bookBySlug(k.example);
                const members = BOOKS.filter(k.test);
                // modules that most books of this kind get
                const gets = live.filter((m) => m.applies && members.filter((b) => m.applies!(b)).length * 2 > members.length).map((m) => m.id);
                return (
                  <tr key={k.name} className="border-b border-line align-top">
                    <td className="py-2 pr-4 font-semibold">{k.name}</td>
                    <td className="py-2 pr-4 text-right tabular-nums">{members.length.toLocaleString()}</td>
                    <td className="py-2 pr-4">{gets.length} of {live.length}: {gets.join(" ")}</td>
                    <td className="py-2">{ex && <Link href={bookHref(ex)} className="link">{ex.t}</Link>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {SECTIONS.map((s) => {
        const mods = live.filter((m) => m.section === s);
        if (!mods.length) return null;
        const id = s.replace(/\W+/g, "-").toLowerCase();
        return (
          <section key={s} id={id} className="mt-16 scroll-mt-20" aria-labelledby={`${id}-h`}>
            <h2 id={`${id}-h`} className="text-headline">{s}</h2>
            <div className="mt-6 space-y-10">
              {mods.map((m) => {
                const exSlug = m.example ?? EXAMPLE_FALLBACK[m.id];
                const ctx = exSlug ? ctxs.get(exSlug) : undefined;
                return (
                  <article key={m.id} id={m.id} className="scroll-mt-20 border-t border-line pt-6">
                    <div className="grid gap-4 md:grid-cols-[1fr_2fr]">
                      <div>
                        <p className="flex items-center gap-2">
                          <span className="badge">{m.id}</span>
                          {m.note?.startsWith("New") && <span className="badge">New</span>}
                        </p>
                        <h3 className="mt-2 text-heading">{m.name}</h3>
                      </div>
                      <div className="space-y-2">
                        <p>{m.what}</p>
                        <p className="text-sm"><span className="font-semibold">Appears when:</span> {m.rule}</p>
                        <p className="text-sm"><span className="font-semibold">Data:</span> {m.data}</p>
                        <p className="text-sm text-fg-muted"><CoverageLine m={m} n={cov.get(m.id) ?? -1} /></p>
                        {m.note && !m.note.startsWith("New") && <p className="text-sm text-fg-muted">{m.note}</p>}
                      </div>
                    </div>
                    {ctx && RENDER[m.id] && (
                      <div className="mt-5 rounded-lg border border-dashed border-line-strong p-5">
                        <p className="mb-4 text-xs text-fg-muted">
                          Example from <Link href={`${bookHref(ctx.b)}`} className="link">{ctx.b.t}</Link>
                        </p>
                        {RENDER[m.id](ctx)}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })}

      <section id="proposed" className="mt-16 scroll-mt-20" aria-labelledby="proposed-h">
        <h2 id="proposed-h" className="text-headline">Not built yet</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">Approved modules being built, then ideas you haven&rsquo;t chosen. Effort is my estimate of the build.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {[...proposed].sort((a, b) => (a.status === "approved" ? 0 : 1) - (b.status === "approved" ? 0 : 1)).map((m) => (
            <li key={m.id} id={m.id} className="card scroll-mt-20 p-5">
              <p className="flex flex-wrap items-center gap-2">
                <span className="badge">{m.id}</span>
                {m.status === "approved" && <span className="badge">Approved</span>}
                <span className="text-xs text-fg-muted">{m.section} · {m.effort} build</span>
              </p>
              <h3 className="mt-2 text-subheading">{m.name}</h3>
              <p className="mt-2">{m.what}</p>
              <p className="mt-2 text-sm"><span className="font-semibold">Appears when:</span> {m.rule}</p>
              <p className="mt-1 text-sm"><span className="font-semibold">Data:</span> {m.data}</p>
              <p className="mt-2 text-sm text-fg-muted"><CoverageLine m={m} n={cov.get(m.id) ?? -1} /></p>
              {m.note && <p className="mt-1 text-sm text-fg-muted">{m.note}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section id="process" className="mt-16 scroll-mt-20" aria-labelledby="process-h">
        <h2 id="process-h" className="text-headline">Filling out every page</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">A repeatable loop. Each step ships as its own pull request, so pages improve batch by batch.</p>
        <ol className="mt-6 divide-y divide-line border-y border-line">
          {PROCESS.map((p, i) => (
            <li key={p.title} className="grid gap-2 py-4 sm:grid-cols-[2.5rem_14rem_1fr]">
              <span className="serif text-heading text-accent-text">{i + 1}</span>
              <span>
                <span className="block font-semibold">{p.title}</span>
                <span className="text-sm text-fg-muted">{p.status}</span>
              </span>
              <span>{p.body}</span>
            </li>
          ))}
        </ol>
      </section>

      <section id="decisions" className="mt-16 scroll-mt-20" aria-labelledby="decisions-h">
        <h2 id="decisions-h" className="text-headline">Decisions</h2>
        <ol className="mt-5 list-decimal space-y-3 pl-5">
          <li><span className="font-semibold">Answered 9 Dec.</span> No review step: guides are fixed through Suggest a change. One plain buy link stays in M19. The enrichment run is going.</li>
          <li><span className="font-semibold">Approved modules being built next:</span> P18 (HathiTrust word stats for in-copyright books).</li>
        </ol>
      </section>
    </div>
  );
}
