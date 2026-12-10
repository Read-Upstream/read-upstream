/**
 * The category tags, with no book data attached, so client code (the organizer's reading-mix
 * editor) can list them without loading the catalog. Book lookups live in ./tags.
 * Each tag sits under one of the 12 genres in ./genres.
 */
import { GENRES, genreLabel, type GenreCode, type Mix } from "./genres";

export const TAGS = [
  // Fiction
  { id: "classic", label: "Classic novels", genre: "L" },
  { id: "modern", label: "Modern literary fiction", genre: "L" },
  { id: "short-stories", label: "Short stories", genre: "L" },
  { id: "satire", label: "Satire and humor", genre: "L" },
  { id: "adventure", label: "Adventure stories", genre: "L" },
  { id: "dystopian", label: "Dystopian", genre: "S" },
  { id: "science-fiction", label: "Science fiction", genre: "S" },
  { id: "fantasy", label: "Fantasy", genre: "S" },
  { id: "crime", label: "Crime and detective fiction", genre: "M" },
  { id: "thrillers", label: "Thrillers and spy fiction", genre: "M" },
  { id: "historical-fiction", label: "Historical fiction", genre: "H" },
  { id: "war-fiction", label: "War fiction", genre: "H" },
  // Kids and teens
  { id: "picture-books", label: "Picture books", genre: "K" },
  { id: "early-readers", label: "Early readers and chapter books", genre: "K" },
  { id: "fairy-tales", label: "Fairy tales and folklore", genre: "K" },
  { id: "animal-stories", label: "Animal stories", genre: "K" },
  { id: "middle-grade", label: "Middle grade", genre: "Y" },
  { id: "young-adult", label: "Young adult", genre: "Y" },
  // Poetry, drama and myth
  { id: "poetry", label: "Poetry", genre: "V" },
  { id: "plays", label: "Plays", genre: "V" },
  { id: "myths", label: "Myths and epics", genre: "V" },
  // History and current affairs
  { id: "ancient-history", label: "Ancient and classical history", genre: "T" },
  { id: "western-civ", label: "Western civilization", genre: "T" },
  { id: "american-history", label: "American history", genre: "T" },
  { id: "military-history", label: "Military history", genre: "T" },
  { id: "spies", label: "Spies and intelligence", genre: "T" },
  { id: "true-crime", label: "True crime", genre: "T" },
  { id: "exploration", label: "Exploration and survival", genre: "T" },
  { id: "politics", label: "Politics and current affairs", genre: "T" },
  { id: "economics", label: "Economics and business", genre: "T" },
  { id: "culture-society", label: "Culture and society", genre: "T" },
  // Lives
  { id: "biography", label: "Biography", genre: "B" },
  { id: "memoir", label: "Memoir", genre: "B" },
  // Science
  { id: "science", label: "Science", genre: "C" },
  { id: "technology", label: "Technology", genre: "C" },
  { id: "nature", label: "Nature and animals", genre: "C" },
  { id: "health", label: "Health and the body", genre: "C" },
  // Ideas and faith
  { id: "philosophy", label: "Philosophy", genre: "I" },
  { id: "religion", label: "Religion and faith", genre: "I" },
  { id: "psychology", label: "Psychology", genre: "I" },
  { id: "social-science", label: "Social science", genre: "I" },
  // Practical and family
  { id: "parenting", label: "Parenting", genre: "P" },
  { id: "education", label: "Education", genre: "P" },
  { id: "character", label: "Character and self-improvement", genre: "P" },
] as const satisfies readonly { id: string; label: string; genre: GenreCode }[];

export type TagId = (typeof TAGS)[number]["id"];
export type Tag = (typeof TAGS)[number];

const BY_ID = new Map<string, Tag>(TAGS.map((t) => [t.id, t]));
export const tagById = (id: string) => BY_ID.get(id) ?? null;

/** A reading-mix key's label: a category tag ("Western civilization") or a whole genre ("All literary fiction"). */
export function mixLabel(key: string) {
  return tagById(key)?.label ?? `All ${genreLabel(key).toLowerCase()}`;
}


/** A reading-mix key is a category tag id or, for a whole genre, its code. */
export const isMixKey = (k: string) => BY_ID.has(k) || GENRES.some((g) => g.code === k);

/** Whole-number shares that add up to 100, at least 5 each. Keys are category tags or whole genres. */
export function cleanMix(input: unknown): Mix | string {
  const t = (input as Mix | null)?.targets;
  if (!t || typeof t !== "object") return "Choose at least one kind of book.";
  const out: Record<string, number> = {};
  for (const [k, raw] of Object.entries(t as Record<string, unknown>)) {
    const v = Math.round(Number(raw ?? 0));
    if (isMixKey(k) && v > 0) out[k] = v;
  }
  const vals = Object.values(out);
  if (!vals.length) return "Choose at least one kind of book.";
  if (vals.length > 20) return "Choose up to 20 kinds of book.";
  if (vals.some((v) => v < 5 || v > 100)) return "Give each kind between 5% and 100%.";
  const sum = vals.reduce((a, b) => a + b, 0);
  if (sum !== 100) return `The shares add up to ${sum}%. Make them add up to 100%.`;
  return { targets: out };
}
