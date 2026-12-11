"use client";

import type { ReactNode } from "react";
import { NavLink } from "./NavLink";

export type SubTab = { href: string; label: string };

/**
 * A section's sub-menu, right under the header: My Account, and Books (Books and Lists). The tabs sit at the right
 * and anything about the page's owner (My Account's initials and name) at the left (Jordan, 11 Dec). Scrolls
 * sideways on narrow phones rather than wrapping.
 */
export function SubNav({ label, tabs, exact, children }: { label: string; tabs: SubTab[]; exact?: boolean; children?: ReactNode }) {
  return (
    <div className="border-b border-line bg-surface print:hidden">
      <div className="page flex items-center gap-4">
        {children && <div className="flex shrink-0 items-center">{children}</div>}
        <nav aria-label={label} className="-mx-1 ml-auto min-w-0 overflow-x-auto">
          <ul className="flex gap-x-5 px-1 text-sm font-semibold whitespace-nowrap sm:gap-x-7">
            {tabs.map((t) => (
              <li key={t.href}>
                <NavLink href={t.href} exact={exact} className="inline-flex min-h-11 items-center">{t.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}

export const BOOKS_TABS: SubTab[] = [
  { href: "/books", label: "Books" },
  { href: "/lists", label: "Lists" },
];

/** The Books sub-menu on /books and /lists. */
export function BooksNav() {
  return <SubNav label="Books" tabs={BOOKS_TABS} exact />;
}
