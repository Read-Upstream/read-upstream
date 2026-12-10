import found from "@/data/book-covers.json";

/**
 * A cover found by scripts/find_covers.py (GitHub Action `book-covers`) for a book the catalog has none for.
 * Keyed by catalog book id, or "m:<id>" for a read-a-thon. The newest edition's cover from Open Library or Google
 * Books; failing those Internet Archive, Wikidata/Commons, Library of Congress, then a theme picture.
 * `cr` is the credit a Commons licence needs.
 */
export type FoundCover = {
  u: string;
  s: string;
  /** Edition year, when known (the newest edition wins). */
  y?: number;
  /** Shape: width / height, measured from the picture. */
  r?: number;
  p?: string;
  cr?: string;
};
const FOUND = found as Record<string, FoundCover>;

export function foundCover(key: string | number): FoundCover | null {
  return FOUND[String(key)] ?? null;
}

/** Every found cover that carries a licence credit, for /books/cover-credits. */
export function creditedCovers(): [string, FoundCover][] {
  return Object.entries(FOUND).filter(([, c]) => c.cr);
}

/** Open Library cover URLs come in sizes; other sources have one size. */
export function sized(url: string, size: "S" | "M" | "L" = "M") {
  return url.startsWith("https://covers.openlibrary.org/") ? url.replace(/-[SML]\.jpg/, `-${size}.jpg`) : url;
}

/** A catalog book's cover: the newest edition's the `book-covers` run found, else the catalog's own, else by ISBN. */
export function catalogCover(b: { id: number; c?: number | null; isbn?: string | null }, size: "S" | "M" | "L" = "M") {
  const f = foundCover(b.id);
  return (f ? sized(f.u, size) : null) ?? coverFromId(b.c, size) ?? coverFromIsbn(b.isbn, size);
}

export type CoverShape = "portrait" | "square" | "landscape";
/** The frame a cover picture fits: most books are 2:3, board and picture books are often square or wide. */
export function shapeOf(ratio: number | null | undefined): CoverShape | undefined {
  if (!ratio) return undefined;
  return ratio >= 1.15 ? "landscape" : ratio >= 0.85 ? "square" : "portrait";
}
/** The measured shape of a catalog book's (or "m:<id>" read-a-thon's) found cover. */
export function coverShape(key: string | number) {
  return shapeOf(foundCover(key)?.r);
}

export function coverFromId(id?: number | null, size: "S" | "M" | "L" = "M") {
  return id ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : null;
}

export function coverFromIsbn(isbn?: string | null, size: "S" | "M" | "L" = "M") {
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg?default=false` : null;
}

/** Google Books, the second step when Open Library has no cover. Works without a key; GOOGLE_BOOKS_API_KEY raises the daily limit. */
export async function googleCover(title: string, author?: string | null, cache = false): Promise<string | null> {
  try {
    const surname = (author ?? "").split(/,| and | with | & /)[0].trim().split(/\s+/).pop() ?? "";
    const params = new URLSearchParams({
      q: `intitle:"${title.replace(/[":(].*$/, "").trim()}"${surname ? ` inauthor:${surname}` : ""}`,
      maxResults: "5",
      printType: "books",
      fields: "items(volumeInfo(title,imageLinks))",
    });
    if (process.env.GOOGLE_BOOKS_API_KEY) params.set("key", process.env.GOOGLE_BOOKS_API_KEY);
    const res = await fetch(`https://www.googleapis.com/books/v1/volumes?${params}`, {
      signal: AbortSignal.timeout(2500),
      ...(cache ? { cache: "force-cache" as const, next: { revalidate: 60 * 60 * 24 * 30 } } : {}),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { items?: { volumeInfo?: { imageLinks?: { thumbnail?: string } } }[] };
    const img = j.items?.find((i) => i.volumeInfo?.imageLinks?.thumbnail)?.volumeInfo?.imageLinks?.thumbnail;
    return img ? img.replace("http://", "https://").replace("&edge=curl", "") : null;
  } catch {
    return null;
  }
}

/** Find a cover and author for a title typed at a meeting: Open Library, then Google Books. */
export async function lookupBook(
  title: string,
): Promise<{ author: string | null; cover_url: string | null }> {
  try {
    const url =
      "https://openlibrary.org/search.json?" +
      new URLSearchParams({ q: title, fields: "title,author_name,cover_i", limit: "5" });
    const res = await fetch(url, {
      headers: { "User-Agent": "ReadUpstream/1.0 (readupstream.org)" },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return { author: null, cover_url: null };
    const data = (await res.json()) as {
      docs?: { title: string; author_name?: string[]; cover_i?: number }[];
    };
    const doc = data.docs?.find((d) => d.cover_i) ?? data.docs?.[0];
    const author = doc?.author_name?.[0] ?? null;
    return { author, cover_url: coverFromId(doc?.cover_i) ?? (await googleCover(title, author)) };
  } catch {
    return { author: null, cover_url: await googleCover(title) };
  }
}

/** Cover for a known title and author: Open Library, then Google Books, each cached for a month. Null if none or too slow. */
export async function cachedCover(title: string, author: string): Promise<string | null> {
  try {
    const url =
      "https://openlibrary.org/search.json?" +
      new URLSearchParams({ title, author: author.split(/ and | with /)[0], fields: "cover_i", limit: "1" });
    const res = await fetch(url, {
      headers: { "User-Agent": "ReadUpstream/1.0 (readupstream.org)" },
      signal: AbortSignal.timeout(2500),
      cache: "force-cache",
      next: { revalidate: 60 * 60 * 24 * 30 },
    });
    const j = res.ok ? ((await res.json()) as { docs?: { cover_i?: number }[] }) : {};
    return coverFromId(j.docs?.[0]?.cover_i ?? null) ?? (await googleCover(title, author, true));
  } catch {
    return googleCover(title, author, true);
  }
}
