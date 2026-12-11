import Link from "next/link";
import { Mark } from "./Mark";
import { AccountLink } from "./AccountLink";
import { ThemeToggle } from "./ThemeToggle";
import { SectionLink } from "./NavLink";
import { MobileMenu } from "./MobileMenu";
import { SITE } from "@/lib/site";
import { SECTIONS } from "./sections";

export function Header() {
  return (
    <header className="relative border-b border-line print:hidden">
      <div className="page flex items-center justify-between gap-x-2 gap-y-1 py-3 sm:flex-wrap sm:gap-4">
        <Link href="/" className="flex items-center gap-1.5 no-underline sm:gap-2" aria-label="Read Upstream, home">
          <Mark size={36} className="size-8 sm:size-9" />
          <span className="serif text-lg whitespace-nowrap text-fg sm:text-subheading">Read Upstream</span>
        </Link>
        {/* One link per section; each section's pages sit in its sub-menu (SubNav): Books (Books, Lists, Read-a-thons)
            and Clubs (Book Clubs, Start a Book Club, Bring Your Book Club; Jordan, 11 Dec). Phones get a menu
            button instead (Jordan, 11 Dec): MobileMenu. */}
        <nav className="hidden flex-wrap items-center gap-4 text-sm font-semibold whitespace-nowrap sm:flex">
          {SECTIONS.map((s) => (
            <SectionLink key={s.section} section={s.section} href={s.href}>{s.label}</SectionLink>
          ))}
          <AccountLink />
          <ThemeToggle className="-mr-2" />
        </nav>
        <MobileMenu />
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
        </div>
      </div>
    </footer>
  );
}
