/**
 * Short, AI-drafted "what the book is about" summaries for books that don't have a club guide yet,
 * so every book page says what the book is about. A guide's own summary takes over once it exists.
 * Written from general knowledge, in our own words: no publisher copy, no quotes.
 */
import data from "@/data/book-summaries.json";
import foundation from "@/data/foundation-list.json";
import { titleKey } from "@/lib/books";

const SUMMARIES = data as Record<string, string>;

export function summaryFor(slug: string): string | null {
  return SUMMARIES[slug] ?? null;
}

const TOPICS = new Map(
  (foundation.books as { t: string; topic?: string }[]).filter((x) => x.topic).map((x) => [titleKey(x.t), x.topic!]),
);

/** The trend a book is listed under on the 21st Century Parenting Foundation list, if any. */
export function foundationTopic(title: string): string | null {
  return TOPICS.get(titleKey(title)) ?? null;
}
