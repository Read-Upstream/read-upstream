/**
 * Facts from Wikidata (CC0) and Open Library for every book, written by scripts/enrich_books.py in the
 * GitHub Action `book-enrichment`. Keyed by book id. Facts only: no descriptions or text from either source.
 */
import data from "@/data/book-enrichment.json";

export type Place = { name: string; q: string; lat?: number; lon?: number };
export type Enrichment = {
  wd?: string;
  setting?: Place[];
  awards?: { name: string; q: string; year: number | null }[];
  adaptations?: { title: string; q: string; kind: string; year: number | null }[];
  genres?: string[];
  subjects?: string[];
  /** Wikidata country of origin (P495), and the first author's citizenship (P27). Raw labels; see countryOf(). */
  origin?: string[];
  authorCountry?: string[];
  published?: number;
  storyYears?: [number | null, number | null];
  storyPeriod?: string;
  wdPages?: number;
  gutenberg?: number;
  language?: string;
  olWork?: string;
  olFirst?: number;
  pages?: number;
  editions?: number;
  olCover?: number;
  olGutenberg?: number;
  librivox?: string;
  olSubjects?: string[];
};

const E = data as unknown as Record<string, Enrichment>;

export function enrichmentFor(id: number): Enrichment | null {
  return E[String(id)] ?? null;
}

export function enrichmentCount(pred: (e: Enrichment) => boolean) {
  let n = 0;
  for (const k in E) if (pred(E[k])) n++;
  return n;
}
