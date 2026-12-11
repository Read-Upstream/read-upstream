import Link from "next/link";
import { Mark } from "./Mark";
import { AccountLink } from "./AccountLink";
import { ThemeToggle } from "./ThemeToggle";
import { NavLink } from "./NavLink";
import { SITE } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-line print:hidden">
      <div className="page flex flex-wrap items-center justify-between gap-x-2 gap-y-1 py-3 sm:gap-4">
        <Link href="/" className="flex items-center gap-1.5 no-underline sm:gap-2" aria-label="Read Upstream, home">
          <Mark size={36} className="size-8 sm:size-9" />
          <span className="serif text-lg whitespace-nowrap text-fg sm:text-subheading">Read Upstream</span>
        </Link>
        <nav className="flex flex-wrap items-center gap-x-2 text-sm font-semibold whitespace-nowrap sm:gap-4">
          {/* Books and Lists are the page links (Jordan, 11 Dec); read-a-thons are reached from the homepage hero,
              My Events and the footer. On phones they fit at 360px signed in only with the tighter phone gaps,
              mark and wordmark above, and with the theme switch moved to the footer. */}
          <NavLink href="/books">Books</NavLink>
          <NavLink href="/lists">Lists</NavLink>
          <AccountLink />
          <ThemeToggle className="-mr-2 hidden sm:inline-flex" />
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="band mt-12 print:hidden">
      <div className="page grid gap-6 py-10 sm:grid-cols-[auto_1fr] sm:items-start">
        <Mark size={48} onInk />
        <div className="space-y-2 text-sm leading-relaxed">
          <p className="serif text-lg text-on-band">Read Upstream</p>
          <p>{SITE.mission}</p>
          <p>
            A free program of the {SITE.foundation}. Supported by{" "}
            <a href={SITE.supporters[0].url} className="text-on-band underline">{SITE.supporters[0].name}</a>.
          </p>
          <p>
            No ads, no affiliate links.{" "}
            <a href={SITE.repo} className="text-on-band underline">Open source</a>: code under Apache-2.0, content under CC BY 4.0.
          </p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <Link href="/start" className="text-on-band underline">Start a book club</Link>
            <Link href="/bring" className="text-on-band underline">Bring your club</Link>
            <Link href="/clubs" className="text-on-band underline">What clubs are reading</Link>
            <Link href="/books" className="text-on-band underline">Books</Link>
            <Link href="/lists" className="text-on-band underline">Book lists</Link>
            <Link href="/read-a-thons" className="text-on-band underline">Read-a-thons</Link>
            <Link href="/about" className="text-on-band underline">About</Link>
            <Link href="/developers" className="text-on-band underline">Developers</Link>
            <Link href="/privacy" className="text-on-band underline">Privacy</Link>
          </p>
          {/* Phones: the header has no room for the theme switch, so it lives here. */}
          <ThemeToggle className="text-on-band sm:hidden" label />
        </div>
      </div>
    </footer>
  );
}
