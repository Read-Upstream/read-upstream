import "server-only";
import { ANALYSES } from "@/data/book-analysis";
import type { TextAnalysis } from "@/lib/book-analysis-types";

/** Comparisons across every measured book, for the in-depth analysis page. */
type Key = "words" | "grade" | "wps" | "unique" | "ttr" | "rare" | "dialogue";
const GET: Record<Key, (a: TextAnalysis) => number | null> = {
  words: (a) => a.words,
  grade: (a) => a.difficulty.fk_grade,
  wps: (a) => a.difficulty.words_per_sentence,
  unique: (a) => a.vocabulary.unique_words,
  ttr: (a) => a.vocabulary.ttr_1000,
  rare: (a) => a.vocabulary.rare_share,
  dialogue: (a) => a.dialogue_share,
};

let SORTED: Map<Key, number[]> | null = null;
function sorted(key: Key) {
  SORTED ??= new Map();
  let xs = SORTED.get(key);
  if (!xs) {
    xs = Object.values(ANALYSES).map(GET[key]).filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
    SORTED.set(key, xs);
  }
  return xs;
}

export function analyzedCount() {
  return Object.keys(ANALYSES).length;
}

/** Share of measured books (0–1) this one is above, or null when there are too few to compare. */
export function analysisRank(slug: string, key: Key): number | null {
  const a = ANALYSES[slug];
  const v = a ? GET[key](a) : null;
  const xs = sorted(key);
  if (v === null || xs.length < 20) return null;
  return xs.filter((x) => x < v).length / xs.length;
}
