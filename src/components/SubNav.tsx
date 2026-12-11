"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { NavLink } from "./NavLink";
import { SignedInChip } from "./Who";
import { BOOKS_TABS, CLUBS_TABS, type Section, type SubTab } from "./sections";

/**
 * A section's sub-menu, right under the header: Books, Clubs and My Account. The tabs sit at the right and anything
 * about who is signed in (their initials and name, on every sub-menu) at the left (Jordan, 11 Dec). Every page in a section shows
 * it, with the tab it sits under lit, however deep the page is (a book's page lights Books, a meeting lights Book
 * Clubs or My Book Clubs; Jordan, 11 Dec). Scrolls sideways on narrow phones rather than wrapping.
 */
export function SubNav({ section, label, tabs, prefetch, children }: { section: Section; label: string; tabs: SubTab[]; prefetch?: boolean; children?: ReactNode }) {
  return (
    <div data-subnav={section} className="border-b border-line bg-surface print:hidden">
      <div className="page flex items-center gap-4">
        {children && <div className="flex shrink-0 items-center">{children}</div>}
        <nav aria-label={label} className="-mx-1 ml-auto min-w-0 overflow-x-auto">
          <ul className="flex gap-x-5 px-1 text-sm font-semibold whitespace-nowrap sm:gap-x-7">
            {tabs.map((t) => (
              <li key={t.href}>
                <NavLink href={t.href} also={t.also} prefetch={prefetch} className="inline-flex min-h-11 items-center">{t.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

/** The Books sub-menu: every page under /books, /lists and /read-a-thons (but a signed-in person's read-a-thon invite, which sits under My Account). */
export function BooksNav() {
  return <SubNav section="books" label="Books" tabs={BOOKS_TABS}><SignedInChip /></SubNav>;
}

/** The Books sub-menu for /read-a-thons, its plans and invite form. An invite (/read-a-thons/e/…) picks its own in its layout. */
export function ReadAThonsNav() {
  const path = usePathname() ?? "";
  return path.startsWith("/read-a-thons/e/") ? null : <BooksNav />;
}

/** The Clubs sub-menu: /clubs, /start, /bring, and a club's pages for anyone not in the club. */
export function ClubsNav() {
  return <SubNav section="clubs" label="Clubs" tabs={CLUBS_TABS}><SignedInChip /></SubNav>;
}
