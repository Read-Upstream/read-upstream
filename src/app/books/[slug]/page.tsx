import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Cover } from "@/components/Cover";
import { Stars } from "@/components/Stars";
import { CopyShare } from "@/components/CopyShare";
import { ChapterPlan } from "@/components/book/ChapterPlan";
import { CastNetwork, ConsensusChart, DifficultyDots, MoodArc } from "@/components/book/BookCharts";
import { bookBySlug, bookHref, coverFor, LIST_COUNT_HISTOGRAM, LIST_SHORT, LISTS, BOOKS, yearLabel } from "@/lib/books";
import { bookPageData, clubRecordsFor, copiesFor, difficultyRows } from "@/lib/book-page";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: PageProps<"/books/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) return {};
  return {
    title: `${b.t} by ${b.a}: for book clubs`,
    description: `Is ${b.t} right for your book club? On ${b.l.length} of ${LISTS.length} best-book lists. Length, difficulty, a meeting plan, discussion questions and what other clubs thought. Free.`,
  };
}

function hours(h: number) {
  return h < 1 ? `${Math.round(h * 60)} min` : `${h.toFixed(h < 10 ? 1 : 0)} h`;
}

function weeks(h: number) {
  const w = Math.max(1, Math.ceil((h * 60) / 30 / 7));
  return `${w} ${w === 1 ? "week" : "weeks"}`;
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
  if (!b) notFound();
  const d = bookPageData(b);
  const { analysis: an, guide: g } = d;
  const clubs = await clubRecordsFor(b);
  const copies = copiesFor(b, an?.source.url);
  const rated = clubs.filter((c) => c.rating !== null);
  const avg = rated.length ? rated.reduce((s, c) => s + (c.rating ?? 0), 0) / rated.length : null;
  const topPct = Math.max(1, Math.round((1 - d.percentile) * 100));
  const campsOn = d.camps.filter((c) => c.on.length > 0);
  const words = an?.words ?? g?.facts?.words ?? null;
  const wordsEst = !an && !!g?.facts?.wordsEstimated;
  const readHours = words ? words / 250 / 60 : null;
  const status = g ? (g.status === "reviewed" ? "Reviewed guide" : "Draft guide") : "Data only";
  const url = `${SITE.url}${bookHref(b)}`;
  const cast = an?.cast?.nodes ?? [];

  const glance: [string, string][] = [
    [`${b.l.length} of ${LISTS.length}`, "best-book lists"],
    ...(words ? ([[`${wordsEst ? "~" : ""}${hours(readHours!)}`, "to read at 250 words a minute"]] as [string, string][]) : []),
    ...(an ? ([[`Grade ${an.difficulty.fk_grade.toFixed(0)}`, "reading level"]] as [string, string][]) : []),
    ...(g ? ([[g.kids.short, "kids\u2019 ages"]] as [string, string][]) : []),
  ];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">
        <Link href="/books" className="hover:underline">Books</Link> · For book clubs
      </p>

      {/* Header */}
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-start">
        <Cover src={coverFor(b, "L")} title={b.t} author={b.a} className="w-36 shrink-0 text-xs sm:w-44" />
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <span className="badge">{status}</span>
            {d.publicDomain && <span className="badge">Public domain</span>}
            {d.kids && <span className="badge">Kids</span>}
          </div>
          <h1 className="mt-3 text-title">{b.t}</h1>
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

      {/* At a glance */}
      <dl className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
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

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {g && <a className="link" href="#why">Why read it</a>}
        <a className="link" href="#consensus">The consensus</a>
        <a className="link" href="#fit">Is it right for us</a>
        {(an?.chapters || g) && <a className="link" href="#run">How to run it</a>}
        {an && <a className="link" href="#inside">Inside the book</a>}
        <a className="link" href="#clubs">What clubs thought</a>
        <a className="link" href="#copy">Get a copy</a>
        <a className="link" href="#about">About this page</a>
      </nav>

      {g && (
        <Section id="why" title="Why clubs read it">
          <p className="max-w-2xl text-lg">{g.whyNow}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Themes">
            {g.themes.map((t) => (
              <li key={t} className="rounded-md border border-line px-3 py-1 text-sm">{t}</li>
            ))}
          </ul>
        </Section>
      )}

      <Section
        id="consensus"
        title="The consensus"
        intro={`On ${b.l.length} of the ${LISTS.length} lists Read Upstream tracks. That puts it in the top ${topPct}% of ${BOOKS.length.toLocaleString()} books.`}
      >
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <h3 className="text-subheading">Who recommends it</h3>
            <ul className="mt-3 space-y-3">
              {d.camps.map((c) => (
                <li key={c.id} className={c.on.length ? "" : "text-fg-muted"}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-semibold">{c.name}</span>
                    <span className="text-sm">{c.on.length} of {c.lists.length}</span>
                  </div>
                  <div className="mt-1 flex gap-0.5" aria-hidden="true">
                    {c.lists.map((id) => (
                      <span key={id} className={`h-2 flex-1 rounded-sm ${c.on.includes(id) ? "bg-accent" : "bg-line"}`} />
                    ))}
                  </div>
                  {c.on.length > 0 && (
                    <p className="mt-1 text-sm text-fg-muted">{c.on.map((id) => LIST_SHORT[id] ?? id).join(" · ")}</p>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-fg-muted">
              {campsOn.length >= 3
                ? `Praised by ${campsOn.length} different kinds of judges, which usually means a book works for many kinds of readers.`
                : campsOn.length === 2
                  ? "Praised by two kinds of judges."
                  : "So far, one kind of judge recommends it."}
            </p>
          </div>
          <div>
            <h3 className="text-subheading">Among all the books</h3>
            <div className="mt-3">
              <ConsensusChart histogram={LIST_COUNT_HISTOGRAM} mine={b.l.length} />
            </div>
          </div>
        </div>

        {d.similar.length > 0 && (
          <div className="mt-10">
            <h3 className="text-subheading">Often listed with</h3>
            <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {d.similar.map(({ book: o, shared }) => (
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
        )}
      </Section>

      <Section id="fit" title="Is it right for us?">
        <div className="grid gap-8 lg:grid-cols-2">
          <dl className="divide-y divide-line border-y border-line">
            {[
              ["Length", an
                ? `${an.words.toLocaleString()} words in ${an.chapters?.length ?? "?"} chapters`
                : g?.facts
                  ? `${g.facts.pages} pages (${g.facts.edition}), ${g.facts.chapters} chapters${g.facts.parts ? `. ${g.facts.parts}` : ""}`
                  : null],
              ["Reading time", readHours
                ? `${wordsEst ? "About " : ""}${hours(readHours)} at 250 words a minute, or ${weeks(readHours)} at 30 minutes a day`
                : null],
              ["Read aloud", an ? `${hours(an.hours_aloud)} at 150 words a minute` : null],
              ["Setting", g ? `${g.setting.place}. ${g.setting.time}.` : null],
              ["Awards", g?.awards?.join(" · ") ?? null],
              ["For kids", g ? `${g.kids.ages}. ${g.kids.mode}` : null],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="grid gap-1 py-3 sm:grid-cols-[9rem_1fr]">
                  <dt className="font-semibold">{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
          </dl>
          {g && g.kids.notes.length > 0 && (
            <div className="card self-start p-5">
              <h3 className="text-subheading">Before you read it with kids</h3>
              <ul className="mt-3 list-disc space-y-2 pl-5">
                {g.kids.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
        </div>

        {an && (
          <div className="mt-10">
            <h3 className="text-subheading">How hard is the prose?</h3>
            <p className="mt-2 max-w-2xl text-fg-muted">
              {an.difficulty.words_per_sentence.toFixed(0)} words per sentence on average, {Math.round(an.dialogue_share * 100)}% of the book in dialogue, and{" "}
              {(an.vocabulary.rare_share * 100).toFixed(1)}% of words rare in today&rsquo;s English.
            </p>
            <div className="mt-4">
              <DifficultyDots rows={difficultyRows(b.slug, b.t)} />
            </div>
          </div>
        )}
      </Section>

      {(an?.chapters || g) && (
        <Section
          id="run"
          title="How to run it"
          intro={an?.chapters ? "Pick how many meetings you want. We split at the chapter breaks that give each meeting about the same amount of reading." : undefined}
        >
          {an?.chapters && an.meeting_splits && (
            <ChapterPlan chapters={an.chapters} splits={an.meeting_splits} initial={g?.meetings.length ?? 3} />
          )}
          {g && (
            <div className={an?.chapters ? "mt-10" : ""}>
              <h3 className="text-subheading">Discussion questions</h3>
              <p className="mt-1 text-sm text-fg-muted">Grouped for a {g.meetings.length}-meeting plan. Later questions give away the story.</p>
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
          )}
          {d.marathon && (
            <p className="mt-6">
              Want to read it aloud in one sitting?{" "}
              <Link href={`/marathons/${d.marathon.id}`} className="link">Plan a read-aloud marathon</Link>.
            </p>
          )}
        </Section>
      )}

      {an && (
        <Section id="inside" title="Inside the book" intro="Patterns we measured across the full text. These charts give away the shape of the story.">
          <div className="space-y-12">
            {an.arc && (
              <details className="card p-5">
                <summary className="cursor-pointer font-semibold">The mood of the story, first page to last (spoilers)</summary>
                <div className="mt-4">
                  <MoodArc points={an.arc.points} marks={an.arc.chapter_marks} />
                </div>
              </details>
            )}

            {cast.length > 2 && an.cast && (
              <div>
                <h3 className="text-subheading">Who&rsquo;s who</h3>
                <div className="mt-4 grid gap-8 lg:grid-cols-[3fr_2fr]">
                  <CastNetwork nodes={cast} edges={an.cast.edges} />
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
                      {cast.map((n) => (
                        <tr key={n.id} className="border-b border-line">
                          <td className="py-1.5">{n.id}</td>
                          <td className="py-1.5 text-right tabular-nums">{n.mentions}</td>
                          <td className="py-1.5 text-right tabular-nums">ch. {n.first_chapter}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {b.slug === "the-great-gatsby" && (
                  <p className="mt-3 text-sm text-fg-muted">Nick tells the story, so he is mostly &ldquo;I&rdquo; and looks smaller here than he is.</p>
                )}
              </div>
            )}

            <div className="grid gap-8 md:grid-cols-2">
              <div>
                <h3 className="text-subheading">Words that set it apart</h3>
                <p className="mt-1 text-sm text-fg-muted">Used far more here than in everyday English.</p>
                <p className="mt-3 leading-relaxed">
                  {an.vocabulary.distinctive.slice(0, 18).map((w) => w.w).join(" · ")}
                </p>
              </div>
              <div>
                <h3 className="text-subheading">Words to know</h3>
                <p className="mt-1 text-sm text-fg-muted">Less common words that come up several times. Handy for younger readers.</p>
                <p className="mt-3 leading-relaxed">
                  {an.vocabulary.words_to_know.slice(0, 18).map((w) => w.w).join(" · ")}
                </p>
              </div>
            </div>
          </div>
        </Section>
      )}

      <Section id="clubs" title="What clubs thought">
        {clubs.length ? (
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
        ) : (
          <div className="card p-5">
            <p>No club on Read Upstream has read this one yet.</p>
            <p className="mt-1 text-fg-muted">When a club does, its rating and questions show up here for every club deciding after it.</p>
            <Link href="/start" className="mt-4 btn-secondary btn-sm">Start a club</Link>
          </div>
        )}
      </Section>

      <Section id="copy" title="Get a copy">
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
        {d.publicDomain && b.l.length > 0 && an?.source && (
          <p className="mt-3 text-sm text-fg-muted">Translations and modern editions may still be in copyright; this book&rsquo;s original text is free to read.</p>
        )}
      </Section>

      <Section id="about" title="About this page">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h3 className="text-subheading">Status</h3>
            <p className="mt-2">
              <span className="badge">{status}</span>{" "}
              {g?.status === "draft" && "Written with AI and checked against the sources below, but not yet reviewed by a club organizer."}
              {g?.status === "reviewed" && "Reviewed by a club organizer."}
              {!g && "Built automatically from the lists. No club guide yet."}
            </p>
            {g && <p className="mt-2 text-sm text-fg-muted">Version {g.version} · updated {g.updated}</p>}

            <h3 className="mt-6 text-subheading">On these lists</h3>
            <ul className="mt-2 space-y-1 text-sm">
              {d.lists.map((l) => (
                <li key={l!.id}>
                  {l!.url ? <a href={l!.url} className="link" rel="noopener">{l!.name}</a> : <span className="font-semibold">{l!.name}</span>}
                  <span className="text-fg-muted"> · {l!.by}</span>
                </li>
              ))}
            </ul>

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
      </Section>
    </div>
  );
}
