/** The header's sections and their sub-menu tabs, shared by the header, SubNav and the phone menu (MobileMenu). */

/** `also`: other pages under this tab, so it stays lit on them (Book Clubs on every /c/ club page). */
export type SubTab = { href: string; label: string; also?: string[] };

/** The header's three sections, each with a sub-menu. The header link of the section whose sub-menu is on the page is underlined (globals.css). */
export type Section = "books" | "clubs" | "account";

export const BOOKS_TABS: SubTab[] = [
  { href: "/books", label: "Books" },
  { href: "/lists", label: "Lists" },
  { href: "/read-a-thons", label: "Read-a-thons" },
];

export const CLUBS_TABS: SubTab[] = [
  { href: "/clubs", label: "Book Clubs", also: ["/c"] },
  { href: "/start", label: "Start a Book Club" },
  { href: "/bring", label: "Bring Your Book Club" },
];

/** My Account's tabs. Club pages sit under My Book Clubs, and read-a-thon invites under Events, for people signed in. */
export function accountTabs(organizer: boolean): SubTab[] {
  return [
    ...(organizer ? [{ href: "/organizer", label: "Organizer" }] : []),
    { href: "/me/clubs", label: "My Book Clubs", also: ["/c"] },
    { href: "/me/reviews", label: "My Reviews" },
    { href: "/me/events", label: "Events", also: ["/read-a-thons/e"] },
    { href: "/me/settings", label: "Settings" },
  ];
}

/** Where a header link points, and which sub-menu it stands for. */
export const SECTIONS: { section: Section; href: string; label: string; tabs: SubTab[] }[] = [
  { section: "books", href: "/books", label: "Books", tabs: BOOKS_TABS },
  { section: "clubs", href: "/clubs", label: "Clubs", tabs: CLUBS_TABS },
];
