import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Read Upstream",
    short_name: "Read Upstream",
    description: "Everything a book club needs, free forever.",
    start_url: "/",
    display: "standalone",
    theme_color: "#1E2E3A",
    background_color: "#F6F1E7",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
