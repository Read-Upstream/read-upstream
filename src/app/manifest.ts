import type { MetadataRoute } from "next";
import { BRAND } from "@/design/brand";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Read Upstream",
    short_name: "Read Upstream",
    description: "Everything a book club needs, free forever.",
    start_url: "/me",
    display: "standalone",
    theme_color: BRAND.ink,
    background_color: BRAND.paper,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
