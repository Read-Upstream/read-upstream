import Link from "next/link";
import { Fragment } from "react";

export type Crumb = { label: string; href?: string };

/**
 * Where this page sits: My Account › Dad Book Club › No. 2 (Jordan, 11 Dec). Every crumb but the last is a link;
 * the last is the page you're on. Sits at the top of the page box, above the page's own heading.
 */
export function Breadcrumbs({ items, className = "" }: { items: Crumb[]; className?: string }) {
  return (
    <nav aria-label="Breadcrumb" className={`text-sm ${className}`}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((c, i) => {
          const last = i === items.length - 1;
          return (
            <Fragment key={`${i}-${c.label}`}>
              <li className={last ? "min-w-0 truncate text-fg-muted" : "min-w-0"}>
                {c.href && !last ? (
                  <Link href={c.href} className="font-semibold text-fg underline-offset-2 hover:underline">
                    {c.label}
                  </Link>
                ) : (
                  <span aria-current={last ? "page" : undefined}>{c.label}</span>
                )}
              </li>
              {!last && (
                <li aria-hidden="true" className="text-fg-muted">
                  ›
                </li>
              )}
            </Fragment>
          );
        })}
      </ol>
    </nav>
  );
}

/** The first crumb for a club's pages: My Account for someone in the club (its My Book Clubs tab), else all book clubs. */
export function clubRoot(inClub: boolean, slug?: string): Crumb {
  return inClub
    ? { label: "My Account", href: slug ? `/me/clubs?club=${encodeURIComponent(slug)}#club-${slug}` : "/me/clubs" }
    : { label: "Book Clubs", href: "/clubs" };
}

/** The first crumb for a read-a-thon you organize: My Account's My Events tab. */
export const eventsRoot: Crumb = { label: "My Account", href: "/me/events" };

/** "No. 2 · How the West Won", the crumb for one meeting. */
export function meetingCrumb(slug: string, m: { number: number; book_title: string | null }, link = true): Crumb {
  return { label: `No. ${m.number}${m.book_title ? ` · ${m.book_title}` : ""}`, href: link ? `/c/${slug}/m/${m.number}` : undefined };
}
