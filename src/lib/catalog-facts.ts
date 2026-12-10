/**
 * Facts the catalog (/lists) filters on: genre, era, where a book is from, length, fiction or nonfiction,
 * and whether it is free to read. Computed on the server from books.json, book-genres.json and
 * book-enrichment.json, then sent to the page as a small table so the browser never loads the enrichment file.
 */
import genres from "@/data/book-genres.json";
import { enrichmentFor, type Enrichment } from "@/lib/book-enrichment";
import { GENRES } from "@/lib/genres";
import { type BookRow, isPublicDomain, publicDomainYear } from "@/lib/books";

/** Compact facts for one book. Missing values are left out. */
export type Facts = {
  /** Genre code from GENRES. */
  g?: string;
  /** Era id from ERAS. */
  e?: string;
  /** Region ids from REGIONS (a book can be from more than one). */
  r?: string[];
  /** Length id from LENGTHS. */
  n?: string;
  /** Kind id from KINDS. */
  k?: string;
  /** Free to read: public domain in the US, or a free Gutenberg edition. */
  f?: 1;
};

export type Option = { id: string; label: string };

export const GENRE_OPTIONS: Option[] = GENRES.map((g) => ({ id: g.code, label: g.label }));

export const ERAS: (Option & { to: number })[] = [
  { id: "ancient", label: "Ancient (before 500)", to: 499 },
  { id: "medieval", label: "Medieval and Renaissance (500 to 1599)", to: 1599 },
  { id: "1600s", label: "1600s and 1700s", to: 1799 },
  { id: "1800s", label: "1800s", to: 1899 },
  { id: "1900s", label: "1900 to 1945", to: 1945 },
  { id: "1946", label: "1946 to 1999", to: 1999 },
  { id: "2000s", label: "2000 to today", to: Infinity },
];

export const LENGTHS: (Option & { to: number })[] = [
  { id: "short", label: "Short (under 200 pages)", to: 199 },
  { id: "medium", label: "Medium (200 to 399 pages)", to: 399 },
  { id: "long", label: "Long (400 to 599 pages)", to: 599 },
  { id: "xl", label: "Very long (600 pages or more)", to: Infinity },
];

export const KINDS: Option[] = [
  { id: "fiction", label: "Fiction" },
  { id: "nonfiction", label: "Nonfiction" },
  { id: "verse", label: "Poetry, plays and myth" },
];

export const REGIONS: Option[] = [
  { id: "us", label: "United States" },
  { id: "uk", label: "Britain and Ireland" },
  { id: "fr", label: "France" },
  { id: "de", label: "Germany and Austria" },
  { id: "ru", label: "Russia" },
  { id: "eu", label: "Rest of Europe" },
  { id: "classical", label: "Ancient Greece and Rome" },
  { id: "commonwealth", label: "Canada, Australia and New Zealand" },
  { id: "latam", label: "Latin America" },
  { id: "asia", label: "Asia" },
  { id: "mea", label: "Middle East and Africa" },
];

/** Wikidata country labels to regions. Checked in order; the first pattern that matches wins. */
const REGION_RULES: [RegExp, string][] = [
  [/ancient greece|classical athens|sparta|roman (empire|republic|kingdom)|ancient rome|byzantine|macedon/i, "classical"],
  [/united states|^usa$|confederate states|thirteen colonies|colonial america/i, "us"],
  [/united kingdom|great britain|england|scotland|wales|ireland|british empire/i, "uk"],
  [/france|french/i, "fr"],
  [/german|prussia|bavaria|austria|cisleithania|weimar|holy roman empire|saxony|hesse|württemberg|hanover/i, "de"],
  [/russia|soviet/i, "ru"],
  [/canada|australia|new zealand/i, "commonwealth"],
  [/mexico|brazil|argentina|chile|colombia|peru|cuba|venezuela|uruguay|guatemala|dominican|puerto rico|nicaragua|ecuador|bolivia|paraguay|haiti|jamaica|trinidad|barbados/i, "latam"],
  [/china|qing|ming dynasty|japan|india|british raj|korea|vietnam|pakistan|bangladesh|sri lanka|indonesia|philippines|thailand|taiwan|tibet|mongolia|burma|myanmar|malaysia|singapore|nepal|cambodia|laos/i, "asia"],
  [/israel|palestine|iran|persia|iraq|turkey|ottoman|egypt|lebanon|syria|saudi|arab|afghanistan|nigeria|kenya|south africa|ghana|ethiopia|algeria|morocco|tunisia|senegal|zimbabwe|rhodesia|uganda|tanzania|somalia|sudan|congo|cameroon|libya|jordan|yemen|mali|botswana|zambia|malawi|rwanda|kingdom of judah|kingdom of israel|babylon|assyria/i, "mea"],
  [/italy|spain|portugal|netherlands|belgium|denmark|norway|sweden|iceland|finland|poland|czech|bohemia|slovakia|hungary|switzerland|greece|ukraine|romania|bulgaria|serbia|croatia|yugoslavia|bosnia|slovenia|albania|lithuania|latvia|estonia|belarus|venice|florence|tuscany|papal states|milan|genoa|sicily|naples|castile|aragon|habsburg|luxembourg|malta|cyprus|kingdom of the two sicilies|denmark-norway/i, "eu"],
];

/** Language as a last resort, when it pins down a region (English alone does not). */
const LANGUAGE_REGION: Record<string, string> = {
  "American English": "us",
  "British English": "uk",
  French: "fr",
  German: "de",
  Russian: "ru",
  "Ancient Greek": "classical",
  Latin: "classical",
  Italian: "eu",
  Danish: "eu",
  Swedish: "eu",
  Norwegian: "eu",
  Dutch: "eu",
  Polish: "eu",
  Czech: "eu",
  Hungarian: "eu",
  Finnish: "eu",
  Icelandic: "eu",
  "Old Norse": "eu",
  Japanese: "asia",
  Chinese: "asia",
  "Classical Chinese": "asia",
  Sanskrit: "asia",
  Hebrew: "mea",
  Arabic: "mea",
  Persian: "mea",
};

export function regionOf(label: string): string | null {
  for (const [re, id] of REGION_RULES) if (re.test(label)) return id;
  return null;
}

function regionsFor(e: Enrichment | null): string[] {
  const from = (labels?: string[]) => [...new Set((labels ?? []).map(regionOf).filter((r): r is string => !!r))];
  const origin = from(e?.origin);
  if (origin.length) return origin;
  const author = from(e?.authorCountry);
  if (author.length) return author.slice(0, 1);
  const lang = e?.language ? LANGUAGE_REGION[e.language] : undefined;
  return lang ? [lang] : [];
}

export function eraOf(y: number | null | undefined) {
  if (y === null || y === undefined) return undefined;
  return ERAS.find((e) => y <= e.to)?.id;
}

export function lengthOf(pages: number | null | undefined) {
  if (!pages || pages < 8) return undefined;
  return LENGTHS.find((l) => pages <= l.to)?.id;
}

const FICTION = new Set(["L", "S", "M", "H"]);
const NONFICTION = new Set(["T", "B", "C", "I", "P"]);
const NONFICTION_WORDS = /non-?fiction|biograph|memoir|essay|treatise|history book|reference work|textbook|encyclopedia|self-help|juvenile literature/i;
const VERSE_WORDS = /poe(m|try)|verse|nursery rhyme|play\b|drama|tragedy|comedy|myth/i;

export function kindOf(genre: string | undefined, labels: string[] = []): string | undefined {
  if (!genre) return undefined;
  if (FICTION.has(genre)) return "fiction";
  if (NONFICTION.has(genre)) return "nonfiction";
  if (genre === "V") return "verse";
  // Kids and YA: fiction unless Wikidata or Open Library says otherwise.
  const text = labels.join(" | ");
  if (/fiction|novel|fairy tale|fantasy|picture book/i.test(text) && !/non-?fiction/i.test(text)) return "fiction";
  if (NONFICTION_WORDS.test(text)) return "nonfiction";
  if (VERSE_WORDS.test(text)) return "verse";
  return "fiction";
}

const GENRE = genres as Record<string, string>;

/** Audible hours to pages, at about 30 pages an hour. Only when there is no page count. */
const PAGES_PER_HOUR = 30;

export function factsFor(b: BookRow): Facts {
  const e = enrichmentFor(b.id);
  const g = GENRE[String(b.id)];
  const pages = e?.pages ?? e?.wdPages ?? (b.hrs ? Math.round(b.hrs * PAGES_PER_HOUR) : undefined);
  const out: Facts = {};
  if (g) out.g = g;
  const era = eraOf(b.y);
  if (era) out.e = era;
  const r = regionsFor(e);
  if (r.length) out.r = r;
  const n = lengthOf(pages);
  if (n) out.n = n;
  const k = kindOf(g, [...(e?.genres ?? []), ...(e?.olSubjects ?? [])]);
  if (k) out.k = k;
  if (isPublicDomain(b) || e?.gutenberg || e?.olGutenberg) out.f = 1;
  return out;
}

/** Facts for a book that came in from a club, from what Open Library knows about it. */
export function clubFacts(c: { y: number | null; pages: number | null; genre: string | null; subjects: string[] }): Facts {
  const out: Facts = {};
  if (c.genre) out.g = c.genre;
  const era = eraOf(c.y);
  if (era) out.e = era;
  const n = lengthOf(c.pages);
  if (n) out.n = n;
  const k = kindOf(c.genre ?? undefined, c.subjects);
  if (k) out.k = k;
  if (c.y !== null && c.y <= publicDomainYear()) out.f = 1;
  return out;
}

/** A best guess at a GENRES code from Open Library subjects. Null when nothing fits. */
export function genreFromSubjects(subjects: string[]): string | null {
  const s = subjects.join(" | ").toLowerCase();
  if (!s) return null;
  const rules: [RegExp, string][] = [
    [/young adult|teen/, "Y"],
    [/picture books|juvenile fiction|children's stories|board books|juvenile literature|children's fiction/, "K"],
    [/science fiction|fantasy|dystopia/, "S"],
    [/detective|mystery|thriller|suspense|crime fiction|espionage fiction|spy stories/, "M"],
    [/historical fiction|fiction, historical|war stories/, "H"],
    [/biography|autobiography|memoir|personal narratives/, "B"],
    [/poetry|drama|plays|mythology|epic/, "V"],
    [/fiction|novel/, "L"],
    [/parenting|self-help|success|business|personal finance|health|cooking|marriage|family relationships/, "P"],
    [/religion|theology|philosophy|christian|ethics|spiritual|bible/, "I"],
    [/science|physics|biology|evolution|mathematics|astronomy|medicine|genetics|psychology|neuroscience|chemistry/, "C"],
    [/history|politics|war|economics|social|military|united states|world war|civilization|espionage|intelligence/, "T"],
  ];
  for (const [re, code] of rules) if (re.test(s)) return code;
  return null;
}
