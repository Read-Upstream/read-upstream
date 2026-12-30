import { HAS_FAMILY_APPS } from "@/lib/family-apps";

/** The header's sections and their sub-menu tabs, shared by the header, SubNav and the phone menu (MobileMenu). */

/** `also`: other pages under this tab, so it stays lit on them (Book Clubs on every /c/ club page). */
export type SubTab = { href: string; label: string; also?: string[] };

/** The header's sections, each with a sub-menu. The header link of the section whose sub-menu is on the page is underlined (globals.css). */
export type Section = "upstream" | "books" | "account";

/** Read Upstream, first in the header (Jordan, 11 Dec): the homepage, every book club, and bringing yours. */
export const UPSTREAM_TABS: SubTab[] = [
  { href: "/", label: "Home" },
  { href: "/clubs", label: "Book Clubs", also: ["/c"] },
  { href: "/bring", label: "Bring Your Book Club" },
  ...(HAS_FAMILY_APPS ? [{ href: "/family", label: "Raise a Reading Family" }] : []),
];

export const BOOKS_TABS: SubTab[] = [
  { href: "/books", label: "Books" },
  { href: "/lists", label: "Lists" },
  { href: "/read-a-thons", label: "Read-a-thons" },
];

/** My Account's tabs. Club pages sit under My Book Clubs, and read-a-thon invites under My Events, for people signed in. */
export function accountTabs(organizer: boolean): SubTab[] {
  return [
    ...(organizer ? [{ href: "/organizer", label: "Organizer" }] : []),
    { href: "/me/clubs", label: "My Book Clubs", also: ["/c"] },
    { href: "/me/reviews", label: "My Reviews" },
    { href: "/me/read-alouds", label: "Read-alouds" },
    { href: "/me/events", label: "My Events", also: ["/read-a-thons/e"] },
    { href: "/me/settings", label: "Settings" },
  ];
}

/** Where a header link points, and which sub-menu it stands for. */
export const SECTIONS: { section: Section; href: string; label: string; tabs: SubTab[] }[] = [
  { section: "upstream", href: "/", label: "Read Upstream", tabs: UPSTREAM_TABS },
  { section: "books", href: "/books", label: "Books", tabs: BOOKS_TABS },
];
