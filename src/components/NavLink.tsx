"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** True on the page itself and anything under it (/books lights up on /books/anne-of-green-gables). */
export function useIsCurrent(href: string) {
  const path = usePathname() ?? "";
  return path === href || path.startsWith(`${href}/`);
}

/** A header link that is underlined in the accent colour while you're on its page (Jordan, 11 Dec). */
export function NavLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  const current = useIsCurrent(href);
  return (
    <Link href={href} aria-current={current ? "page" : undefined} className={`nav-link ${className}`}>
      {children}
    </Link>
  );
}
