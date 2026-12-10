import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookBySlug, bookHref, yearLabel } from "@/lib/books";
import { bookContext } from "@/lib/book-page";
import { analysisRank, analyzedCount } from "@/lib/book-analysis";
import { Cover } from "@/components/Cover";
import { coverFor } from "@/lib/books";
import { MoodArc } from "@/components/book/BookCharts";
import {
  CastModule, DifficultyModule, FirstLineModule, Heading, hours, PresenceModule, SentenceModule, VocabSheetLink,
} from "@/components/book/modules";
import { SITE } from "@/lib/site";

/** In-depth analysis: every measurement we have for one book, on one page (all books; P18 for in-copyright ones). */
// The same for every visitor: cached, and refreshed at most once a minute.
export const revalidate = 60;

// No book pages at build time: each one renders on its first visit, then comes from the cache.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: PageProps<"/books/[slug]/analysis">): Promise<Metadata> {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) return {};
  return {
    title: `${b.t}: in-depth analysis`,
    description: `How long, how hard and how it moves: reading time, reading grade, vocabulary, the mood of the story and who's who in ${b.t} by ${b.a}.`,
  };
}

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-20" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-headline">{title}</h2>
      {intro && <p className="mt-2 max-w-2xl text-fg-muted">{intro}</p>}
      <div className="mt-5 space-y-10">{children}</div>
    </section>
  );
}

const pct = (x: number) => `${Math.round(x * 100)}%`;
function weeksNote(h: number) {
  const w = Math.max(1, Math.ceil((h * 60) / 30 / 7));
  return `${w} ${w === 1 ? "week" : "weeks"} at 30 minutes a day`;
}

export default async function AnalysisPage({ params }: PageProps<"/books/[slug]/analysis">) {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) notFound();
  const ctx = await bookContext(b);
  const an = ctx.analysis;
  const full = an?.method !== "word-counts";
  const n = analyzedCount();

  const pagesKnown = ctx.guide?.facts?.pages ?? ctx.enrich?.pages ?? null;

  return (
    <div className="page py-10">
      <p className="eyebrow">
        <Link href="/books" className="hover:underline">Books</Link> · <Link href={bookHref(b)} className="hover:underline">{b.t}</Link> · In-depth analysis
      </p>

      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
        <Cover src={coverFor(b, "M")} title={b.t} author={b.a} className="w-28 shrink-0" />
        <div className="min-w-0">
          <h1 className="serif text-title">In-depth analysis</h1>
          <p className="mt-1 text-lg">
            <Link href={bookHref(b)} className="link">{b.t}</Link> · {b.a}
            {b.y !== null && <span className="text-fg-muted"> · {yearLabel(b.y)}</span>}
          </p>
          <p className="mt-3 max-w-2xl text-fg-muted">
            {!an && "We haven’t been able to measure this book yet. Below is what we know from library records."}
            {an && full && (
              <>Measured from the complete public domain text (<a href={an.source.url} className="link" rel="noopener">{an.source.name} #{an.source.id}</a>). Everything below is counted, not guessed.</>
            )}
            {an && !full && (
              <>
                Measured from HathiTrust&rsquo;s word counts for a scanned{an.source.edition ? ` ${an.source.edition}` : ""} edition (
                <a href={an.source.url} className="link" rel="noopener">{an.source.title || "HathiTrust record"}</a>). HathiTrust shares how often each word appears on each page, never the text itself, so there are no chapter splits, quotes or sentence-length charts here.
              </>
            )}
          </p>
        </div>
      </div>

      {an ? (
        <>
          <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <a className="link" href="#numbers">The numbers</a>
            <a className="link" href="#prose">The prose</a>
            {an.chapters && an.chapters.length > 1 && <a className="link" href="#chapters">Chapters</a>}
            {an.arc && <a className="link" href="#mood">Mood</a>}
            {an.cast && an.cast.nodes.length >= 3 && <a className="link" href="#people">People</a>}
            <a className="link" href="#words">Words</a>
            <a className="link" href="#method">How we measured</a>
          </nav>

          <Section id="numbers" title="The numbers" intro={`Compared with the ${n.toLocaleString()} books we have measured so far.`}>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {[
                [an.words.toLocaleString(), "words", rankNote(slug, "words", "longer")],
                [hours(an.hours_silent), "to read at 250 words a minute", weeksNote(an.hours_silent)],
                [hours(an.hours_aloud), "to read aloud at 150 words a minute", null],
                [`Grade ${an.difficulty.fk_grade.toFixed(1)}`, "reading level (Flesch–Kincaid)", rankNote(slug, "grade", "harder")],
                [an.difficulty.words_per_sentence.toFixed(1), "words per sentence", rankNote(slug, "wps", "longer sentences")],
                [an.difficulty.syllables_per_word.toFixed(2), "syllables per word", null],
                [an.vocabulary.unique_words.toLocaleString(), "different words", rankNote(slug, "unique", "more")],
                [an.vocabulary.ttr_1000 !== null ? pct(an.vocabulary.ttr_1000) : "—", "new words in any 1,000", rankNote(slug, "ttr", "richer")],
                [`${(an.vocabulary.rare_share * 100).toFixed(1)}%`, "words rare in today’s English", rankNote(slug, "rare", "more")],
                ...(an.dialogue_share !== null ? [[pct(an.dialogue_share), "in dialogue", rankNote(slug, "dialogue", "more talk")]] : []),
                ...(an.chapters && an.chapters.length > 1 ? [[String(an.chapters.length), "chapters", `${Math.round(an.words / an.chapters.length).toLocaleString()} words in a typical chapter`]] : []),
                ...(an.pages ? [[an.pages.toLocaleString(), "pages in the scanned edition", null]] : []),
              ].map(([v, k, note]) => (
                <div key={k as string} className="card p-3">
                  <dt className="sr-only">{k}</dt>
                  <dd>
                    <span className="serif block text-heading">{v}</span>
                    <span className="text-sm">{k}</span>
                    {note && <span className="mt-1 block text-xs text-fg-muted">{note}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="prose" title="The prose">
            <DifficultyModule ctx={ctx} />
            <SentenceModule ctx={ctx} />
            <FirstLineModule ctx={ctx} />
          </Section>

          {an.chapters && an.chapters.length > 1 && (
            <Section id="chapters" title="Chapters" intro="Length of each chapter, with how long it takes to read aloud.">
              <ChapterTable chapters={an.chapters} />
            </Section>
          )}

          {an.arc && (
            <Section id="mood" title="The mood of the story" intro="Spoilers: the emotional shape of the book from first page to last. Up is warmer, down is darker, compared with the book’s own average.">
              <MoodArc points={an.arc.points} marks={an.arc.chapter_marks} byPage={!full} />
            </Section>
          )}

          {an.cast && an.cast.nodes.length >= 3 && (
            <Section id="people" title="People" intro="Who is named most, who appears with whom, and when they come and go. Spoilers.">
              <CastModule ctx={ctx} />
              <PresenceModule ctx={ctx} />
            </Section>
          )}

          <Section id="words" title="Words">
            <div className="grid gap-8 md:grid-cols-2">
              <WordList title="Words that set it apart" sub="Used far more here than in everyday English. Times used in brackets." words={an.vocabulary.distinctive} />
              <div>
                <WordList title="Words to know" sub="Less common words that come up several times. Handy for younger readers." words={an.vocabulary.words_to_know} />
                <VocabSheetLink ctx={ctx} />
              </div>
            </div>
          </Section>

          <Section id="method" title="How we measured">
            <ul className="max-w-2xl list-disc space-y-1 pl-5 text-sm">
              <li>Reading time at 250 words a minute; read-aloud at 150.</li>
              <li>Reading level: Flesch&ndash;Kincaid grade over all {an.sentences.toLocaleString()} sentences{full ? "" : " (HathiTrust counts the sentences on each page)"}.</li>
              <li>New words in any 1,000: the share of each 1,000-word stretch that is a different word. Higher means a richer vocabulary.</li>
              <li>Rare words: used less than once per million words of modern English (wordfreq).</li>
              {an.arc && <li>Mood: {an.arc.method}.</li>}
              {an.cast && <li>People: {an.cast.method}</li>}
              {!full && <li>Scanned editions can include an introduction, notes or an index, so counts can run a little high.</li>}
              <li>
                Code: <a className="link" href={`${SITE.repo}/blob/main/scripts/${full ? "analyze_text" : "analyze_features"}.py`}>scripts/{full ? "analyze_text" : "analyze_features"}.py</a>. We store numbers and single words, never the text. Analyzed {an.generated}.
              </li>
              <li>All of it as data: <a className="link" href={`${bookHref(b)}/json`}>{b.slug}.json</a> (CC BY 4.0).</li>
            </ul>
          </Section>
        </>
      ) : (
        <Section id="numbers" title="What we know">
          <ul className="max-w-2xl list-disc space-y-1 pl-5">
            {pagesKnown && <li>About {pagesKnown.toLocaleString()} pages, so roughly {hours((pagesKnown * 275) / 250 / 60)} to read at 250 words a minute.</li>}
            {ctx.enrich?.editions && <li>{ctx.enrich.editions.toLocaleString()} editions in Open Library.</li>}
            <li>
              We measure a book from its full text when it is free to read, or from HathiTrust&rsquo;s word counts when it is in copyright. We couldn&rsquo;t match this one to either yet;
              {b.y !== null && b.y >= 2024 ? " it may be too new for HathiTrust." : " new matches are tried every time the catalog changes."}
            </li>
          </ul>
        </Section>
      )}

      <p className="mt-14">
        <Link href={bookHref(b)} className="btn-secondary">Back to {b.t}</Link>
      </p>
    </div>
  );

  function rankNote(s: string, key: Parameters<typeof analysisRank>[1], word: string) {
    const r = analysisRank(s, key);
    if (r === null) return null;
    return `${word[0].toUpperCase()}${word.slice(1)} than ${Math.round(r * 100)}% of measured books`;
  }
}

function ChapterTable({ chapters }: { chapters: NonNullable<NonNullable<Awaited<ReturnType<typeof bookContext>>["analysis"]>["chapters"]> }) {
  const max = Math.max(...chapters.map((c) => c.words));
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[32rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-fg-muted">
            <th className="py-2 pr-3 font-semibold">Chapter</th>
            <th className="py-2 pr-3 font-semibold">Length</th>
            <th className="py-2 pr-3 text-right font-semibold">Words</th>
            <th className="py-2 text-right font-semibold">Aloud</th>
          </tr>
        </thead>
        <tbody>
          {chapters.map((c) => (
            <tr key={c.n} className="border-b border-line">
              <td className="py-1.5 pr-3">
                <span className="tabular-nums text-fg-muted">{c.n}.</span> {c.title ?? c.label}
              </td>
              <td className="w-1/3 py-1.5 pr-3">
                <span className="block h-2 rounded-sm bg-accent" style={{ width: `${(c.words / max) * 100}%` }} aria-hidden />
              </td>
              <td className="py-1.5 pr-3 text-right tabular-nums">{c.words.toLocaleString()}</td>
              <td className="py-1.5 text-right tabular-nums">{c.aloud_min} min</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function WordList({ title, sub, words }: { title: string; sub: string; words: { w: string; n: number }[] }) {
  if (!words.length) return null;
  return (
    <div>
      <Heading sub={sub}>{title}</Heading>
      <p className="mt-3 leading-relaxed">
        {words.map((w, i) => (
          <span key={w.w}>
            {i > 0 && " · "}
            {w.w} <span className="text-fg-muted tabular-nums">({w.n})</span>
          </span>
        ))}
      </p>
    </div>
  );
}
