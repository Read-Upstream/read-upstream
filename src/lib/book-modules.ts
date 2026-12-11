import "server-only";
/**
 * The catalog of book page modules: what each shows, the rule for when it appears, where its data comes from,
 * and how many of the books get it today. Live modules render on /books/[slug]; proposed ones are ideas
 * for review on /books/modules.
 */
import { ANALYSES } from "@/data/book-analysis";
import { guideFor } from "@/data/book-guides";
import { enrichmentFor } from "@/lib/book-enrichment";
import { BOOKS, type Book, isPublicDomain, readWithKids, otherBooksByAuthor, similarBooks, titleKey } from "@/lib/books";
import { MARATHONS } from "@/lib/marathons";

export type ModuleSection = "Identity" | "Should we read it?" | "Is it right for us?" | "Discussion questions" | "The book in its world" | "Inside the book" | "Clubs and copies";
export const SECTIONS: ModuleSection[] = ["Identity", "Should we read it?", "Is it right for us?", "Discussion questions", "The book in its world", "Inside the book", "Clubs and copies"];

export type BookModule = {
  id: string;
  name: string;
  section: ModuleSection;
  /** live: on book pages. approved: Jordan chose it (9 Dec), being built. proposed: an idea not chosen yet. */
  status: "live" | "approved" | "proposed";
  what: string;
  rule: string;
  data: string;
  /** Which books get it. For proposed modules, which books would. Null when it depends on data we don't have yet. */
  applies: ((b: Book) => boolean) | null;
  /** Pilot book whose page shows it best. */
  example?: string;
  effort?: "Small" | "Medium" | "Large";
  note?: string;
};

const analysis = (b: Book) => {
  const a = ANALYSES[b.slug];
  return a && a.role === "page" ? a : null;
};
const hasGuide = (b: Book) => !!guideFor(b.slug);
const hasMarathon = (b: Book) => MARATHONS.some((m) => titleKey(m.title) === titleKey(b.t));

export const MODULES: BookModule[] = [
  // Identity
  { id: "M1", name: "Header", section: "Identity", status: "live", what: "Cover, title, author, year, status badges (Guide coming, Public domain, Kids), the summary when there is a guide, and the two actions: start a club, send to my club.", rule: "Every book. Summary only with a guide.", data: "Book lists, Open Library covers, guide", applies: () => true, example: "anne-of-green-gables" },
  { id: "M2", name: "At a glance", section: "Identity", status: "live", what: "Up to four cards: lists, reading time, reading level, kids’ ages. Each card appears only when we have its number.", rule: "Every book; reading time with text analysis or page facts; level with text analysis; ages with a guide.", data: "Lists, text analysis, guide", applies: () => true, example: "to-kill-a-mockingbird" },

  // Should we read it?
  { id: "M3", name: "Why clubs read it", section: "Should we read it?", status: "live", what: "A short case for reading it now, plus theme tags.", rule: "Books with a club guide.", data: "Guide (written)", applies: hasGuide, example: "anne-of-green-gables" },
  { id: "M4", name: "Who recommends it", section: "Should we read it?", status: "live", what: "The five kinds of judges behind our lists (critics, readers, Great Books, kids’ lists, medals), with a bar per kind that fills from the left by how many of its lists include the book, and the names of those lists.", rule: "Every book.", data: "Lists", applies: () => true, example: "to-kill-a-mockingbird" },
  { id: "M5", name: "Among all the books", section: "Should we read it?", status: "live", what: "One row per number of lists (most at the top); bar length is how many books sit there. This book’s row is highlighted, with its top-percent rank.", rule: "Every book.", data: "Lists", applies: () => true, example: "anne-of-green-gables", note: "Most useful for books on 3 or more lists; for the 1,384 books on one list it mostly says “one of many”." },
  { id: "M6", name: "Often listed with", section: "Should we read it?", status: "live", what: "Six books that share the most selective lists with this one, with the reason.", rule: "Books that share at least two lists with another book (or one, when the book is on only one list).", data: "Lists (idf-weighted overlap)", applies: (b) => similarBooks(b, 1).length > 0, example: "the-great-gatsby", note: "Approved by Jordan, 9 Dec." },
  { id: "M7", name: "Also by this author", section: "Should we read it?", status: "live", what: "Other books by the same author on our lists, most-listed first.", rule: "Authors with two or more books on our lists.", data: "Lists", applies: (b) => otherBooksByAuthor(b, 1).length > 0, example: "the-great-gatsby", note: "New in this round." },

  // Is it right for us?
  { id: "M8", name: "The facts", section: "Is it right for us?", status: "live", what: "Length, reading time, read-aloud time, year, setting, awards, kids guidance. Rows we can’t fill are left out.", rule: "Every book; most rows need text analysis, page facts or a guide.", data: "Text analysis, guide, lists", applies: () => true, example: "anne-of-green-gables" },
  { id: "M9", name: "Before you read it with kids", section: "Is it right for us?", status: "live", what: "Plain content notes a parent wants before reading aloud: deaths, violence, language, scary scenes.", rule: "Books with a club guide.", data: "Guide (written)", applies: hasGuide, example: "to-kill-a-mockingbird" },
  { id: "M10", name: "How hard is the prose?", section: "Is it right for us?", status: "live", what: "Reading grade, sentence length, dialogue share and rare-word share, on a dot plot against ten well-known classics.", rule: "Books we have analyzed: full text (public domain) or HathiTrust word counts.", data: "Text analysis (Project Gutenberg or HathiTrust)", applies: (b) => !!analysis(b), example: "the-great-gatsby" },

  // How to run it
  { id: "M12", name: "Discussion questions", section: "Discussion questions", status: "live", what: "Original questions for one meeting on the finished book: openers, the big questions, questions that bring it home to your own family and life, and a last word.", rule: "Books with a club guide.", data: "Guide (written)", applies: hasGuide, example: "the-great-gatsby" },
  { id: "M13", name: "Read-a-thon", section: "Discussion questions", status: "live", what: "A link to plan a one-sitting read-aloud, when we have a read-a-thon for the book.", rule: "Books with a read-a-thon.", data: "Read-a-thons", applies: hasMarathon, note: "None of the three pilots has one; A Christmas Carol and Treasure Island do." },

  // Inside the book
  { id: "M14", name: "Mood of the story", section: "Inside the book", status: "live", what: "The story’s emotional shape from first page to last, behind a spoiler reveal.", rule: "Books we have analyzed.", data: "Text analysis (VADER sentiment)", applies: (b) => !!analysis(b)?.arc, example: "the-great-gatsby" },
  { id: "M15", name: "Who’s who", section: "Inside the book", status: "live", what: "Character network (size by mentions, links by shared paragraphs) and a cast table with the chapter each first appears.", rule: "Analyzed books with three or more names.", data: "Text analysis; names hand-checked on the first twelve, found automatically on the rest", applies: (b) => (analysis(b)?.cast?.nodes.length ?? 0) >= 3, example: "anne-of-green-gables" },
  { id: "M16", name: "Who appears when", section: "Inside the book", status: "live", what: "A heatmap of the ten most-named characters across the chapters.", rule: "Analyzed books with a cast list.", data: "Text analysis (same counts as M15)", applies: (b) => (analysis(b)?.cast?.nodes.length ?? 0) >= 3, example: "anne-of-green-gables", note: "New in this round." },
  { id: "M17", name: "Words", section: "Inside the book", status: "live", what: "Words that set the book apart from everyday English, and words to know for younger readers.", rule: "Books we have analyzed.", data: "Text analysis (wordfreq)", applies: (b) => !!analysis(b), example: "anne-of-green-gables" },

  // Clubs and copies
  { id: "M18", name: "What clubs thought", section: "Clubs and copies", status: "live", what: "Average rating, then members' public reviews and ratings: club, first name and date, the newest six, with a see-all page past six. Only meetings that have happened. An invitation to be first when no club has.", rule: "Every book; fills in as members review it.", data: "Club meeting records, imported club histories", applies: () => true, example: "to-kill-a-mockingbird" },
  { id: "M19", name: "Get a copy", section: "Clubs and copies", status: "live", what: "Free copies first (Project Gutenberg, Standard Ebooks, LibriVox), then a library search, then one plain buy link with no affiliate code.", rule: "Every book; free copies only for public domain books.", data: "Lists (ISBN, buy link), public domain rule", applies: () => true, example: "anne-of-green-gables" },
  { id: "M20", name: "About this page", section: "Clubs and copies", status: "live", what: "Status, the lists, sources, how we measured, credits, changelog, a citation, JSON download and a suggest-a-change link.", rule: "Every book.", data: "All of the above", applies: () => true, example: "the-great-gatsby" },

  // Proposed
  { id: "P1", name: "Setting map", section: "The book in its world", status: "live", what: "A small map pin (or pins) for where the story takes place.", rule: "Books whose Wikidata entry names a setting with map coordinates.", data: "Wikidata (narrative location), CC0", applies: (b) => !!enrichmentFor(b.id)?.setting?.some((p) => p.lat !== undefined), example: "anne-of-green-gables", effort: "Medium" },
  { id: "P2", name: "When it was written", section: "The book in its world", status: "live", what: "A timeline strip placing the book’s year among all 1,690 books, with the years the story covers when known.", rule: "Books with a year (1,630 of them).", data: "Lists; Wikidata for story years", applies: (b) => b.y !== null && b.y !== undefined, example: "the-great-gatsby", effort: "Small" },
  { id: "P3", name: "Page count and editions", section: "Is it right for us?", status: "proposed", what: "Page count of a common edition, and the reading-time cards that follow from it, for every book.", rule: "Books Open Library can match (most).", data: "Open Library", applies: null, effort: "Medium", note: "This is the P2 enrichment step: it gives the long tail a reading time." },
  { id: "P4", name: "Awards and honors", section: "The book in its world", status: "live", what: "Prizes the book won.", rule: "Books with awards in Wikidata, or listed in a guide.", data: "Wikidata (award received)", applies: (b) => !!(enrichmentFor(b.id)?.awards?.length || guideFor(b.slug)?.awards?.length), example: "to-kill-a-mockingbird", effort: "Small" },
  { id: "P5", name: "Adaptations", section: "The book in its world", status: "live", what: "Films and series made from it, for a watch-after night.", rule: "Books with adaptations in Wikidata.", data: "Wikidata", applies: (b) => !!enrichmentFor(b.id)?.adaptations?.length, example: "the-great-gatsby", effort: "Small" },
  { id: "P6", name: "Chapter pace", section: "Discussion questions", status: "proposed", what: "Dialogue share and sentence length per chapter, so a club sees where the book slows down.", rule: "Analyzed public domain books.", data: "Text analysis", applies: (b) => !!analysis(b), effort: "Small" },
  { id: "P7", name: "Sentence fingerprint", section: "Is it right for us?", status: "live", what: "The spread of sentence lengths, against the analyzed book whose sentences differ most (Gatsby-short vs. Frankenstein-long).", rule: "Analyzed public domain books.", data: "Text analysis", applies: (b) => !!analysis(b), example: "the-great-gatsby", effort: "Small" },
  { id: "P8", name: "First lines", section: "Is it right for us?", status: "live", what: "The opening sentence, to taste the voice before choosing.", rule: "Public domain books we have analyzed (no quoting in-copyright books).", data: "Project Gutenberg text", applies: (b) => !!analysis(b)?.first_line, example: "anne-of-green-gables", effort: "Small" },
  { id: "P9", name: "Word in context", section: "Inside the book", status: "proposed", what: "Type a word and see where it peaks across the book (“whale” in Moby-Dick), with short passages.", rule: "Public domain books only.", data: "Project Gutenberg text", applies: isPublicDomain, effort: "Large" },
  { id: "P10", name: "Printable club guide", section: "Discussion questions", status: "proposed", what: "A one-page print layout: summary, questions, kids notes.", rule: "Books with a club guide.", data: "Guide", applies: hasGuide, effort: "Small" },
  { id: "P11", name: "Vocabulary sheet for kids", section: "Discussion questions", status: "live", what: "A printable sheet of words to know, with space to write what each means. Linked from M17 on kids books.", rule: "Analyzed books flagged for kids or on kids’ lists.", data: "Text analysis", applies: (b) => !!analysis(b) && readWithKids(b), example: "anne-of-green-gables", effort: "Small" },
  { id: "P12", name: "Questions clubs asked", section: "Discussion questions", status: "live", what: "Questions real clubs wrote on their meeting records for this book, alongside ours.", rule: "Books a club has recorded with questions.", data: "Club meeting records", applies: null, effort: "Small" },
  { id: "P13", name: "Read next, from clubs", section: "Clubs and copies", status: "proposed", what: "What clubs that read this went on to read.", rule: "Books with club records followed by another meeting.", data: "Club meeting records", applies: null, effort: "Small" },
  { id: "P14", name: "Help us choose", section: "Clubs and copies", status: "live", what: "A card on every page: put two to four candidate books side by side (/books/choose) and send members one link to vote.", rule: "Every book.", data: "Votes by link, one per browser, no sign-up (migration 0012)", applies: () => true, example: "the-great-gatsby", effort: "Medium" },
  { id: "P15", name: "Compare two books", section: "Is it right for us?", status: "proposed", what: "Length, difficulty, lists and kids notes for two candidates in one view.", rule: "Every book; richest for analyzed ones.", data: "Everything above", applies: () => true, effort: "Medium" },
  { id: "P16", name: "Which translation?", section: "Clubs and copies", status: "proposed", what: "For translated classics: the free public domain translation we analyzed and the modern ones clubs usually buy.", rule: "Translated books (War and Peace, The Odyssey, Don Quixote…).", data: "Written per book", applies: null, effort: "Medium" },
  { id: "P17", name: "Audiobook length", section: "Is it right for us?", status: "proposed", what: "Running time of the free LibriVox recording, for clubs that listen.", rule: "Public domain books with a LibriVox recording.", data: "LibriVox API", applies: null, effort: "Small" },
  { id: "P18", name: "Word stats for in-copyright books", section: "Is it right for us?", status: "live", what: "Length, reading grade, vocabulary, a mood arc and the most-named people for in-copyright books, from HathiTrust's per-page word counts (never the text). They fill M8, M10, M14–M17 and the in-depth analysis page.", rule: "In-copyright books matched to a HathiTrust volume.", data: "HathiTrust Extracted Features (per-page word counts)", applies: (b) => analysis(b)?.method === "word-counts", example: "to-kill-a-mockingbird", effort: "Large" },
  { id: "P19", name: "Themes shelf", section: "Should we read it?", status: "live", what: "Theme chips (from guides) and genre chips (from Wikidata); each links to a shelf of every book sharing it (/books/themes) once three books do.", rule: "Books with a guide or a Wikidata genre. Shown inside M3 when there is a guide.", data: "Guides, Wikidata genres", applies: (b) => !!guideFor(b.slug) || !!enrichmentFor(b.id)?.genres?.length, example: "anne-of-green-gables", effort: "Medium" },
  { id: "P20", name: "Where it sits on the map of books", section: "Should we read it?", status: "live", what: "An interactive map of all books linked by shared lists, centered on this one.", rule: "Books on two or more lists (the whole map is at /books/map).", data: "Lists", applies: (b) => b.l.length >= 2, example: "the-great-gatsby", effort: "Large" },
];

/** How many books each module appears on (memoized per server instance). */
let COVERAGE: Map<string, number> | null = null;
export function moduleCoverage() {
  if (COVERAGE) return COVERAGE;
  COVERAGE = new Map(MODULES.map((m) => [m.id, m.applies ? BOOKS.filter((b) => m.applies!(b)).length : -1]));
  return COVERAGE;
}

/** Kinds of book, and which modules each kind gets today. */
export const BOOK_KINDS: { name: string; test: (b: Book) => boolean; example: string }[] = [
  { name: "Public domain, analyzed, with a guide", test: (b) => !!analysis(b) && hasGuide(b), example: "anne-of-green-gables" },
  { name: "Public domain, not yet analyzed", test: (b) => isPublicDomain(b) && !analysis(b), example: "pride-and-prejudice" },
  { name: "In copyright, with a guide", test: (b) => !isPublicDomain(b) && hasGuide(b), example: "to-kill-a-mockingbird" },
  { name: "In copyright, on 2 or more lists", test: (b) => !isPublicDomain(b) && !hasGuide(b) && b.l.length >= 2, example: "1984" },
  { name: "In copyright, on one list", test: (b) => !isPublicDomain(b) && !hasGuide(b) && b.l.length === 1, example: "the-anxious-generation" },
];
