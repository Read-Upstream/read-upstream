/**
 * Book page modules. Each module is one self-contained block of a book page with a rule for when it appears
 * (see src/lib/book-modules.ts). The book page and the module catalog (/books/modules) both render these,
 * so feedback on a module applies to every page that uses it.
 */
import Link from "next/link";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { ChapterPlan } from "@/components/book/ChapterPlan";
import { CastNetwork, ConsensusChart, DifficultyDots, MoodArc } from "@/components/book/BookCharts";
import { BOOKS, bookHref, coverFor, LIST_COUNT_HISTOGRAM, LIST_SHORT, LISTS, yearLabel } from "@/lib/books";
import { difficultyRows, type BookContext } from "@/lib/book-page";
import { SITE } from "@/lib/site";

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
  return g ? (g.status === "reviewed" ? "Reviewed guide" : "Draft guide") : "Data only";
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
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
      <Cover src={coverFor(b, "L")} title={b.t} author={b.a} className="w-36 shrink-0 text-xs sm:w-44" />
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <span className="badge">{statusLabel(ctx)}</span>
          {ctx.publicDomain && <span className="badge">Public domain</span>}
          {ctx.kids && <span className="badge">Kids</span>}
        </div>
        <Title className="mt-3 serif text-title">{b.t}</Title>
        <p className="mt-1 text-lg">
          {b.a}
          {b.y !== null && <span className="text-fg-muted"> · {yearLabel(b.y)}</span>}
        </p>
        {g && <p className="mt-4 max-w-2xl text-lg">{g.summary}</p>}
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/start" className="btn-primary">Start a club with this book</Link>
          <CopyShare url={url} title={b.t} text={`${b.t} for our book club?`} shareLabel="Send to my club" copyLabel="Copy link" secondary />
        </div>
      </div>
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
      <p className="max-w-2xl text-lg">{g.whyNow}</p>
      <ul className="mt-5 flex flex-wrap gap-2" aria-label="Themes">
        {g.themes.map((t) => (
          <li key={t} className="rounded-md border border-line px-3 py-1 text-sm">{t}</li>
        ))}
      </ul>
    </>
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
  return `On ${ctx.b.l.length} of the ${LISTS.length} lists Read Upstream tracks. That puts it in the top ${topPct}% of ${BOOKS.length.toLocaleString()} books.`;
}

export function SimilarModule({ ctx }: ModuleProps) {
  if (!ctx.similar.length) return null;
  return (
    <div>
      <Heading>Often listed with</Heading>
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {ctx.similar.map(({ book: o, shared }) => (
          <li key={o.id}>
            <Link href={bookHref(o)} className="group block">
              <Cover src={coverFor(o)} title={o.t} author={o.a} className="w-full text-[9px]" />
              <span className="mt-2 block text-sm font-semibold group-hover:underline">{o.t}</span>
              <span className="block text-xs text-fg-muted">{o.a}</span>
              <span className="mt-1 block text-xs text-fg-muted">
                Both on {shared.slice(0, 2).map((id) => LIST_SHORT[id] ?? id).join(" and ")}
                {shared.length > 2 ? ` +${shared.length - 2}` : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AuthorShelfModule({ ctx }: ModuleProps) {
  if (!ctx.byAuthor.length) return null;
  return (
    <div>
      <Heading sub={`Other books by ${ctx.b.a} on our lists.`}>Also by this author</Heading>
      <ul className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {ctx.byAuthor.map((o) => (
          <li key={o.id}>
            <Link href={bookHref(o)} className="group block">
              <Cover src={coverFor(o)} title={o.t} author={o.a} className="w-full text-[9px]" />
              <span className="mt-2 block text-sm font-semibold group-hover:underline">{o.t}</span>
              <span className="block text-xs text-fg-muted">{yearLabel(o.y)} · {o.l.length} {o.l.length === 1 ? "list" : "lists"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Is it right for us? ---------- */

export function FitModule({ ctx }: ModuleProps) {
  const { analysis: an, guide: g } = ctx;
  const { estimated, readHours } = wordsOf(ctx);
  const rows: [string, string | null][] = [
    ["Length", an
      ? `${an.words.toLocaleString()} words in ${an.chapters?.length ?? "?"} chapters`
      : g?.facts
        ? `${g.facts.pages} pages (${g.facts.edition}), ${g.facts.chapters} chapters${g.facts.parts ? `. ${g.facts.parts}` : ""}`
        : null],
    ["Reading time", readHours ? `${estimated ? "About " : ""}${hours(readHours)} at 250 words a minute, or ${weeks(readHours)} at 30 minutes a day` : null],
    ["Read aloud", an ? `${hours(an.hours_aloud)} at 150 words a minute` : null],
    ["Published", ctx.b.y !== null ? yearLabel(ctx.b.y) : null],
    ["Setting", g ? `${g.setting.place}. ${g.setting.time}.` : null],
    ["Awards", g?.awards?.join(" · ") ?? null],
    ["For kids", g ? `${g.kids.ages}. ${g.kids.mode}` : null],
  ];
  return (
    <dl className="divide-y divide-line border-y border-line">
      {rows.filter(([, v]) => v).map(([k, v]) => (
        <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
          <dt className="font-semibold">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function KidsNotesModule({ ctx }: ModuleProps) {
  const g = ctx.guide;
  if (!g || !g.kids.notes.length) return null;
  return (
    <div className="card p-5">
      <h3 className="text-subheading">Before you read it with kids</h3>
      <ul className="mt-3 list-disc space-y-2 pl-5">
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
        {an.difficulty.words_per_sentence.toFixed(0)} words per sentence on average, {Math.round(an.dialogue_share * 100)}% of the book in dialogue, and{" "}
        {(an.vocabulary.rare_share * 100).toFixed(1)}% of words rare in today&rsquo;s English.
      </p>
      <div className="mt-4">
        <DifficultyDots rows={difficultyRows(ctx.b.slug, ctx.b.t)} />
      </div>
    </div>
  );
}

/* ---------- How to run it ---------- */

export function MeetingPlanModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  if (!an?.chapters || !an.meeting_splits) return null;
  return <ChapterPlan chapters={an.chapters} splits={an.meeting_splits} initial={ctx.guide?.meetings.length ?? 3} />;
}

export function QuestionsModule({ ctx }: ModuleProps) {
  const g = ctx.guide;
  if (!g) return null;
  return (
    <div>
      <Heading sub={`Grouped for a ${g.meetings.length}-meeting plan. Later questions give away the story.`}>Discussion questions</Heading>
      <ol className="mt-4 grid gap-4 md:grid-cols-2">
        {g.meetings.map((m, i) => (
          <li key={m.chapters} className="card p-5">
            <p className="eyebrow">Meeting {i + 1} · {m.chapters}</p>
            <h4 className="mt-1 serif text-subheading">{m.title}</h4>
            <ul className="mt-3 list-disc space-y-2 pl-5">
              {m.questions.map((q) => <li key={q}>{q}</li>)}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function MarathonModule({ ctx }: ModuleProps) {
  if (!ctx.marathon) return null;
  return (
    <p>
      Want to read it aloud in one sitting?{" "}
      <Link href={`/marathons/${ctx.marathon.id}`} className="link">Plan a read-aloud marathon</Link>.
    </p>
  );
}

/* ---------- Inside the book ---------- */

export function MoodArcModule({ ctx, open = false }: ModuleProps & { open?: boolean }) {
  const arc = ctx.analysis?.arc;
  if (!arc) return null;
  return (
    <details className="card p-5" open={open}>
      <summary className="cursor-pointer font-semibold">The mood of the story, first page to last (spoilers)</summary>
      <div className="mt-4">
        <MoodArc points={arc.points} marks={arc.chapter_marks} />
      </div>
    </details>
  );
}

export function CastModule({ ctx }: ModuleProps) {
  const cast = ctx.analysis?.cast;
  if (!cast || cast.nodes.length < 3) return null;
  return (
    <div>
      <Heading>Who&rsquo;s who</Heading>
      <div className="mt-4 grid gap-8 lg:grid-cols-[3fr_2fr]">
        <CastNetwork nodes={cast.nodes} edges={cast.edges} />
        <table className="w-full self-start text-sm">
          <caption className="sr-only">Characters by how often they are named</caption>
          <thead>
            <tr className="border-b border-line text-left text-fg-muted">
              <th className="py-2 font-semibold">Character</th>
              <th className="py-2 text-right font-semibold">Named</th>
              <th className="py-2 text-right font-semibold">First in</th>
            </tr>
          </thead>
          <tbody>
            {cast.nodes.map((n) => (
              <tr key={n.id} className="border-b border-line">
                <td className="py-1.5">{n.id}</td>
                <td className="py-1.5 text-right tabular-nums">{n.mentions}</td>
                <td className="py-1.5 text-right tabular-nums">ch. {n.first_chapter}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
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
      </div>
    </div>
  );
}

/** Which characters appear in which chapters: a small heatmap from the same name counts as the cast network. */
export function PresenceModule({ ctx }: ModuleProps) {
  const an = ctx.analysis;
  const nodes = an?.cast?.nodes.slice(0, 10);
  const chapters = an?.chapters;
  if (!nodes || nodes.length < 3 || !chapters) return null;
  const max = Math.max(...nodes.flatMap((n) => n.by_chapter));
  const cell = Math.max(10, Math.min(22, Math.floor(560 / chapters.length)));
  const L = 120;
  const W = L + chapters.length * cell;
  const H = nodes.length * 20 + 24;
  return (
    <div>
      <Heading sub="Darker squares: named more often in that chapter. Spoils who comes and goes.">Who appears when</Heading>
      <figure className="mt-4 overflow-x-auto">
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
                  <title>{`${n.id}, chapter ${c + 1}: named ${v} times`}</title>
                </rect>
              ))}
            </g>
          ))}
          {chapters.map((ch, c) =>
            c === 0 || (c + 1) % 5 === 0 ? (
              <text key={ch.n} x={L + c * cell + cell / 2} y={H - 4} textAnchor="middle" fontSize="11" fill="var(--fg-muted)">{ch.n}</text>
            ) : null,
          )}
        </svg>
        <figcaption className="text-xs text-fg-muted">Rows: the ten most-named characters. Columns: chapters.</figcaption>
      </figure>
    </div>
  );
}

/* ---------- Clubs and copies ---------- */

export function ClubsModule({ ctx }: ModuleProps) {
  const clubs = ctx.clubs;
  const rated = clubs.filter((c) => c.rating !== null);
  const avg = rated.length ? rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length : null;
  if (!clubs.length) {
    return (
      <div className="card p-5">
        <p>No club on Read Upstream has read this one yet.</p>
        <p className="mt-1 text-fg-muted">When a club does, its rating and questions show up here for every club deciding after it.</p>
        <Link href="/start" className="mt-4 btn-secondary btn-sm">Start a club</Link>
      </div>
    );
  }
  return (
    <>
      {avg !== null && (
        <p className="flex items-center gap-3">
          <Stars value={Math.round(avg)} label={`${avg.toFixed(1)} out of 5`} />
          <span>{avg.toFixed(1)} average from {rated.length} {rated.length === 1 ? "club" : "clubs"}</span>
        </p>
      )}
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {clubs.map((c, i) => (
          <li key={i} className="flex flex-wrap items-baseline justify-between gap-3 py-3">
            <span>
              {c.href ? <Link href={c.href} className="link">{c.club}</Link> : <span className="font-semibold">{c.club}</span>}
              {c.place && <span className="text-fg-muted"> · {c.place}</span>}
              <span className="text-fg-muted"> · {c.year}</span>
            </span>
            {c.rating !== null && <Stars value={Math.round(c.rating)} size={16} label={`${c.rating} out of 5`} />}
          </li>
        ))}
      </ul>
    </>
  );
}

export function CopiesModule({ ctx }: ModuleProps) {
  const { copies } = ctx;
  return (
    <>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...copies.free, copies.library, ...(copies.buy ? [copies.buy] : [])].map((c) => (
          <li key={c.label}>
            <a href={c.href} className="card block h-full p-4 hover:border-line-strong" rel="noopener" target="_blank">
              <span className="font-semibold">{c.label}</span>
              <span className="mt-1 block text-sm text-fg-muted">{c.note}</span>
            </a>
          </li>
        ))}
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
          <span className="badge">{status}</span>{" "}
          {g?.status === "draft" && "Written with AI and checked against the sources below, but not yet reviewed by a club organizer."}
          {g?.status === "reviewed" && "Reviewed by a club organizer."}
          {!g && "Built automatically from the lists. No club guide yet."}
        </p>
        {g && <p className="mt-2 text-sm text-fg-muted">Version {g.version} · updated {g.updated}</p>}

        <h3 className="mt-6 text-subheading">On these lists</h3>
        <ul className="mt-2 space-y-1 text-sm">
          {ctx.lists.map((l) => (
            <li key={l!.id}>
              {l!.url ? <a href={l!.url} className="link" rel="noopener">{l!.name}</a> : <span className="font-semibold">{l!.name}</span>}
              <span className="text-fg-muted"> · {l!.by}</span>
            </li>
          ))}
        </ul>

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
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>Reading time at 250 words a minute; read-aloud at 150.</li>
              <li>Reading level: Flesch&ndash;Kincaid grade over all {an.sentences.toLocaleString()} sentences.</li>
              <li>Rare words: share of words used less than once per million words of modern English (wordfreq).</li>
              {an.arc && <li>Mood: {an.arc.method}.</li>}
              {an.cast && <li>Characters: {an.cast.method}</li>}
              <li>Code: <a className="link" href={`${SITE.repo}/blob/main/scripts/analyze_text.py`}>scripts/analyze_text.py</a>. We store numbers, never the text.</li>
            </ul>
          </>
        )}
        {g && (
          <>
            <h3 className="mt-6 text-subheading">Credits</h3>
            <ul className="mt-2 space-y-1 text-sm">{g.credits.map((c) => <li key={c}>{c}</li>)}</ul>
            <h3 className="mt-6 text-subheading">Changelog</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {g.changelog.map((c) => <li key={c.version}><span className="font-semibold">{c.version}</span> · {c.date} · {c.note}</li>)}
            </ul>
          </>
        )}
        <h3 className="mt-6 text-subheading">Cite this page</h3>
        <p className="mt-2 rounded-md border border-line bg-surface p-3 text-sm">
          Read Upstream. &ldquo;{b.t}: for book clubs.&rdquo;{g ? ` Version ${g.version}.` : ""} {new Date().getUTCFullYear()}. {url}. CC BY 4.0.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <a href={`${bookHref(b)}/json`} className="btn-secondary btn-sm">Download JSON</a>
          <a href={`${SITE.repo}/issues/new?title=${encodeURIComponent(`Book page: ${b.t}`)}`} className="btn-quiet btn-sm" rel="noopener">Suggest a change</a>
        </div>
      </div>
    </div>
  );
}
