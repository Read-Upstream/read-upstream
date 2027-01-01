/**
 * Book page modules. Each module is one self-contained block of a book page with a rule for when it appears
 * (see src/lib/book-modules.ts). The book page and the module catalog (/books/modules) both render these,
 * so feedback on a module applies to every page that uses it.
 */
import Link from "next/link";
import { BookGrid, BookTile } from "@/components/BookTile";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { CastNetwork, ConsensusChart, DifficultyDots, MoodArc, SentenceBands, SettingMap, YearStrip } from "@/components/book/BookCharts";
import { ANALYSES } from "@/data/book-analysis";
import { BookMapSvg } from "@/components/book/BookMap";
import { bookMap } from "@/lib/book-map";
import { shelvesFor } from "@/lib/themes";
import { LAND_PATH } from "@/data/world-land";
import { BOOKS, bookHref, readWithKids, coverFor, LIST_COUNT_HISTOGRAM, LIST_SHORT, LISTS, yearLabel } from "@/lib/books";
import { difficultyRows, REVIEWS_ON_BOOK_PAGE, type BookContext, type CopyKind } from "@/lib/book-page";
import { ReviewList } from "@/components/book/BookReviews";
import { readLabel } from "@/lib/history";
import { SITE } from "@/lib/site";
import { foundationTopic, summaryFor } from "@/lib/book-summaries";
import { ProposeButton } from "@/components/book/ProposeButton";
import { SuggestChangeButton } from "@/components/Feedback";
import { GenreTag } from "@/components/GenreIcons";
import bookGenres from "@/data/book-genres.json";
import { IconAudiobook, IconBuy, IconEbook, IconLibrary, IconTypeset } from "@/components/Icons";
import { coverShape, foundCover } from "@/lib/covers";

export type ModuleProps = { ctx: BookContext };

export function hours(h: number) {
  return h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(h < 10 ? 1 : 0)} h`;
}
function weeks(h: number) {
  const w = Math.max(1, Math.ceil((h * 60) / 30 / 7));
  return `${w} ${w === 1 ? "week" : "weeks"}`;
}

export function statusLabel(ctx: BookContext) {
  const g = ctx.guide;
  return g ? null : "Guide coming";
}

function wordsOf(ctx: BookContext) {
  const words = ctx.analysis?.words ?? ctx.guide?.facts?.words ?? null;
  const estimated = !ctx.analysis && !!ctx.guide?.facts?.wordsEstimated;
  return { words, estimated, readHours: words ? words / 250 / 60 : null };
}

export function Heading({ children, sub }: { children: React.ReactNode; sub?: string }) {
  return (
    <>
      <h3 className="text-subheading">{children}</h3>
      {sub && <p className="mt-1 text-sm text-fg-muted">{sub}</p>}
    </>
  );
}

/* ---------- Identity ---------- */

export function HeaderModule({ ctx, titleAs = "h1" }: ModuleProps & { titleAs?: "h1" | "p" }) {
  const Title = titleAs;
  const { b, guide: g } = ctx;
  const url = `${SITE.url}${bookHref(b)}`;
  const summary = g?.summary ?? summaryFor(b.slug);
  const genre = (bookGenres as Record<string, string>)[String(b.id)];
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <Cover src={coverFor(b, "L")} title={b.t} author={b.a} credit={foundCover(b.id)?.cr} shape={coverShape(b.id)} className="w-36 shrink-0 sm:w-44" />
      <div className="min-w-0">
        {/* The book page's cover header (not PageTitle: the cover and summary sit beside it). Badges go under the
            title, never above it like an eyebrow (Jordan, 11 Dec). */}
        <Title className="serif text-title">{b.t}</Title>
        <p className="mt-1 text-base">
          {b.a}
          {b.y !== null && <span className="text-fg-muted"> · {yearLabel(b.y)}</span>}
        </p>
        {(statusLabel(ctx) || ctx.publicDomain || ctx.kids || genre) && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {genre && <GenreTag code={genre} />}
            {statusLabel(ctx) && <span className="badge">{statusLabel(ctx)}</span>}
            {ctx.publicDomain && <span className="badge">Public domain</span>}
            {ctx.kids && <span className="badge">Kids</span>}
          </div>
        )}
        {summary ? (
          <p className="mt-4 max-w-2xl text-base">{summary}</p>
        ) : (
          <p className="mt-4 max-w-2xl text-fg-muted">We haven&rsquo;t written a summary of this book yet.</p>
        )}
        <ListsLine ctx={ctx} />
        {!g && (
          <p className="mt-3 max-w-2xl text-sm text-fg-muted">
            No club guide yet, so this page has {summary ? "a short summary, " : ""}the lists and the numbers. We&rsquo;re writing a full guide
            (themes, questions, notes for kids) for every book, most-listed books first.
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/start" className="btn-primary">Start a club with this book</Link>
          <ProposeButton title={b.t} author={b.a} />
          <CopyShare url={url} secondary copyOnly />
        </div>
      </div>
    </div>
  );
}

/** Names every list the book is on, right under the summary. */
function ListsLine({ ctx }: ModuleProps) {
  const lists = ctx.lists.filter(Boolean);
  if (!lists.length) return null;
  return (
    <div className="mt-4 max-w-2xl">
      <p className="text-sm font-semibold">{lists.length === 1 ? "On this list" : `On these ${lists.length} lists`}</p>
      <ul className="mt-1 space-y-0.5">
        {lists.map((l) => {
          const topic = l!.id === "21cpf" ? foundationTopic(ctx.b.t) : null;
          return (
            <li key={l!.id}>
              {l!.url ? <a href={l!.url} className="link" rel="noopener">{l!.name}</a> : <span className="font-semibold">{l!.name}</span>}
              <span className="text-fg-muted"> · {l!.by}{topic ? ` · under “${topic}”` : ""}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function GlanceModule({ ctx }: ModuleProps) {
  const { b, analysis: an, guide: g } = ctx;
  const { words, estimated, readHours } = wordsOf(ctx);
  const glance: [string, string][] = [[`${b.l.length} of ${LISTS.length}`, "best-book lists"]];
  if (words && readHours) glance.push([`${estimated ? "~" : ""}${hours(readHours)}`, "to read at 250 words a minute"]);
  if (an) glance.push([`Grade ${an.difficulty.fk_grade.toFixed(0)}`, "reading level"]);
  if (g) glance.push([g.kids.short, "kids’ ages"]);
  return (
    <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {glance.map(([v, k]) => (
        <div key={k} className="card p-3">
          <dt className="sr-only">{k}</dt>
          <dd>
            <span className="serif block text-heading">{v}</span>
            <span className="text-sm text-fg-muted">{k}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Should we read it? ---------- */

export function WhyModule({ ctx }: ModuleProps) {
  const g = ctx.guide;
  if (!g) return null;
  return (
    <>
      <p className="max-w-2xl text-base">{g.whyNow}</p>
      <ShelvesModule ctx={ctx} />
    </>
  );
}

/** P19: theme (guide) and genre (Wikidata) chips; each links to a shelf of books sharing it once there are three. */
export function ShelvesModule({ ctx }: ModuleProps) {
  const shelves = shelvesFor(ctx.b);
  if (!shelves.length) return null;
  const themes = shelves.filter((s) => s.kind === "theme");
  const genres = shelves.filter((s) => s.kind === "genre");
  return (
    <div className="mt-5 space-y-3">
      {[["Themes", themes], ["Genres", genres]].map(([label, list]) =>
        (list as typeof shelves).length ? (
          <ul key={label as string} className="flex flex-wrap items-center gap-2" aria-label={label as string}>
            {!ctx.guide || label === "Genres" ? <li className="mr-1 text-sm text-fg-muted">{label as string}:</li> : null}
            {(list as typeof shelves).map((s) => (
              <li key={s.slug}>
                {s.hasPage ? (
                  <Link href={`/books/themes/${s.slug}`} title={`See all ${s.books.length} books`} className="tag">
                    {s.name}
                  </Link>
                ) : (
                  <span className="tag hover:border-line">{s.name}</span>
                )}
              </li>
            ))}
          </ul>
        ) : null,
      )}
    </div>
  );
}

export function CampsModule({ ctx }: ModuleProps) {
  const on = ctx.camps.filter((c) => c.on.length > 0);
  return (
    <div>
      <Heading>Who recommends it</Heading>
      <ul className="mt-3 space-y-3">
        {ctx.camps.map((c) => (
          <li key={c.id} className={c.on.length ? "" : "text-fg-muted"}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{c.name}</span>
              <span className="text-sm">{c.on.length} of {c.lists.length}</span>
            </div>
            <div className="mt-1 flex gap-0.5" aria-hidden="true">
              {c.lists.map((id, i) => (
                <span key={id} className={`h-2 flex-1 rounded-sm ${i < c.on.length ? "bg-accent" : "bg-line"}`} />
              ))}
            </div>
            {c.on.length > 0 && <p className="mt-1 text-sm text-fg-muted">{c.on.map((id) => LIST_SHORT[id] ?? id).join(" · ")}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-fg-muted">
        {on.length >= 3
          ? `Praised by ${on.length} different kinds of judges, which usually means a book works for many kinds of readers.`
          : on.length === 2
            ? "Praised by two kinds of judges."
            : "So far, one kind of judge recommends it."}
      </p>
    </div>
  );
}

export function ConsensusModule({ ctx }: ModuleProps) {
  return (
    <div>
      <Heading>Among all the books</Heading>
      <div className="mt-3">
        <ConsensusChart histogram={LIST_COUNT_HISTOGRAM} mine={ctx.b.l.length} />
      </div>
    </div>
  );
}

export function consensusIntro(ctx: BookContext) {
  const topPct = Math.max(1, Math.round((1 - ctx.percentile) * 100));
  const n = ctx.b.l.length;
  const on = `On ${n} of the ${LISTS.length} lists Read Upstream tracks.`;
  // Most books are on a single list, so a percentile only means something from two lists up.
  return n >= 2 ? `${on} That puts it in the top ${topPct}% of ${BOOKS.length.toLocaleString()} books.` : `${on} Most of the ${BOOKS.length.toLocaleString()} books we track are on just one.`;
}

export function SimilarModule({ ctx }: ModuleProps) {
  if (!ctx.similar.length) return null;
  return (
    <div>
      <Heading>Often listed with</Heading>
      <BookGrid className="mt-4">
        {ctx.similar.map(({ book: o, shared }) => (
          <BookTile
            key={o.id}
            href={bookHref(o)}
            cover={<Cover src={coverFor(o)} title={o.t} author={o.a} className="w-full" />}
            title={o.t}
            lines={[o.a, `Both on ${shared.slice(0, 2).map((id) => LIST_SHORT[id] ?? id).join(" and ")}${shared.length > 2 ? ` +${shared.length - 2}` : ""}`]}
          />
        ))}
      </BookGrid>
    </div>
  );
}

export function AuthorShelfModule({ ctx }: ModuleProps) {
  if (!ctx.byAuthor.length) return null;
  return (
    <div>
      <Heading sub={`Other books by ${ctx.b.a} on our lists.`}>Also by this author</Heading>
      <BookGrid className="mt-4">
        {ctx.byAuthor.map((o) => (
          <BookTile
            key={o.id}
            href={bookHref(o)}
            cover={<Cover src={coverFor(o)} title={o.t} author={o.a} className="w-full" />}
            title={o.t}
            lines={[`${yearLabel(o.y)} · ${o.l.length} ${o.l.length === 1 ? "list" : "lists"}`]}
          />
        ))}
      </BookGrid>
    </div>
  );
}

/** P20: where the book sits on the map of all books linked by shared lists. */
export function BookMapModule({ ctx }: ModuleProps) {
  if (ctx.b.l.length < 2) return null;
  const g = bookMap();
  if (!g.byId.has(ctx.b.id)) return null;
  return (
    <div>
      <Heading sub="Every dot is a book on two or more of our lists. Lines join books that are often listed together. Select a dot or use the list below the map to open a book.">
        Where it sits on the map of books
      </Heading>
      <div className="mt-4"><BookMapSvg g={g} focus={ctx.b.id} /></div>
      <Link href="/books/map" className="mt-3 inline-block link text-sm">See the whole map</Link>
    </div>
  );
}

/* ---------- Is it right for us? ---------- */

export function FitModule({ ctx }: ModuleProps) {
  const { analysis: an, guide: g } = ctx;
  const { estimated, readHours } = wordsOf(ctx);
  const rows: [string, string | null][] = [
    ["Length", an
      ? an.chapters?.length
        ? `${an.words.toLocaleString()} words in ${an.chapters.length} chapters`
        : `About ${an.words.toLocaleString()} words${an.pages ? ` on ${an.pages.toLocaleString()} pages` : ""}`
      : g?.facts
        ? `${g.facts.pages} pages (${g.facts.edition}), ${g.facts.chapters} chapters${g.facts.parts ? `. ${g.facts.parts}` : ""}`
        : ctx.enrich?.pages
          ? `About ${ctx.enrich.pages.toLocaleString()} pages (typical of ${ctx.enrich.editions ? `${ctx.enrich.editions.toLocaleString()} editions` : "its editions"} in Open Library)`
          : null],
    ["Reading time", readHours ? `${estimated ? "About " : ""}${hours(readHours)} at 250 words a minute, or ${weeks(readHours)} at 30 minutes a day` : null],
    ["Read aloud", an ? `${hours(an.hours_aloud)} at 150 words a minute` : null],
    ["Published", ctx.b.y !== null ? yearLabel(ctx.b.y) : null],
    ["Setting", g ? `${g.setting.place}. ${g.setting.time}.` : ctx.enrich?.setting?.length ? ctx.enrich.setting.map((p) => p.name).join(", ") : null],
    ["For kids", g ? `${g.kids.ages}. ${g.kids.mode}` : null],
  ];
  return (
    <div>
    <Heading>The facts</Heading>
    <dl className="mt-3">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
          <dt className="font-semibold">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
    </div>
  );
}

export function KidsNotesModule({ ctx }: ModuleProps) {
  const g = ctx.guide;
  if (!g || !g.kids.notes.length) return null;
  return (
    <div className="card p-5">
      <h3 className="text-subheading">Before you read it with kids</h3>
      <ul className="mt-3 list-fish space-y-2">
        {g.kids.notes.map((n) => <li key={n}>{n}</li>)}
      </ul>
    </div>
  );
}

export function DifficultyModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  if (!an) return null;
  return (
    <div>
      <Heading>How hard is the prose?</Heading>
      <p className="mt-2 max-w-2xl text-fg-muted">
        {an.difficulty.words_per_sentence.toFixed(0)} words per sentence on average,{" "}
        {an.dialogue_share !== null ? `${Math.round(an.dialogue_share * 100)}% of the book in dialogue, ` : ""}and{" "}
        {(an.vocabulary.rare_share * 100).toFixed(1)}% of words rare in today&rsquo;s English.
      </p>
      <div className="mt-4">
        <DifficultyDots rows={difficultyRows(ctx.b.slug, ctx.b.t)} />
      </div>
    </div>
  );
}

/** P8: the opening sentence, public domain texts only. */
export function FirstLineModule({ ctx }: ModuleProps) {
  const line = ctx.analysis?.first_line;
  if (!line || !ctx.publicDomain) return null;
  return (
    <figure className="max-w-2xl">
      <Heading>How it opens</Heading>
      <blockquote className="serif mt-3 border-l-2 border-accent pl-4 text-subheading leading-relaxed">{line}</blockquote>
      <figcaption className="mt-2 text-sm text-fg-muted">The first sentence, from the public domain text.</figcaption>
    </figure>
  );
}

/** The analyzed book whose sentence lengths differ most from this one, to compare against. */
function sentenceFoil(slug: string, mine: number[]) {
  let best: { label: string; hist: number[]; d: number } | null = null;
  for (const a of Object.values(ANALYSES)) {
    if (a.slug === slug || !a.sentence_hist) continue;
    const d = a.sentence_hist.reduce((s, v, i) => s + Math.abs(v - mine[i]), 0);
    if (!best || d > best.d) best = { label: a.label ?? a.source.title, hist: a.sentence_hist, d };
  }
  return best;
}

/** P7: the spread of sentence lengths against the most different analyzed book. */
export function SentenceModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  const mine = an?.sentence_hist;
  if (!an || !mine) return null;
  const foil = sentenceFoil(an.slug, mine);
  if (!foil) return null;
  const short = mine[0] + mine[1];
  return (
    <div>
      <Heading sub={`${Math.round(short * 100)}% of its sentences are 10 words or fewer; half are ${an.difficulty.median_sentence ?? "?"} words or fewer.`}>Sentence fingerprint</Heading>
      <div className="mt-4"><SentenceBands mine={mine} other={foil.hist} otherLabel={foil.label} /></div>
    </div>
  );
}

/* ---------- The book in its world ---------- */

const YEARS = BOOKS.map((x) => x.y).filter((y): y is number => typeof y === "number");

/** P2: when it was written, among all the books, and when the story is set (Wikidata) when known. */
export function TimelineModule({ ctx }: ModuleProps) {
  const y = ctx.b.y;
  if (y === null || y === undefined) return null;
  const older = YEARS.filter((x) => x < y).length;
  const age = new Date().getUTCFullYear() - y;
  const e = ctx.enrich;
  return (
    <div>
      <Heading sub={`Written about ${age.toLocaleString()} years ago. ${Math.round((older / YEARS.length) * 100)}% of the books on our lists are older.${e?.storyPeriod && !e.storyYears ? ` Set in: ${e.storyPeriod}.` : ""}`}>
        When it was written
      </Heading>
      <div className="mt-4"><YearStrip years={YEARS} mine={y} story={e?.storyYears} /></div>
    </div>
  );
}

/** P1: where the story takes place, from Wikidata's narrative locations. */
export function SettingMapModule({ ctx }: ModuleProps) {
  const places = (ctx.enrich?.setting ?? []).filter((p): p is typeof p & { lat: number; lon: number } => p.lat !== undefined && p.lon !== undefined);
  if (!places.length) return null;
  return (
    <div>
      <Heading sub={ctx.guide ? `${ctx.guide.setting.place}. ${ctx.guide.setting.time}.` : undefined}>Where it happens</Heading>
      <div className="mt-4 max-w-2xl"><SettingMap places={places.slice(0, 6)} land={LAND_PATH} /></div>
    </div>
  );
}

const wd = (q: string) => `https://www.wikidata.org/wiki/${q}`;

/** P4: prizes and honors (Wikidata), or the guide's list when Wikidata has none. */
export function AwardsModule({ ctx }: ModuleProps) {
  const awards = ctx.enrich?.awards ?? [];
  const fallback = !awards.length ? ctx.guide?.awards ?? [] : [];
  if (!awards.length && !fallback.length) return null;
  return (
    <div>
      <Heading>Awards and honors</Heading>
      <ul className="mt-3">
        {awards.map((a) => (
          <li key={a.q} className="flex items-baseline justify-between gap-3 py-2">
            <a href={wd(a.q)} className="link" rel="noopener">{a.name}</a>
            {a.year && <span className="text-sm tabular-nums text-fg-muted">{a.year}</span>}
          </li>
        ))}
        {fallback.map((a) => <li key={a} className="py-2">{a}</li>)}
      </ul>
    </div>
  );
}

/** P5: films, series and stage versions, for a watch-after night. */
export function AdaptationsModule({ ctx }: ModuleProps) {
  const ads = ctx.enrich?.adaptations ?? [];
  if (!ads.length) return null;
  return (
    <div>
      <Heading sub="For a watch-after night. Compare notes on what the adaptation kept and what it cut.">On screen and stage</Heading>
      <ul className="mt-3 grid gap-x-6 sm:grid-cols-2">
        {ads.slice(0, 12).map((a) => (
          <li key={a.q} className="flex items-baseline justify-between gap-3 py-2">
            <a href={wd(a.q)} className="link" rel="noopener">{a.title}</a>
            <span className="shrink-0 text-sm text-fg-muted">{a.kind}{a.year ? ` · ${a.year}` : ""}</span>
          </li>
        ))}
      </ul>
      {ads.length > 12 && <p className="mt-2 text-sm text-fg-muted">And {ads.length - 12} more on Wikidata.</p>}
    </div>
  );
}

/* ---------- Discussion questions ---------- */

export const QUESTIONS_NOTE = "For one meeting on the finished book. They talk about the whole story, ending included.";

/** On book pages the section itself is titled "Discussion questions", so the module drops its own heading there. */
export function QuestionsModule({ ctx, titled = true }: ModuleProps & { titled?: boolean }) {
  const g = ctx.guide;
  if (!g) return null;
  return (
    <div>
      {titled && <Heading sub={QUESTIONS_NOTE}>Discussion questions</Heading>}
      <div className={`${titled ? "mt-4 " : ""}grid items-start gap-4 md:grid-cols-2`}>
        {g.discussion.map((grp) => (
          <section key={grp.title} className="card p-5">
            <h4 className="serif text-subheading">{grp.title}</h4>
            <ul className="mt-3 list-fish space-y-2">
              {grp.questions.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

/** P14: shortlist this book against others and send the club a vote link. */
export function ChooseModule({ ctx }: ModuleProps) {
  return (
    <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 className="text-subheading">Help us choose</h3>
        <p className="mt-1 text-fg-muted">Weighing this against other books? Put up to four side by side and send your club one link to vote.</p>
      </div>
      <Link href={`/books/choose?b=${ctx.b.slug}`} className="btn-secondary shrink-0">Compare and vote</Link>
    </div>
  );
}

/** P12: questions real clubs wrote on their meeting records for this book. */
export function ClubQuestionsModule({ ctx }: ModuleProps) {
  const withQs = ctx.clubs.filter((c) => c.questions.length);
  if (!withQs.length) return null;
  return (
    <div>
      <Heading sub="From the meeting records of clubs on Read Upstream that read it.">Questions clubs asked</Heading>
      <ul className="mt-4 space-y-4">
        {withQs.slice(0, 4).map((c, i) => (
          <li key={i} className="card p-5">
            <p className="text-sm text-fg-muted">
              {c.href ? <Link href={c.href} className="link">{c.club}</Link> : c.club}{c.place ? ` · ${c.place}` : ""} · Read {readLabel(c)}
            </p>
            <ul className="mt-2 list-fish space-y-1">{c.questions.slice(0, 6).map((q) => <li key={q}>{q}</li>)}</ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function MarathonModule({ ctx }: ModuleProps) {
  if (!ctx.marathon) return null;
  return (
    <p>
      Want to read it aloud in one sitting?{" "}
      <Link href={`/read-a-thons/${ctx.marathon.id}`} className="link">Plan a read-a-thon</Link>.
    </p>
  );
}

/* ---------- Inside the book ---------- */

export function MoodArcModule({ ctx, open = false }: ModuleProps & { open?: boolean }) {
  const arc = ctx.analysis?.arc;
  if (!arc) return null;
  return (
    <details className="disclosure" open={open}>
      <summary>The mood of the story, first page to last (spoilers)</summary>
      <div className="mt-4">
        <MoodArc points={arc.points} marks={arc.chapter_marks} byPage={ctx.analysis?.method === "word-counts"} />
      </div>
    </details>
  );
}

function ordinalTenth(n: number | null) {
  return n ? ["1st", "2nd", "3rd"][n - 1] ?? `${n}th` : "?";
}

export function CastModule({ ctx }: ModuleProps) {
  const cast = ctx.analysis?.cast;
  if (!cast || cast.nodes.length < 3) return null;
  return (
    <div>
      <Heading>Who&rsquo;s who</Heading>
      <div className="mt-4 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <CastNetwork nodes={cast.nodes} edges={cast.edges} unit={cast.slices ? "pages" : "paragraphs"} />
        <table className="w-full self-start text-sm">
          <caption className="sr-only">Characters by how often they are named</caption>
          <thead>
            <tr /* section-edge */ className="border-b border-line text-left text-fg-muted">
              <th className="py-2 font-semibold">Character</th>
              <th className="py-2 text-right font-semibold">Named</th>
              <th className="py-2 text-right font-semibold">First in</th>
            </tr>
          </thead>
          <tbody>
            {cast.nodes.map((n) => (
              <tr key={n.id}>
                <td className="py-1.5">{n.id}</td>
                <td className="py-1.5 text-right tabular-nums">{n.mentions}</td>
                <td className="py-1.5 text-right tabular-nums">{cast.slices ? `${ordinalTenth(n.first_chapter)} tenth` : `ch. ${n.first_chapter}`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {(ctx.analysis?.auto || cast.slices) && (
        <p className="mt-3 text-sm text-fg-muted">Names found automatically, so a place can slip in. {cast.slices ? "Linked when named on the same page." : "Linked when named in the same paragraph."}</p>
      )}
      {ctx.b.slug === "the-great-gatsby" && (
        <p className="mt-3 text-sm text-fg-muted">Nick tells the story, so he is mostly &ldquo;I&rdquo; and looks smaller here than he is.</p>
      )}
    </div>
  );
}

export function WordsModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  if (!an) return null;
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <Heading sub="Used far more here than in everyday English.">Words that set it apart</Heading>
        <p className="mt-3 leading-relaxed">{an.vocabulary.distinctive.slice(0, 18).map((w) => w.w).join(" · ")}</p>
      </div>
      <div>
        <Heading sub="Less common words that come up several times. Handy for younger readers.">Words to know</Heading>
        <p className="mt-3 leading-relaxed">{an.vocabulary.words_to_know.slice(0, 18).map((w) => w.w).join(" · ")}</p>
        <VocabSheetLink ctx={ctx} />
      </div>
    </div>
  );
}

/** P11: link to the printable words-to-know sheet (kids books with text analysis). */
export function VocabSheetLink({ ctx }: ModuleProps) {
  if (!ctx.analysis || !readWithKids(ctx.b)) return null;
  return (
    <Link href={`${bookHref(ctx.b)}/vocabulary`} className="mt-4 btn-secondary btn-sm">Printable vocabulary sheet</Link>
  );
}

/** Which characters appear in which chapters: a small heatmap from the same name counts as the cast network. */
export function PresenceModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  const nodes = an?.cast?.nodes.slice(0, 10);
  const slices = an?.cast?.slices;
  const chapters = an?.chapters?.length ? an.chapters : slices ? Array.from({ length: slices }, (_, i) => ({ n: i + 1 })) : null;
  if (!nodes || nodes.length < 3 || !chapters) return null;
  const unit = slices && !an?.chapters?.length ? "tenth of the book" : "chapter";
  const max = Math.max(...nodes.flatMap((n) => n.by_chapter));
  const cell = Math.max(10, Math.min(22, Math.floor(560 / chapters.length)));
  const L = 120;
  const W = L + chapters.length * cell;
  const H = nodes.length * 20 + 24;
  return (
    <div>
      <Heading sub={`Darker squares: named more often in that ${unit === "chapter" ? "chapter" : "part"}. Spoils who comes and goes.`}>Who appears when</Heading>
      <figure className="mt-4 relative overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label="Character presence by chapter">
          {nodes.map((n, r) => (
            <g key={n.id}>
              <text x={L - 8} y={r * 20 + 14} textAnchor="end" fontSize="12" fill="var(--fg)">{n.id}</text>
              {n.by_chapter.map((v, c) => (
                <rect
                  key={c}
                  x={L + c * cell + 1}
                  y={r * 20 + 2}
                  width={cell - 2}
                  height={16}
                  rx={2}
                  fill={v ? "var(--accent)" : "var(--line)"}
                  opacity={v ? 0.2 + 0.8 * Math.sqrt(v / max) : 0.5}
                >
                  <title>{`${n.id}, ${unit} ${c + 1}: named ${v} times`}</title>
                </rect>
              ))}
            </g>
          ))}
          {chapters.map((ch, c) =>
            chapters.length <= 12 || c === 0 || (c + 1) % 5 === 0 ? (
              <text key={ch.n} x={L + c * cell + cell / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{ch.n}</text>
            ) : null,
          )}
        </svg>
        <figcaption className="text-xs text-fg-muted">Rows: the ten most-named characters. Columns: {unit === "chapter" ? "chapters" : "tenths of the book"}.</figcaption>
      </figure>
    </div>
  );
}

/* ---------- Clubs and copies ---------- */

export function ClubsModule({ ctx }: ModuleProps) {
  const clubs = ctx.clubs;
  const reviews = ctx.reviews ?? [];
  const rated = clubs.filter((c) => c.rating !== null);
  const avg = rated.length ? rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length : null;
  if (!clubs.length) {
    return (
      <div className="card p-5">
        <p>No club on Read Upstream has read this one yet.</p>
        <p className="mt-1 text-fg-muted">When a club does, its members&rsquo; reviews and ratings show up here for every club deciding after it.</p>
        <Link href="/start" className="mt-4 btn-secondary btn-sm">Start a club</Link>
      </div>
    );
  }
  // Each club once, with when it last read the book (clubs come newest first): "Dad Book Club in November 2026".
  const readBy = clubs.filter((c, i) => clubs.findIndex((x) => x.club === c.club) === i).map((c) => `${c.club} in ${readLabel(c)}`);
  const listAnd = (xs: string[]) => (xs.length < 3 ? xs.join(" and ") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
  return (
    <>
      {avg !== null && (
        <p className="flex items-center gap-3">
          <Stars value={Math.round(avg)} label={`${avg.toFixed(1)} out of 5`} />
          <span>{avg.toFixed(1)} average from {rated.length} {rated.length === 1 ? "club" : "clubs"}</span>
        </p>
      )}
      {reviews.length > 0 ? (
        <div className="mt-4">
          <ReviewList reviews={reviews.slice(0, REVIEWS_ON_BOOK_PAGE)} />
          {reviews.length > REVIEWS_ON_BOOK_PAGE && (
            <Link href={`${bookHref(ctx.b)}/reviews`} className="btn-secondary mt-4">
              See all {reviews.length} reviews and ratings
            </Link>
          )}
        </div>
      ) : (
        <p className="mt-3 text-fg-muted">
          Read by {listAnd(readBy)}. No member has shared a review or rating for everyone yet.
        </p>
      )}
    </>
  );
}

const COPY_ICONS: Record<CopyKind, typeof IconLibrary> = {
  ebook: IconEbook,
  typeset: IconTypeset,
  audiobook: IconAudiobook,
  library: IconLibrary,
  buy: IconBuy,
};

export function CopiesModule({ ctx }: ModuleProps) {
  const { copies } = ctx;
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...copies.free, copies.library, ...(copies.buy ? [copies.buy] : [])].map((c) => {
          const Icon = COPY_ICONS[c.kind];
          return (
            <li key={c.label}>
              <a href={c.href} className="card-link flex h-full items-center gap-4 p-4" rel="noopener" target="_blank">
                <Icon className="size-12 shrink-0" />
                <span>
                  <span className="font-semibold">{c.label}</span>
                  <span className="mt-1 block text-sm text-fg-muted">{c.note}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
      {ctx.publicDomain && (
        <p className="mt-3 text-sm text-fg-muted">Translations and modern editions may still be in copyright; this book&rsquo;s original text is free to read.</p>
      )}
    </>
  );
}

export function AboutModule({ ctx }: ModuleProps) {
  const { b, analysis: an, guide: g } = ctx;
  const status = statusLabel(ctx);
  const url = `${SITE.url}${bookHref(b)}`;
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <Heading>Status</Heading>
        <p className="mt-2">
          {status && <><span className="badge">{status}</span>{" "}</>}
          {g && <>Checked against the sources below. Spot a mistake? <SuggestChangeButton /> and we&rsquo;ll fix it, with credit to you in the changelog.</>}
          {!g && <>No club guide yet; the lists and numbers are built automatically. A full guide is on the way. Spot a mistake? <SuggestChangeButton />.</>}
        </p>
        {g && <p className="mt-2 text-sm text-fg-muted">Version {g.version} · updated {g.updated}</p>}


        {(an || g) && (
          <>
            <h3 className="mt-6 text-subheading">Sources consulted</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {an && (
                <li>
                  <a href={an.source.url} className="link" rel="noopener">{an.source.title}</a>
                  <span className="text-fg-muted"> · {an.source.name}, analyzed {an.generated}</span>
                </li>
              )}
              {g?.sources.filter((s) => s.url !== an?.source.url).map((s) => (
                <li key={s.url}><a href={s.url} className="link" rel="noopener">{s.label}</a><span className="text-fg-muted"> · {s.by}</span></li>
              ))}
              {g?.further.map((s) => (
                <li key={s.url}><a href={s.url} className="link" rel="noopener">{s.label}</a><span className="text-fg-muted"> · {s.by} (further reading)</span></li>
              ))}
            </ul>
          </>
        )}
      </div>
      <div>
        {an && (
          <>
            <h3 className="text-subheading">How we measured</h3>
            <ul className="mt-2 list-fish space-y-1 text-sm">
              <li>Reading time at 250 words a minute; read-aloud at 150.</li>
              <li>Reading level: Flesch&ndash;Kincaid grade over all {an.sentences.toLocaleString()} sentences.</li>
              <li>Rare words: share of words used less than once per million words of modern English (wordfreq).</li>
              {an.arc && <li>Mood: {an.arc.method}.</li>}
              {an.cast && <li>Characters: {an.cast.method}</li>}
              {an.method === "word-counts" && <li>Source: HathiTrust&rsquo;s per-page word counts for a scanned edition. We never see the text.</li>}
              <li>Code: <a className="link" href={`${SITE.repo}/blob/main/scripts/${an.method === "word-counts" ? "analyze_features" : "analyze_text"}.py`}>scripts/{an.method === "word-counts" ? "analyze_features" : "analyze_text"}.py</a>. We store numbers, never the text.</li>
            </ul>
          </>
        )}
        {g && (
          <>
            <h3 className="mt-6 text-subheading">Credits</h3>
            <ul className="mt-2 space-y-1 text-sm">{g.credits.map((c) => <li key={c}>{c}</li>)}</ul>
            <h3 className="mt-6 text-subheading">Changelog</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {[...g.changelog].reverse().map((c) => <li key={c.version}><span className="font-semibold">{c.version}</span> · {c.date} · {c.note}</li>)}
            </ul>
          </>
        )}
      </div>
      <p className="text-xs text-fg-muted md:col-span-2">
        <span className="font-semibold">Cite this page:</span> Read Upstream. &ldquo;{b.t}: for book clubs.&rdquo;{g ? ` Version ${g.version}.` : ""}{" "}
        {new Date().getUTCFullYear()}. {url}. CC BY 4.0. <a href={`${bookHref(b)}/json`} className="link">Download this page as JSON</a>.
      </p>
    </div>
  );
}
