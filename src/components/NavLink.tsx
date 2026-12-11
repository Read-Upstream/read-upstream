"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Section } from "./sections";

/**
 * True on the page itself and anything under it (/books lights up on /books/anne-of-green-gables), or on any of
 * `also` (the header's Books lights up on /lists, which sits in its sub-menu). `exact` matches the page only.
 */
export function useIsCurrent(href: string, { also = [], exact = false }: { also?: string[]; exact?: boolean } = {}) {
  const path = usePathname() ?? "";
  return [href, ...also].some((h) => path === h || (!exact && path.startsWith(`${h}/`)));
}

/**
 * A sub-menu link that is underlined in the accent colour while you're on its page or under it (Jordan, 11 Dec).
 * `current` overrides the path (the phone menu unlights the tabs of sections whose sub-menu isn't on the page).
 */
export function NavLink({ href, also, exact, current: force, prefetch, className = "", children }: { href: string; also?: string[]; exact?: boolean; current?: boolean; prefetch?: boolean; className?: string; children: ReactNode }) {
  const onPage = useIsCurrent(href, { also, exact });
  const current = force ?? onPage;
  return (
    <Link href={href} prefetch={prefetch} aria-current={current ? "page" : undefined} className={`nav-link ${className}`}>
      {children}
    </Link>
  );
}

/**
 * A header link to a section (Read Upstream, Books, My Account). It is underlined while that section's sub-menu is on the
 * page (globals.css, from SubNav's data-subnav), so the header always agrees with the sub-menu, including where the
 * path alone can't tell: a club you're in sits under My Account, one you're not in under Read Upstream.
 */
export function SectionLink({ section, href, prefetch, className = "", children }: { section: Section; href: string; prefetch?: boolean; className?: string; children: ReactNode }) {
  return (
    <Link href={href} prefetch={prefetch} data-section={section} className={`nav-link ${className}`}>
      {children}
    </Link>
  );
}
