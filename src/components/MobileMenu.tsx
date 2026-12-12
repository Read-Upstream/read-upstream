"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState, type ReactNode } from "react";
import { Mark } from "./Mark";
import { useSignedIn, useSignOut } from "./AccountLink";
import { useWho } from "./Who";
import { ThemeToggle } from "./ThemeToggle";
import { useIsCurrent } from "./NavLink";
import { accountTabs, SECTIONS, type Section, type SubTab } from "./sections";

/**
 * Phones: the header's links fold into a menu button (Jordan, 11 Dec) that opens a full-screen menu (Jordan, 12 Dec). The menu holds Read Upstream and Books with their
 * tabs, My Account with its tabs (Organizer only for organizers), and Sign in or Sign out. Light and dark is the last row of My Account (Jordan, 12 Dec), as in the account menu. Who
 * is signed in, and whether they organize, comes from the ru_who cookie (Who), so pages stay cacheable.
 * Only the section whose sub-menu is on the page lights a tab, so a club you're in lights My Book Clubs, not Book Clubs.
 */
export function MobileMenu() {
  const path = usePathname() ?? "";
  // Open on the page it was opened on: going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const who = useWho();
  // The section whose sub-menu (SubNav) is on the page, read when the menu opens.
  const [section, setSection] = useState<Section | null>(null);
  const signedIn = useSignedIn();
  const [pending, out] = useSignOut();
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = () => {
    if (open) return setOpenOn(null);
    setOpenOn(path);
    setSection((document.querySelector("[data-subnav]")?.getAttribute("data-subnav") as Section | null) ?? null);
  };
  const close = () => setOpenOn(null);

  // Full screen while open (Jordan, 12 Dec: the menu dropped over the page and the page showed through under it).
  // The page behind stops scrolling, so a swipe scrolls the menu.
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, [open]);

  // One group: its name over a card of rows, the page you're on filled in.
  const group = (name: string, rows: ReactNode, note?: ReactNode) => (
    <section>
      <p className="px-1 text-sm font-semibold text-fg-muted">{name}</p>
      {note}
      <ul className="card mt-2 p-1">{rows}</ul>
    </section>
  );
  const tabRows = (of: Section, tabs: SubTab[]) =>
    tabs.map((t) => (
      <li key={t.href}>
        <MenuRow href={t.href} also={t.also} lit={section === of}>{t.label}</MenuRow>
      </li>
    ));

  const icon = (d: string) => (
    <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );

  return (
    <div className="sm:hidden">
      <button type="button" className="icon-btn -mr-2" aria-expanded={open} aria-controls={id} aria-label="Menu" onClick={toggle}>
        {icon("M4 7h16M4 12h16M4 17h16")}
      </button>
      {open && (
        <div id={id} role="dialog" aria-modal="true" aria-label="Menu" className="fixed inset-0 z-50 flex flex-col bg-page text-fg">
          {/* The header again, with Close where the menu button was, so the button doesn't move under your thumb. */}
          <div /* section-edge */ className="border-b border-line">
            <div className="page flex items-center justify-between gap-2 py-3">
              <Link href="/" onClick={close} className="flex items-center gap-1.5 no-underline" aria-label="Read Upstream, home">
                <Mark size={36} className="size-8" />
                <span className="serif text-subheading whitespace-nowrap text-fg">Read Upstream</span>
              </Link>
              <button type="button" className="icon-btn -mr-2" aria-label="Close menu" onClick={close} autoFocus>
                {icon("M6 6l12 12M18 6L6 18")}
              </button>
            </div>
          </div>
          <nav
            aria-label="Menu"
            className="page flex flex-1 flex-col gap-6 overflow-y-auto overscroll-contain pt-5 pb-[max(2rem,env(safe-area-inset-bottom))]"
            onClick={(e) => (e.target as HTMLElement).closest("a") && close()}
          >
            {SECTIONS.map((sec) => (
              <div key={sec.section}>{group(sec.label, tabRows(sec.section, sec.tabs))}</div>
            ))}
            {signedIn ? (
              <>
                {group(
                  "My Account",
                  <>
                    {tabRows("account", accountTabs(Boolean(who?.organizer)))}
                    <li>
                      <ThemeToggle row className="flex min-h-12 w-full items-center rounded-md px-3 text-base text-fg transition-colors hover:bg-page" />
                    </li>
                  </>,
                  who ? <p className="px-1 text-sm text-fg-muted">Signed in as {who.name}</p> : null,
                )}
                <button type="button" disabled={pending} onClick={out} className="btn-secondary w-full">
                  {pending ? "Signing out…" : "Sign out"}
                </button>
              </>
            ) : (
              <div className="grid gap-3">
                <Link href="/signin" className="btn-primary w-full">Sign in</Link>
                <Link href="/signup" className="btn-secondary w-full">Sign up</Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </div>
  );
}

/** A row in the phone menu: the whole width is the tap target, and the page you're on is filled in. */
function MenuRow({ href, also, lit, children }: { href: string; also?: string[]; lit: boolean; children: ReactNode }) {
  const here = useIsCurrent(href, { also }) && lit;
  return (
    <Link
      href={href}
      aria-current={here ? "page" : undefined}
      className="flex min-h-12 items-center justify-between gap-3 rounded-md px-3 text-base text-fg no-underline transition-colors hover:bg-page aria-[current=page]:bg-accent/15 aria-[current=page]:font-semibold"
    >
      {children}
      <span aria-hidden="true" className="text-fg-muted">›</span>
    </Link>
  );
}
