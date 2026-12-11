"use client";

import { usePathname } from "next/navigation";
import type { Section } from "./sections";

/**
 * Which header section a page sits in. The sub-menu bar is gone (Jordan, 11 Dec: every header item has a dropdown
 * instead), but a page still says where it belongs, because the path alone can't always tell: a club you're in sits
 * under My Account, one you're not in under Clubs. The header underlines that section's link (globals.css, from
 * data-subnav) and its dropdown and the phone menu light the right page. Draws nothing.
 */
export function SubNav({ section }: { section: Section }) {
  return <span hidden data-subnav={section} />;
}

/** Every page under /books, /lists and /read-a-thons (but a signed-in person's read-a-thon invite, under My Account). */
export function BooksNav() {
  return <SubNav section="books" />;
}

/** /read-a-thons, its plans and invite form. An invite (/read-a-thons/e/…) says its own section in its layout. */
export function ReadAThonsNav() {
  const path = usePathname() ?? "";
  return path.startsWith("/read-a-thons/e/") ? null : <BooksNav />;
}

/** The homepage, /clubs, and a club's pages for anyone not in the club. */
export function UpstreamNav() {
  return <SubNav section="upstream" />;
}

/** /start and /bring. */
export function ClubsNav() {
  return <SubNav section="clubs" />;
}
