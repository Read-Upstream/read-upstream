import { coverHostAllowed } from "@/lib/cover-src";

/**
 * A book cover from Open Library (or a publisher), kept in Vercel's caches: the CDN keeps the response for a year and
 * the data cache keeps the fetched picture, so a cover is fetched from its slow source once, not once per visitor
 * (src/lib/cover-src.ts). Only the cover hosts are served, so this is not an open proxy.
 */
const YEAR = 31536000;

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u") ?? "";
  let src: URL;
  try {
    src = new URL(raw);
  } catch {
    return new Response("Bad cover address", { status: 400 });
  }
  if (src.protocol !== "https:" || !coverHostAllowed(src.host)) return new Response("Not a cover host", { status: 400 });

  let res: Response;
  try {
    res = await fetch(src, {
      headers: { "User-Agent": "ReadUpstream/1.0 (+https://readupstream.org)" },
      signal: AbortSignal.timeout(15000),
      cache: "force-cache",
      next: { revalidate: YEAR },
    });
  } catch {
    // The source is down or too slow: let the browser try it directly rather than show nothing.
    return Response.redirect(src.toString(), 302);
  }
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !type.startsWith("image/")) {
    // No cover there: the page falls back to its typographic cover. Asked again after a day.
    return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } });
  }
  return new Response(await res.arrayBuffer(), {
    headers: {
      "Content-Type": type,
      "Cache-Control": `public, max-age=${YEAR}, s-maxage=${YEAR}, immutable`,
    },
  });
}
