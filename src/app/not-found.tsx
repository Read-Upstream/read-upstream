import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/**
 * Every missing page: a mistyped link, an old club address, a meeting that was removed. Inside the site's header and
 * footer, with the three places a new member is most likely looking for (Jordan, 15 Dec: first impression for Micah).
 */
export default function NotFound() {
  return (
    <div className="page page-form py-12">
      <PageTitle
        title="We can’t find that page"
        lead="The link may have a typo, or the page has moved. If someone sent it to you, ask them for it again."
      />
      <div className="flex flex-wrap gap-3">
        <Link href="/" className="btn-primary">Go to the home page</Link>
        <Link href="/clubs" className="btn-secondary">Find a book club</Link>
        <Link href="/me" className="btn-secondary">Your clubs</Link>
      </div>
    </div>
  );
}
