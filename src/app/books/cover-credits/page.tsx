import Link from "next/link";
import type { Metadata } from "next";
import { Cover } from "@/components/Cover";
import { bookById, bookHref } from "@/lib/books";
import { MARATHONS } from "@/lib/marathons";
import { creditedCovers } from "@/lib/covers";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Cover picture credits",
  description: "Credits for the openly licensed pictures Read Upstream uses as covers.",
};

/** Every cover picture whose licence asks for credit (Wikimedia Commons), with a link to its source. */
export default function CoverCreditsPage() {
  const rows = creditedCovers().map(([key, c]) => {
    const m = key.startsWith("m:") ? MARATHONS.find((x) => `m:${x.id}` === key) : null;
    const b = m ? null : bookById(Number(key));
    return { key, c, title: m?.title ?? b?.t ?? key, href: m ? `/read-a-thons/${m.id}` : b ? bookHref(b) : null };
  });
  return (
    <div className="page page-reading py-10">
      <Breadcrumbs items={[{ label: "Books", href: "/books" }, { label: "Cover picture credits" }]} />
      <h1 className="mt-2 serif text-title">Cover picture credits</h1>
      <p className="mt-3 text-lg">
        Most covers come from Open Library, Google Books, the Internet Archive and the Library of Congress. When none of
        them has one, we use a public-domain or openly licensed picture of the book or its subject from Wikimedia Commons.
        These are those pictures and their credits.
      </p>
      {rows.length === 0 ? (
        <p className="mt-8 text-fg-muted">None yet.</p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-y border-line">
          {rows.map(({ key, c, title, href }) => (
            <li key={key} className="flex gap-4 py-4">
              <Cover src={c.u} title={title} credit={c.cr} className="w-14" />
              <div className="text-sm">
                <p className="font-semibold">{href ? <Link href={href} className="link">{title}</Link> : title}</p>
                <p className="mt-1">{c.cr}</p>
                {c.p && <p className="mt-1"><a href={c.p} className="link" rel="noopener">Source</a></p>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
