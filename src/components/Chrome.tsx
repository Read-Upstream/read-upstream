import Link from "next/link";
import { Mark } from "./Mark";
import { AccountLink } from "./AccountLink";
import { ThemeToggle } from "./ThemeToggle";
import { SITE } from "@/lib/site";

export function Header() {
  return (
    <header className="border-b border-line print:hidden">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 no-underline" aria-label="Read Upstream, home">
          <Mark size={36} />
          <span className="serif text-subheading whitespace-nowrap text-fg">Read Upstream</span>
        </Link>
        <nav className="flex items-center gap-4 text-sm font-semibold whitespace-nowrap">
          <Link href="/lists" className="text-fg hover:underline">Book lists</Link>
          <Link href="/marathons" className="hidden text-fg hover:underline sm:inline">Marathons</Link>
          <Link href="/about" className="hidden text-fg hover:underline sm:inline">About</Link>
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
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-10 sm:grid-cols-[auto_1fr] sm:items-start">
        <Mark size={48} onInk />
        <div className="space-y-2 text-sm leading-relaxed">
          <p className="serif text-lg text-on-band">Read Upstream</p>
          <p>{SITE.mission}</p>
          <p>
            A free program of the {SITE.foundation}. Founded by{" "}
            <Link href="/about#founder" className="text-on-band underline">{SITE.founder.name}</Link>. Supported by{" "}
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
            <Link href="/marathons" className="text-on-band underline">Read-aloud marathons</Link>
            <Link href="/c/provo-dads" className="text-on-band underline">Provo book club</Link>
            <Link href="/about" className="text-on-band underline">About</Link>
            <Link href="/home-screen" className="text-on-band underline">Add to home screen</Link>
            <Link href="/design-system" className="text-on-band underline">Design system</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
