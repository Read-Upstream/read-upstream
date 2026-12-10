/**
 * Book page layout: which modules a page shows up front and which go in the closed "More about this book" panel.
 *
 * Rule (Jordan, 9 Dec): a target length of about twelve modules up front, the rest that apply to the book behind
 * one closed accordion. The header, at-a-glance cards, Get a copy and About this page are fixed and don't count.
 * Modules are ranked; a book shows its top twelve that apply, in reading order (by section), so every page reads
 * the same way while the mix follows what the book has: a guide, text analysis, Wikidata facts, kids lists.
 */
import type { BookContext } from "@/lib/book-page";
import type { ModuleSection } from "@/lib/book-modules";
import {
  AdaptationsModule, AuthorShelfModule, BookMapModule, ChooseModule, ShelvesModule, ClubQuestionsModule, AwardsModule, CampsModule, CastModule, ClubsModule, ConsensusModule,
  DifficultyModule, FirstLineModule, FitModule, KidsNotesModule, MarathonModule, MoodArcModule, PresenceModule,
  QuestionsModule, QUESTIONS_NOTE, SentenceModule, SettingMapModule, SimilarModule, TimelineModule, WhyModule, WordsModule,
  type ModuleProps,
} from "@/components/book/modules";
import { ANALYSES } from "@/data/book-analysis";
import { shelvesFor } from "@/lib/themes";

export const FEATURED = 12;

export type PageSection = Exclude<ModuleSection, "Identity" | "Clubs and copies"> | "The book in its world" | "What clubs thought";
export const PAGE_SECTIONS: { id: string; title: PageSection; intro?: string }[] = [
  { id: "read", title: "Should we read it?" },
  { id: "fit", title: "Is it right for us?" },
  { id: "run", title: "Discussion questions", intro: QUESTIONS_NOTE },
  { id: "world", title: "The book in its world" },
  { id: "inside", title: "Inside the book", intro: "Patterns we measured across the full text. These charts give away the shape of the story." },
  { id: "clubs", title: "What clubs thought" },
];

type Slot = {
  id: string;
  section: PageSection;
  /** Half-width modules sit two to a row on wide screens. */
  half?: boolean;
  applies: (ctx: BookContext) => boolean;
  Render: (p: ModuleProps) => React.ReactNode;
};

const hasFoil = (ctx: BookContext) =>
  !!ctx.analysis?.sentence_hist && Object.values(ANALYSES).some((a) => a.slug !== ctx.analysis!.slug && a.sentence_hist);

export const SLOTS: Slot[] = [
  { id: "M3", section: "Should we read it?", applies: (c) => !!c.guide, Render: WhyModule },
  { id: "P19", section: "Should we read it?", applies: (c) => !c.guide && shelvesFor(c.b).length > 0, Render: ShelvesModule },
  { id: "M4", section: "Should we read it?", half: true, applies: () => true, Render: CampsModule },
  { id: "M5", section: "Should we read it?", half: true, applies: () => true, Render: ConsensusModule },
  { id: "M6", section: "Should we read it?", applies: (c) => c.similar.length > 0, Render: SimilarModule },
  { id: "M7", section: "Should we read it?", applies: (c) => c.byAuthor.length > 0, Render: AuthorShelfModule },
  { id: "P20", section: "Should we read it?", applies: (c) => c.b.l.length >= 2, Render: BookMapModule },
  { id: "P8", section: "Is it right for us?", applies: (c) => !!c.analysis?.first_line && c.publicDomain, Render: FirstLineModule },
  { id: "M8", section: "Is it right for us?", half: true, applies: () => true, Render: FitModule },
  { id: "M9", section: "Is it right for us?", half: true, applies: (c) => !!c.guide?.kids.notes.length, Render: KidsNotesModule },
  { id: "M10", section: "Is it right for us?", applies: (c) => !!c.analysis, Render: DifficultyModule },
  { id: "P7", section: "Is it right for us?", applies: hasFoil, Render: SentenceModule },
  { id: "M12", section: "Discussion questions", applies: (c) => !!c.guide, Render: (p) => <QuestionsModule {...p} titled={false} /> },
  { id: "P12", section: "Discussion questions", applies: (c) => c.clubs.some((r) => r.questions.length > 0), Render: ClubQuestionsModule },
  { id: "M13", section: "Discussion questions", applies: (c) => !!c.marathon, Render: MarathonModule },
  { id: "P2", section: "The book in its world", applies: (c) => c.b.y !== null && c.b.y !== undefined, Render: TimelineModule },
  { id: "P1", section: "The book in its world", applies: (c) => !!c.enrich?.setting?.some((p) => p.lat !== undefined), Render: SettingMapModule },
  { id: "P4", section: "The book in its world", half: true, applies: (c) => !!(c.enrich?.awards?.length || c.guide?.awards?.length), Render: AwardsModule },
  { id: "P5", section: "The book in its world", applies: (c) => !!c.enrich?.adaptations?.length, Render: AdaptationsModule },
  { id: "M14", section: "Inside the book", applies: (c) => !!c.analysis?.arc, Render: MoodArcModule },
  { id: "M15", section: "Inside the book", applies: (c) => (c.analysis?.cast?.nodes.length ?? 0) >= 3, Render: CastModule },
  { id: "M16", section: "Inside the book", applies: (c) => (c.analysis?.cast?.nodes.length ?? 0) >= 3 && (!!c.analysis?.chapters?.length || !!c.analysis?.cast?.slices), Render: PresenceModule },
  { id: "M17", section: "Inside the book", applies: (c) => !!c.analysis, Render: WordsModule },
  { id: "M18", section: "What clubs thought", applies: () => true, Render: ClubsModule },
  { id: "P14", section: "What clubs thought", applies: () => true, Render: ChooseModule },
];

/** Default ranking, most useful to a club deciding first. */
export const RANK_DEFAULT = [
  "M3", "P19", "M4", "M8", "M12", "P12", "M18", "P8", "M10", "M6", "M9", "P1", "M14", "P5",
  "P4", "M15", "P2", "P20", "M5", "P7", "M7", "M16", "M17", "M13",
];
/** Kids books: the kids notes, words to know and read-a-thon move up; the mood arc and cast move down. */
export const RANK_KIDS = [
  "M3", "P19", "M9", "M4", "M8", "M12", "P12", "M18", "P8", "M17", "M13", "M10", "M6", "P5",
  "P1", "P4", "M15", "P2", "P20", "M14", "M5", "P7", "M7", "M16",
];

export function rankingFor(ctx: BookContext) {
  const base = ctx.kids ? RANK_KIDS : RANK_DEFAULT;
  // With no club records yet, "What clubs thought" is only an invitation: it drops below the fold-worthy modules.
  if (!ctx.clubs.length) return [...base.filter((id) => id !== "M18"), "M18"];
  return base;
}

/** Always up front, after the ranked twelve: the vote link is the page's call to action.
 * P19 rides inside M3 when there is a guide, so it only takes its own slot on books without one. */
const ALWAYS = new Set(["P14"]);

export function planPage(ctx: BookContext) {
  const byId = new Map(SLOTS.map((s) => [s.id, s]));
  const applicable = [...rankingFor(ctx), ...ALWAYS].map((id) => byId.get(id)!).filter((s) => s && s.applies(ctx));
  const featured = new Set([...applicable.filter((s) => !ALWAYS.has(s.id)).slice(0, FEATURED).map((s) => s.id), ...ALWAYS]);
  const inOrder = SLOTS.filter((s) => applicable.includes(s));
  return {
    featured: inOrder.filter((s) => featured.has(s.id)),
    more: inOrder.filter((s) => !featured.has(s.id)),
  };
}

/** Lays out a run of modules: half-width ones pair up two to a row. */
export function ModuleRun({ slots, ctx }: { slots: Slot[]; ctx: BookContext }) {
  const rows: Slot[][] = [];
  for (const s of slots) {
    const last = rows[rows.length - 1];
    if (s.half && last && last.length === 1 && last[0].half) last.push(s);
    else rows.push([s]);
  }
  return (
    <div className="space-y-10">
      {rows.map((r) => (
        <div key={r[0].id} className={r.length === 2 ? "grid gap-8 lg:grid-cols-2" : ""}>
          {r.map(({ id, Render }) => <div key={id} className="min-w-0 self-start"><Render ctx={ctx} /></div>)}
        </div>
      ))}
    </div>
  );
}
