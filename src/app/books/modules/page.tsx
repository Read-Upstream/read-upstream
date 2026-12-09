import Link from "next/link";
import type { Metadata } from "next";
import { BOOKS, bookBySlug, bookHref } from "@/lib/books";
import { bookContext, type BookContext } from "@/lib/book-page";
import { BOOK_KINDS, MODULES, moduleCoverage, SECTIONS, type BookModule } from "@/lib/book-modules";
import {
  AboutModule, AuthorShelfModule, CampsModule, CastModule, ClubsModule, ConsensusModule, CopiesModule, DifficultyModule,
  FitModule, GlanceModule, HeaderModule, KidsNotesModule, MarathonModule, MeetingPlanModule, MoodArcModule, PresenceModule,
  QuestionsModule, SimilarModule, WhyModule, WordsModule,
} from "@/components/book/modules";

export const dynamic = "force-dynamic";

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
  M11: (c) => <MeetingPlanModule ctx={c} />,
  M12: (c) => <QuestionsModule ctx={c} />,
  M13: (c) => <MarathonModule ctx={c} />,
  M14: (c) => <MoodArcModule ctx={c} open />,
  M15: (c) => <CastModule ctx={c} />,
  M16: (c) => <PresenceModule ctx={c} />,
  M17: (c) => <WordsModule ctx={c} />,
  M18: (c) => <ClubsModule ctx={c} />,
  M19: (c) => <CopiesModule ctx={c} />,
  M20: (c) => <AboutModule ctx={c} />,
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
  { title: "Every book, automatically", status: "Done", body: "M1, M2, M4–M8 and M18–M20 build themselves from the lists, so all 1,690 books already have a page." },
  { title: "Enrichment run for every book", status: "Next", body: "A GitHub Action looks each book up in Open Library and Wikidata (both free to reuse) and opens a pull request with page counts, settings, awards, adaptations and missing covers, each with its source. Turns on P1, P3, P4, P5 and the reading-time cards for the long tail." },
  { title: "Text analysis for public domain books", status: "Batches of 25", body: "291 books, most-listed first. For each batch I find the Project Gutenberg edition, set the chapter pattern and draft a cast list from the names the text uses most; the Action computes everything; I check chapter counts against the table of contents and screenshot a few pages. Turns on M10, M11 and M14–M17." },
  { title: "Club guides", status: "Batches of 10 to 25", body: "Order: books clubs here have read or proposed, then the 67 books on four or more lists, then the top of the kids’ lists. Each guide is original writing, spoiler-free summary, facts only for in-copyright books, and starts as a Draft. Turns on M3, M9 and M12." },
  { title: "Review", status: "Ongoing", body: "A club organizer (or you) reads a guide, fixes what’s off and marks it Reviewed; the changelog records it. Review is what moves a page from Draft to trusted." },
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
  const proposed = MODULES.filter((m) => m.status === "proposed");

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow"><Link href="/books" className="hover:underline">Books</Link> · For reviewers</p>
      <h1 className="mt-2 text-title">Book page modules</h1>
      <p className="mt-3 max-w-2xl text-lg">
        Every book page is built from these modules. Each one has a rule for when it appears, so feedback on a module changes every page that uses it.
        {" "}{live.length} are live; {proposed.length} more are proposed.
      </p>
      <p className="mt-2 max-w-2xl text-fg-muted">To give feedback, name the module by its number (for example, &ldquo;M11: default to 4 meetings&rdquo;).</p>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        <a className="link" href="#kinds">Kinds of book</a>
        {SECTIONS.map((s) => <a key={s} className="link" href={`#${s.replace(/\W+/g, "-").toLowerCase()}`}>{s}</a>)}
        <a className="link" href="#proposed">Proposed modules</a>
        <a className="link" href="#process">Filling out every page</a>
        <a className="link" href="#decisions">Open questions</a>
      </nav>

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
        <h2 id="proposed-h" className="text-headline">Proposed modules</h2>
        <p className="mt-2 max-w-2xl text-fg-muted">Ideas not built yet. Tell me which to build, cut or change. Effort is my estimate of the build.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {proposed.map((m) => (
            <li key={m.id} id={m.id} className="card scroll-mt-20 p-5">
              <p className="flex flex-wrap items-center gap-2">
                <span className="badge">{m.id}</span>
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
        <h2 id="decisions-h" className="text-headline">Open questions for Jordan</h2>
        <ol className="mt-5 list-decimal space-y-3 pl-5">
          <li><span className="font-semibold">Who can mark a guide Reviewed?</span> Recommended: any club organizer on the site, as First Rungs does with reviewers. Alternative: only you.</li>
          <li><span className="font-semibold">The buy link in M19.</span> Recommended: keep one plain link after the free and library options, labeled as earning us nothing. Alternative: no retail link at all.</li>
          <li><span className="font-semibold">Go ahead with step 2, the enrichment run?</span> It touches no existing pages&rsquo; design; it fills in facts.</li>
        </ol>
      </section>
    </div>
  );
}
