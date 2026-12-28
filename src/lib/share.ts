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
  preview,
  image,
  ...rest
}: {
  path: string;
  title?: string;
  /** For search engines: can run to a couple of sentences. */
  description?: string;
  /**
   * What the link preview says under the title, if not `description`. Links are shared bare (Jordan, 12 Dec), so
   * WhatsApp, Slack and Gmail show this above the link: keep it to one short line, never a page's own paragraph.
   */
  preview?: string;
  /** The picture, for a page whose segment has no `opengraph-image.tsx` that fits. */
  image?: { url: string; width: number; height: number; alt: string };
} & Omit<Metadata, "title" | "description" | "openGraph" | "twitter" | "alternates">): Metadata {
  const card = preview ?? description;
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
      ...(card ? { description: card } : {}),
      ...(image ? { images: [image] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      ...(title ? { title } : {}),
      ...(card ? { description: card } : {}),
      ...(image ? { images: [image] } : {}),
    },
  };
}
