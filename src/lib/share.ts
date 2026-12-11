import type { Metadata } from "next";
import { SITE } from "@/lib/site";

/**
 * What a page says when its link is shared (iMessage, WhatsApp, Facebook, X, LinkedIn, Slack, Discord) and
 * which address search engines treat as the page's own. Next.js replaces `openGraph` and `twitter` whole
 * rather than merging them with the layout's, so every page that sets its own goes through here to keep the
 * site name, the large picture card and the canonical address. The picture itself is the segment's
 * `opengraph-image.tsx` (src/lib/og.tsx).
 */
export function shareMeta({
  path,
  title,
  description,
  ...rest
}: { path: string; title?: string; description?: string } & Omit<Metadata, "title" | "description" | "openGraph" | "twitter" | "alternates">): Metadata {
  return {
    ...(title ? { title } : {}),
    ...(description ? { description } : {}),
    ...rest,
    alternates: { canonical: path },
    openGraph: {
      siteName: SITE.name,
      type: "website",
      locale: "en_US",
      url: path,
      ...(title ? { title } : {}),
      ...(description ? { description } : {}),
    },
    twitter: { card: "summary_large_image", ...(title ? { title } : {}), ...(description ? { description } : {}) },
  };
}
