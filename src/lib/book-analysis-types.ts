/**
 * Shape of src/data/book-analysis/<slug>.json, written by scripts/analyze_text.py (method "full-text": the whole
 * public domain text from Project Gutenberg) or scripts/analyze_features.py (method "word-counts": HathiTrust's
 * per-page word counts for in-copyright books, no text, so no chapters, sentence lengths or dialogue).
 */
export type TextAnalysis = {
  slug: string;
  source: { name: string; id: number | string; title: string; url: string; edition?: string };
  /** Missing on the first twelve hand-tuned analyses, which are all full text. */
  method?: "full-text" | "word-counts";
  /** Chapters and names found automatically rather than hand-checked. */
  auto?: boolean;
  /** Pages in the scanned edition (word counts only). */
  pages?: number;
  role: "page" | "anchor";
  label: string | null;
  words: number;
  sentences: number;
  hours_silent: number;
  hours_aloud: number;
  difficulty: {
    fk_grade: number;
    words_per_sentence: number;
    median_sentence: number | null;
    long_sentence_share: number | null;
    syllables_per_word: number;
  };
  /** Share of sentences by length in words: 1–5, 6–10, 11–15, 16–20, 21–25, 26–30, 31–40, 41–50, 51+. */
  sentence_hist?: number[];
  dialogue_share: number | null;
  generated: string;
  vocabulary: {
    unique_words: number;
    ttr_1000: number | null;
    rare_share: number;
    distinctive: { w: string; n: number }[];
    words_to_know: { w: string; n: number }[];
  };
  chapters?: { n: number; label: string; title: string | null; words: number; aloud_min: number; silent_min: number }[];
  /** Opening sentence (public domain texts only). */
  first_line?: string;
  arc?: { points: number[]; chapter_marks: number[]; method: string };
  cast?: {
    nodes: { id: string; mentions: number; first_chapter: number | null; by_chapter: number[] }[];
    edges: { a: string; b: string; w: number }[];
    /** Word counts only: by_chapter holds this many equal slices of the book instead of chapters. */
    slices?: number;
    method: string;
  };
};
