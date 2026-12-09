/** Types of books for a club's reading mix. Codes match src/data/book-genres.json. */
export const GENRES = [
  { code: "L", label: "Literary fiction" },
  { code: "S", label: "Sci-fi and fantasy" },
  { code: "M", label: "Mystery and thriller" },
  { code: "H", label: "Historical fiction" },
  { code: "K", label: "Kids" },
  { code: "Y", label: "Middle grade and YA" },
  { code: "T", label: "History and current affairs" },
  { code: "B", label: "Biography and memoir" },
  { code: "C", label: "Science" },
  { code: "I", label: "Ideas and religion" },
  { code: "P", label: "Practical and family" },
  { code: "V", label: "Poetry, drama and myth" },
] as const;

export type GenreCode = (typeof GENRES)[number]["code"];
export type Mix = { targets: Partial<Record<GenreCode, number>> };

export const genreLabel = (code: string) => GENRES.find((g) => g.code === code)?.label ?? "Other";

/** A starting point for the mix editor. */
export function defaultMix(kids: boolean): Mix {
  return kids ? { targets: { K: 50, Y: 50 } } : { targets: { L: 40, T: 20, B: 20, C: 20 } };
}

/** Whole-number shares that add up to 100, at least 5 each, at most 12 types. */
export function cleanMix(input: unknown): Mix | string {
  const t = (input as Mix | null)?.targets;
  if (!t || typeof t !== "object") return "Choose at least one type of book.";
  const out: Partial<Record<GenreCode, number>> = {};
  for (const g of GENRES) {
    const v = Math.round(Number((t as Record<string, unknown>)[g.code] ?? 0));
    if (v > 0) out[g.code] = v;
  }
  const vals = Object.values(out) as number[];
  if (!vals.length) return "Choose at least one type of book.";
  if (vals.some((v) => v < 5 || v > 100)) return "Give each type between 5% and 100%.";
  const sum = vals.reduce((a, b) => a + b, 0);
  if (sum !== 100) return `The shares add up to ${sum}%. Make them add up to 100%.`;
  return { targets: out };
}
