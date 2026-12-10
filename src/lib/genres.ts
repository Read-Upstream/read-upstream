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
/**
 * A club's reading mix: target shares (adding up to 100) keyed by category tag id ("western-civ")
 * or, for a whole genre, its code ("L"). Mixes saved before category tags are all genre codes.
 */
export type Mix = { targets: Record<string, number> };

export const genreLabel = (code: string) => GENRES.find((g) => g.code === code)?.label ?? "Other";

/** A starting point for the mix editor. */
export function defaultMix(kids: boolean): Mix {
  return kids ? { targets: { K: 50, Y: 50 } } : { targets: { L: 40, T: 20, B: 20, C: 20 } };
}
