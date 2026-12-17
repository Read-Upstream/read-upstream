import bom from "@/data/editions/book-of-mormon/index.json";

/**
 * Read-a-thon editions: a book's full text in the same sessions as its read-a-thon, with word help, name sounds,
 * tidbits, a story-so-far line and a question at each break. Built by scripts/build_editions.py from
 * data/editions/<id>/ (see that script for the files). Each session is its own JSON file so a page loads one session.
 */
export type Seg = [string] | [string, "w", number] | [string, "n", string];
export type Tidbit = { kind: "history" | "word" | "look" | "evidence"; title: string; text: string; sources: string[] };
export type Block =
  | { t: "book"; title: string; heading: string }
  | { t: "chapter"; book: string; n: number; heading: string }
  | { t: "v"; ref: string; v: number; s: Seg[] }
  | ({ t: "tidbit" } & Tidbit)
  | { t: "pass"; reader: number; minute: number };

export type SessionSummary = { n: number; label: string; difficulty: number; storySoFar: string; words: number; minutes: number };
export type GlossaryWord = { id: number; word: string; def: string; say?: string };

export type Session = SessionSummary & {
  edition: string;
  setup: string;
  question: { q: string; a: string };
  handoffs: number;
  names: { name: string; say: string }[];
  glossary: GlossaryWord[];
  blocks: Block[];
};

export type Edition = {
  id: string;
  readAThon: string;
  title: string;
  subtitle: string;
  about: string;
  textNote: string;
  textSource: string;
  independent: string;
  credits: string;
  oldWords: [string, string][];
  titlePage?: { subtitle: string; text: string[]; translatedBy: string };
  witnesses: { title: string; text: string }[];
  names: string;
  words: number;
  tidbits: number;
  glossarySize: number;
  sessions: SessionSummary[];
};

export const EDITIONS = [bom as unknown as Edition];

export function getEdition(id: string) {
  return EDITIONS.find((e) => e.id === id);
}

/** The edition that follows a read-a-thon, if there is one. */
export function editionFor(readAThon: string) {
  return EDITIONS.find((e) => e.readAThon === readAThon);
}

export async function getSession(id: string, n: number): Promise<Session | undefined> {
  const e = getEdition(id);
  if (!e || !e.sessions.some((s) => s.n === n)) return undefined;
  const mod = await import(`@/data/editions/${id}/${n}.json`);
  return (mod.default ?? mod) as Session;
}

export const TIDBIT_LABEL: Record<Tidbit["kind"], string> = {
  history: "Real history",
  word: "Word story",
  look: "Look closer",
  evidence: "Evidence",
};

export function editionPath(e: Pick<Edition, "readAThon">, n?: number) {
  return `/read-a-thons/${e.readAThon}/edition${n ? `/${n}` : ""}`;
}
