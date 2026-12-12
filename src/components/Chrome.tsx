import Link from "next/link";
import { Mark } from "./Mark";
import { MobileMenu } from "./MobileMenu";
import { HeaderNav } from "./HeaderNav";
import { SITE } from "@/lib/site";

export function Header() {
  return (
    <header /* section-edge */ className="relative border-b border-line print:hidden">
      <div className="page flex items-center justify-between gap-x-2 gap-y-1 py-3 sm:flex-wrap sm:gap-4">
        <Link href="/" className="flex items-center gap-1.5 no-underline sm:gap-2" aria-label="Read Upstream, home">
          <Mark size={36} className="size-8 sm:size-9" />
          <span className="serif text-subheading whitespace-nowrap text-fg">Read Upstream</span>
        </Link>
        <HeaderNav />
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
          <p className="serif text-subheading text-on-band">Read Upstream</p>
          <p>
            Read Upstream is free and{" "}
            <a href={SITE.repo} className="text-on-band underline">open source</a>: anyone can read its code and use its
            book data, and{" "}
            <Link href="/developers" className="text-on-band underline">developers can build on it</Link>. See{" "}
            <Link href="/clubs" className="text-on-band underline">the book club network</Link>.
          </p>
          <p>
            A free program of the {SITE.foundation}, supported by{" "}
            <a href={SITE.supporters[0].url} className="text-on-band underline">{SITE.supporters[0].name}</a>. No ads.{" "}
            <Link href="/privacy" className="text-on-band underline">Privacy</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
