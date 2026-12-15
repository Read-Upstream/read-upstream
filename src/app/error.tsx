"use client";

import { useEffect } from "react";
import * as Sentry from "@sentry/nextjs";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

/**
 * When a page breaks: the site's own header and footer stay, with a way to try again and a way home, instead of the
 * bare default error screen (Jordan, 15 Dec). Nothing typed into a form is lost by Try again; it re-renders the page.
 */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
    Sentry.captureException(error);
  }, [error]);
  const ref = error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
  return (
    <div className="page page-form py-12">
      <PageTitle
        title="Something went wrong"
        lead="This page didn’t load properly. Trying again usually fixes it. If it keeps happening, let the person who invited you know."
      />
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => retry()} className="btn-primary">Try again</button>
        <Link href="/" className="btn-secondary">Go to the home page</Link>
      </div>
      {ref && <p className="mt-6 text-xs text-fg-muted">Reference: {ref}</p>}
    </div>
  );
}
