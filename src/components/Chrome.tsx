import Link from "next/link";
import { Mark } from "./Mark";
import { AccountLink } from "./AccountLink";
import { ThemeToggle } from "./ThemeToggle";
import { SITE } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-line print:hidden">
      <div className="page flex items-center justify-between gap-4 py-3">
        <Link href="/" className="flex items-center gap-2 no-underline" aria-label="Read Upstream, home">
          <Mark size={36} />
          <span className="serif text-subheading whitespace-nowrap text-fg">Read Upstream</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-semibold whitespace-nowrap">
          {/* Phones: Book lists and Read-a-thons live in the footer. With them in, the header is wider than
              the screen (up to 415px signed in) and the whole page scrolls sideways. */}
          <Link href="/lists" className="hidden text-fg hover:underline sm:inline">Book lists</Link>
          <Link href="/read-a-thons" className="hidden text-fg hover:underline sm:inline">Read-a-thons</Link>
          <AccountLink />
          <ThemeToggle />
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
