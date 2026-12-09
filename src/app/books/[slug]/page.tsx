import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { bookBySlug, LISTS } from "@/lib/books";
import { bookContext } from "@/lib/book-page";
import {
  AboutModule, AuthorShelfModule, CampsModule, CastModule, ClubsModule, ConsensusModule, consensusIntro, CopiesModule,
  DifficultyModule, FitModule, GlanceModule, HeaderModule, KidsNotesModule, MarathonModule, MeetingPlanModule,
  MoodArcModule, PresenceModule, QuestionsModule, SimilarModule, WhyModule, WordsModule,
} from "@/components/book/modules";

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
  const ctx = await bookContext(b);
  const { analysis: an, guide: g } = ctx;
  const runIt = !!(an?.chapters || g || ctx.marathon);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow">
        <Link href="/books" className="hover:underline">Books</Link> · For book clubs
      </p>

      <div className="mt-4"><HeaderModule ctx={ctx} /></div>
      <div className="mt-8"><GlanceModule ctx={ctx} /></div>

      <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
        {g && <a className="link" href="#why">Why read it</a>}
        <a className="link" href="#consensus">The consensus</a>
        <a className="link" href="#fit">Is it right for us</a>
        {runIt && <a className="link" href="#run">How to run it</a>}
        {an && <a className="link" href="#inside">Inside the book</a>}
        <a className="link" href="#clubs">What clubs thought</a>
        <a className="link" href="#copy">Get a copy</a>
        <a className="link" href="#about">About this page</a>
      </nav>

      {g && (
        <Section id="why" title="Why clubs read it">
          <WhyModule ctx={ctx} />
        </Section>
      )}

      <Section id="consensus" title="The consensus" intro={consensusIntro(ctx)}>
        <div className="grid gap-8 lg:grid-cols-2">
          <CampsModule ctx={ctx} />
          <ConsensusModule ctx={ctx} />
        </div>
        {ctx.similar.length > 0 && <div className="mt-10"><SimilarModule ctx={ctx} /></div>}
        {ctx.byAuthor.length > 0 && <div className="mt-10"><AuthorShelfModule ctx={ctx} /></div>}
      </Section>

      <Section id="fit" title="Is it right for us?">
        <div className="grid gap-8 lg:grid-cols-2">
          <FitModule ctx={ctx} />
          <div className="self-start"><KidsNotesModule ctx={ctx} /></div>
        </div>
        {an && <div className="mt-10"><DifficultyModule ctx={ctx} /></div>}
      </Section>

      {runIt && (
        <Section
          id="run"
          title="How to run it"
          intro={an?.chapters ? "Pick how many meetings you want. We split at the chapter breaks that give each meeting about the same amount of reading." : undefined}
        >
          <MeetingPlanModule ctx={ctx} />
          {g && <div className={an?.chapters ? "mt-10" : ""}><QuestionsModule ctx={ctx} /></div>}
          {ctx.marathon && <div className="mt-6"><MarathonModule ctx={ctx} /></div>}
        </Section>
      )}

      {an && (
        <Section id="inside" title="Inside the book" intro="Patterns we measured across the full text. These charts give away the shape of the story.">
          <div className="space-y-12">
            <MoodArcModule ctx={ctx} />
            <CastModule ctx={ctx} />
            <PresenceModule ctx={ctx} />
            <WordsModule ctx={ctx} />
          </div>
        </Section>
      )}

      <Section id="clubs" title="What clubs thought">
        <ClubsModule ctx={ctx} />
      </Section>

      <Section id="copy" title="Get a copy">
        <CopiesModule ctx={ctx} />
      </Section>

      <Section id="about" title="About this page">
        <AboutModule ctx={ctx} />
      </Section>
    </div>
  );
}
