/**
 * Book search that forgives the way people actually type: any word order, title and author mixed ("thinketh allen"),
 * missing punctuation and accents ("charlottes web", "Les Miserables"), and a slip of the finger ("Grapes of Rath").
 * Safe on the client and the server. The catalog is searched here; books beyond it come from /api/book-search.
 */

const STOP = new Set(["a", "an", "the", "of", "and", "to", "in", "on", "for", "by", "&"]);

/** Lower case, no accents, no punctuation, "&" as "and", single spaces. */
export function fold(s: string | null | undefined) {
  return (s ?? "")
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’‘`]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** The words worth matching on. Little words count only when they are all there is ("It", "Us"). */
function words(s: string) {
  const all = fold(s).split(" ").filter(Boolean);
  const big = all.filter((w) => !STOP.has(w));
  return big.length ? big : all;
}

/** Edit distance, giving up once it passes `max` (so long titles stay cheap). Counts a swapped pair as one slip. */
function within(a: string, b: string, max: number) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < best) best = v;
    }
    if (best > max) return false;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length] <= max;
}

/** How well one typed word matches one word of a title or name: 3 exact, 2 the start of it, 1 a near miss, 0 none. */
function wordScore(q: string, w: string, last: boolean) {
  if (q === w) return 3;
  // A word still being typed matches the start of a word; any word of 3+ letters may too ("thinke", "steinb").
  if ((last || q.length >= 3) && w.startsWith(q)) return 2;
  const slips = q.length >= 8 ? 2 : q.length >= 4 ? 1 : 0;
  if (slips && within(q, w.slice(0, Math.max(q.length, Math.min(w.length, q.length + slips))), slips)) return 1;
  if (slips && within(q, w, slips)) return 1;
  return 0;
}

/**
 * How well a query matches a book, or 0 if it doesn't. Every typed word must match a word of the title or the
 * author. Whole-title matches beat starts of titles beat words found anywhere; title words beat author words.
 */
export function matchScore(query: string, title: string, author?: string | null) {
  const qf = fold(query);
  if (qf.length < 2) return 0;
  const tf = fold(title);
  const af = fold(author);
  const qs = words(query);
  const ts = tf.split(" ").filter(Boolean);
  const as = af.split(" ").filter(Boolean);
  let total = 0;
  for (let i = 0; i < qs.length; i++) {
    const last = i === qs.length - 1;
    let best = 0;
    for (const w of ts) best = Math.max(best, wordScore(qs[i], w, last) * 1.2);
    for (const w of as) best = Math.max(best, wordScore(qs[i], w, last));
    if (best === 0) return 0;
    total += best;
  }
  const bare = (s: string) => s.replace(/^(the|a|an) /, "");
  if (bare(tf) === bare(qf)) total += 20;
  else if (bare(tf).startsWith(bare(qf)) || tf.startsWith(qf)) total += 10;
  else if (` ${tf} `.includes(` ${qf} `)) total += 5;
  if (`${tf} ${af}`.startsWith(qf)) total += 3;
  return total;
}

/** A title without an edition's subtitle, series note or "by <author>" tacked on. */
export function mainTitle(title: string) {
  return title.split(/[:(/]| - | – /)[0].replace(/\s+by\s+.*$/i, "").trim() || title;
}

/** The same book twice? Main title plus the author's surname. */
export function sameBookKey(title: string, author?: string | null) {
  const main = fold(mainTitle(title)).replace(/^(the|a|an) /, "");
  const surname = fold((author ?? "").split(/,| and | with | & /)[0]).split(" ").pop() ?? "";
  return `${main}|${surname}`;
}

/** A book found beyond the catalog, by Open Library or Google Books. */
export type FoundBook = { title: string; author: string; year?: number; cover?: string; source: "ol" | "gb" };

const SMALL = new Set(["a", "an", "the", "of", "and", "or", "to", "in", "on", "for", "by", "at", "as", "but", "nor", "with"]);

/** Library records often keep only the first letter capital ("The collapse of parenting"); give those title case. */
export function tidyCase(title: string) {
  if (title !== title[0] + title.slice(1).toLowerCase()) return title;
  return title.replace(/[A-Za-z][^\s]*/g, (w, i: number) => (i === 0 || !SMALL.has(w.toLowerCase()) ? w[0].toUpperCase() + w.slice(1) : w));
}

/** A raw result from one source, with how much it is read (editions, reading logs or ratings). */
export type Candidate = FoundBook & { pop: number };

/** Not the book itself: summaries, study guides and the like, unless that's what was asked for. */
const NOT_THE_BOOK =
  /\b(summary|summaries|study guide|sparknotes|cliffs ?notes|workbook|guidebook|analysis of|notes on|quicklet|trivia|coloring book)\b/i;

/**
 * One row per book from both sources' results: editions collapse into the most-read one (its title, year and
 * cover, else any cover found), summaries and guides drop out, and only books whose title or author match what was
 * typed stay. Best match first, then the most read.
 */
export function mergeFound(query: string, ol: Candidate[], gb: Candidate[], limit = 8): FoundBook[] {
  const wantsGuides = NOT_THE_BOOK.test(query);
  const rows = new Map<string, { best: Candidate; pop: number; score: number; cover?: string; order: number }>();
  let order = 0;
  // Interleave so the top of each source's own ranking comes first.
  const all = Array.from({ length: Math.max(ol.length, gb.length) }, (_, i) => [ol[i], gb[i]]).flat();
  for (const b of all) {
    if (!b) continue;
    if (!wantsGuides && (NOT_THE_BOOK.test(b.title) || NOT_THE_BOOK.test(b.author))) continue;
    const score = matchScore(query, b.title, b.author);
    if (!score) continue;
    const key = sameBookKey(b.title, b.author);
    const row = rows.get(key);
    if (!row) {
      rows.set(key, { best: b, pop: b.pop, score, cover: b.cover, order: order++ });
      continue;
    }
    row.pop += b.pop;
    row.score = Math.max(row.score, score);
    row.cover ??= b.cover;
    if (b.pop > row.best.pop) {
      row.best = b;
      if (b.cover) row.cover = b.cover;
    }
  }
  return [...rows.values()]
    // A whole-title match first; otherwise the sources' own sense of the book people mean: the most read.
    .sort((x, y) => +(y.score >= 20) - +(x.score >= 20) || y.pop - x.pop || y.score - x.score || x.order - y.order)
    .slice(0, limit)
    .map(({ best, cover }) => ({
      title: tidyCase(mainTitle(best.title)),
      author: best.author,
      year: best.year,
      cover,
      source: best.source,
    }));
}
