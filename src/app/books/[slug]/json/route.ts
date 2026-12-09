import { bookBySlug, LIST_BY_ID } from "@/lib/books";
import { analysisFor, marathonFor } from "@/lib/book-page";
import { guideFor } from "@/data/book-guides";
import { SITE } from "@/lib/site";
import { enrichmentFor } from "@/lib/book-enrichment";

/** Everything on a book page as one file, reusable under CC BY 4.0. */
export async function GET(_req: Request, { params }: RouteContext<"/books/[slug]/json">) {
  const { slug } = await params;
  const b = bookBySlug(slug);
  if (!b) return new Response("Not found", { status: 404 });
  const { amz, aud, ...book } = b;
  void aud;
  const body = {
    license: "CC BY 4.0",
    attribution: `Read Upstream, ${SITE.url}/books/${b.slug}`,
    book: { ...book, buy: amz ?? null },
    lists: b.l.map((id) => LIST_BY_ID.get(id)),
    guide: guideFor(b.slug),
    text_analysis: analysisFor(b.slug),
    facts: enrichmentFor(b.id), // Wikidata (CC0) and Open Library

    marathon: marathonFor(b)?.id ?? null,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `inline; filename="${b.slug}.json"`,
    },
  });
}
