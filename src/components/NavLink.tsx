"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * True on the page itself and anything under it (/books lights up on /books/anne-of-green-gables), or on any of
 * `also` (the header's Books lights up on /lists, which sits in its sub-menu). `exact` matches the page only.
 */
export function useIsCurrent(href: string, { also = [], exact = false }: { also?: string[]; exact?: boolean } = {}) {
  const path = usePathname() ?? "";
  return [href, ...also].some((h) => path === h || (!exact && path.startsWith(`${h}/`)));
}

/** A header link that is underlined in the accent colour while you're on its page (Jordan, 11 Dec). */
export function NavLink({ href, also, exact, className = "", children }: { href: string; also?: string[]; exact?: boolean; className?: string; children: ReactNode }) {
  const current = useIsCurrent(href, { also, exact });
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`nav-link ${className}`}>
      {children}
    </Link>
  );
}
