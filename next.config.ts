import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  env: {
    // Made-up family apps on /family, on preview deployments and local copies only (src/lib/family-apps.ts). Never on the live site.
    FAMILY_APP_SAMPLES: process.env.VERCEL_ENV !== "production" && (process.env.VERCEL_ENV === "preview" || process.env.FAMILY_APP_SAMPLES === "1") ? "1" : "",
  },
  experimental: {
    // My Account's tabs are prefetched in full so a click shows the page at once (Jordan, 11 Dec). A prefetched page
    // is reused for a minute (not the default five), so a change made elsewhere shows up soon even without a refresh.
    staleTimes: { static: 60 },
  },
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
    // Old club addresses (like /c/provo-dads) redirect in src/proxy.ts, from club_address_history (migration 0050).
    return [
      // "Marathons" became "Read-a-thons" (10 Dec 2026). Old links, invites and open data keep working.
      { source: "/marathons", destination: "/read-a-thons", permanent: true },
      { source: "/marathons/:path*", destination: "/read-a-thons/:path*", permanent: true },
      // The home screen steps moved to the bottom of the homepage (10 Dec 2026).
      { source: "/home-screen", destination: "/#home-screen", permanent: false },
      // My Account's Dashboard became Organizer, at /organizer (Jordan, 11 Dec). ?club= carries over.
      { source: "/me/dashboard", destination: "/organizer", permanent: true },
      // The About page was folded into the homepage (Jordan, 11 Dec).
      { source: "/about", destination: "/", permanent: true },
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
