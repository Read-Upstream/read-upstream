export function coverFromId(id?: number | null, size: "S" | "M" | "L" = "M") {
  return id ? `https://covers.openlibrary.org/b/id/${id}-${size}.jpg` : null;
}

export function coverFromIsbn(isbn?: string | null, size: "S" | "M" | "L" = "M") {
  return isbn ? `https://covers.openlibrary.org/b/isbn/${isbn}-${size}.jpg?default=false` : null;
}

/** Find a cover and author on Open Library for a title typed at a meeting. */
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
    return {
      author: doc?.author_name?.[0] ?? null,
      cover_url: coverFromId(doc?.cover_i),
    };
  } catch {
    return { author: null, cover_url: null };
  }
}
