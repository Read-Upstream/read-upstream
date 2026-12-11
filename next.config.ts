import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: process.cwd(),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // A duplicate Provo page; the club lives at /c/provo-dads (migration 0015).
    return [
      { source: "/c/provo-dads-2/:path*", destination: "/c/provo-dads/:path*", permanent: false },
      // "Marathons" became "Read-a-thons" (10 Dec 2026). Old links, invites and open data keep working.
      { source: "/marathons", destination: "/read-a-thons", permanent: true },
      { source: "/marathons/:path*", destination: "/read-a-thons/:path*", permanent: true },
      // The home screen steps moved to the bottom of the homepage (10 Dec 2026).
      { source: "/home-screen", destination: "/#home-screen", permanent: false },
      // Connected apps live on My Events; the connect flow still returns to this path (Jordan, 10 Dec).
      { source: "/me/connections", destination: "/me#connected-apps", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
