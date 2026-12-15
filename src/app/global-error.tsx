"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import { BRAND } from "@/design/brand";

/**
 * Only when the site's own frame (header, footer) fails to load, so it can't use the site's styles: plain, in the
 * brand's paper and ink, with a way to try again (Jordan, 15 Dec). Every other error shows src/app/error.tsx.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);
  return (
    <html lang="en">
      <body style={{ margin: 0, background: BRAND.paper, color: BRAND.ink, font: "16px/1.5 Georgia, serif" }}>
        <title>Something went wrong · Read Upstream</title>
        <main style={{ maxWidth: 520, margin: "0 auto", padding: "64px 24px" }}>
          <p style={{ fontSize: 28, margin: "0 0 12px" }}>Something went wrong</p>
          <p style={{ margin: "0 0 24px" }}>Read Upstream didn&rsquo;t load properly. Trying again usually fixes it.</p>
          <button type="button" onClick={() => retry()} style={{ font: "600 16px Arial, sans-serif", padding: "12px 18px", borderRadius: 8, border: 0, background: BRAND.salmon, color: BRAND.ink, cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
