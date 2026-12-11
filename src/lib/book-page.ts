import "server-only";
import { ANALYSES } from "@/data/book-analysis";
import { guideFor } from "@/data/book-guides";
import { CLUB_READS, CLUBS } from "@/data/club-reads";
import { MARATHONS } from "@/lib/marathons";
import { publicReviewsFor } from "@/lib/meetings";
import { getChapters } from "@/lib/db";
import { enrichmentFor } from "@/lib/book-enrichment";
import { amazonPage } from "@/lib/store-links";
import {
  type Book,
  campsFor,
  consensusPercentile,
  isKidsBook,
  isPublicDomain,
  LIST_BY_ID,
  otherBooksByAuthor,
  similarBooks,
  titleKey,
} from "@/lib/books";

export type ClubRecord = {
  club: string;
  place?: string;
  href?: string;
  year: number;
  rating: number | null;
  ratedBy?: number;
  questions: string[];
  /** Members' takes they chose to show to everyone. */
  quotes?: { text: string; by: string | null; stars: number | null }[];
  meetingId?: string;
};

/** Clubs on Read Upstream that have read this book: live meeting records plus imported club histories. */
export async function clubRecordsFor(b: Book): Promise<ClubRecord[]> {
  const key = titleKey(b.t);
  const out: ClubRecord[] = [];
  const chapters = await getChapters().catch(() => []);
  for (const c of chapters) {
    for (const m of c.meetings) {
      if (!m.book_title || titleKey(m.book_title) !== key) continue;
      out.push({
        club: c.name,
        place: c.virtual ? "Virtual" : c.town ?? c.place ?? undefined,
        href: `/c/${c.slug}/m/${m.number}`,
        year: Number(m.date.slice(0, 4)),
        rating: m.results.avg_stars,
        ratedBy: m.results.finished_count,
        // P12: only the questions on the public meeting record. Questions members add before a meeting stay members-only.
        questions: m.notes?.questions ?? [],
        meetingId: m.id,
      });
    }
  }
  for (const r of CLUB_READS) {
    if (titleKey(r.t) !== key) continue;
    if (out.some((o) => o.club === r.club && o.year === r.year)) continue;
    const club = CLUBS.find((c) => c.name === r.club);
    out.push({ club: r.club, place: club?.place, year: r.year, rating: r.rating ?? null, questions: [] });
  }
  const quotes = await publicReviewsFor(out.flatMap((o) => (o.meetingId ? [o.meetingId] : []))).catch(() => ({}) as Record<string, never>);
  for (const o of out) if (o.meetingId) o.quotes = quotes[o.meetingId] ?? [];
  return out.sort((a, b) => b.year - a.year);
}

export function analysisFor(slug: string) {
  const a = ANALYSES[slug];
  return a && a.role === "page" ? a : null;
}

/** Anchor books for the difficulty chart, plus this one. */
export function difficultyRows(slug: string, title: string) {
  const rows = Object.values(ANALYSES)
    .filter((a) => a.role === "anchor" || a.slug === slug)
    .map((a) => ({
      label: a.slug === slug ? title : a.label ?? a.source.title,
      grade: a.difficulty.fk_grade,
      wps: a.difficulty.words_per_sentence,
      me: a.slug === slug,
    }));
  return rows;
}

export function marathonFor(b: Book) {
  return MARATHONS.find((m) => titleKey(m.title) === titleKey(b.t)) ?? null;
}

/** Free and library copies first. The one retail link is a plain link: Read Upstream earns nothing from it. */
export type CopyKind = "ebook" | "typeset" | "audiobook" | "library" | "buy";
export type Copy = { label: string; href: string; note: string; kind: CopyKind };

export function copiesFor(b: Book, gutenbergUrl?: string) {
  const q = encodeURIComponent(`${b.t} ${b.a}`);
  const free: Copy[] = [];
  if (isPublicDomain(b)) {
    free.push({ label: "Project Gutenberg", href: gutenbergUrl ?? `https://www.gutenberg.org/ebooks/search/?query=${q}`, note: "Free ebook and plain text", kind: "ebook" });
    free.push({ label: "Standard Ebooks", href: `https://standardebooks.org/ebooks?query=${encodeURIComponent(b.t)}`, note: "Free, carefully typeset ebook", kind: "typeset" });
    free.push({ label: "LibriVox", href: `https://librivox.org/search?q=${encodeURIComponent(b.t)}&search_form=advanced`, note: "Free audiobook read by volunteers", kind: "audiobook" });
  }
  const library: Copy = { label: "Find it in a library", href: `https://search.worldcat.org/search?q=${q}`, note: "WorldCat shows libraries near you", kind: "library" };
  const amazon = amazonPage(b) ?? b.amz ?? null;
  const buy: Copy | null = amazon ? { label: "Buy a copy", href: amazon, note: "Plain link, no affiliate code", kind: "buy" } : null;
  return { free, library, buy };
}

export function bookPageData(b: Book) {
  const analysis = analysisFor(b.slug);
  const guide = guideFor(b.slug);
  return {
    analysis,
    guide,
    camps: campsFor(b),
    percentile: consensusPercentile(b),
    similar: similarBooks(b),
    byAuthor: otherBooksByAuthor(b),
    lists: b.l.map((id) => LIST_BY_ID.get(id)).filter((l) => !!l),
    kids: isKidsBook(b),
    publicDomain: isPublicDomain(b),
    marathon: marathonFor(b),
    enrich: enrichmentFor(b.id),
  };
}

/** Everything a book page module needs, built once per page. */
export async function bookContext(b: Book) {
  const d = bookPageData(b);
  const clubs = await clubRecordsFor(b);
  const copies = copiesFor(b, d.analysis?.source.name === "Project Gutenberg" ? d.analysis.source.url : undefined);
  return { b, ...d, clubs, copies };
}
export type BookContext = Awaited<ReturnType<typeof bookContext>>;
