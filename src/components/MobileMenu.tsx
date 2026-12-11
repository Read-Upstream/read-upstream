"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { accountMenu } from "@/app/member-actions";
import { useSignedIn, useSignOut } from "./AccountLink";
import { NavLink, SectionLink } from "./NavLink";
import { accountTabs, SECTIONS, type Section, type SubTab } from "./sections";
import { ThemeToggle } from "./ThemeToggle";

type Who = { name: string; organizer: boolean } | null;

/**
 * Phones: the header's links fold into a menu button (Jordan, 11 Dec). The menu holds Books and Clubs with their
 * tabs, My Account with its tabs (Dashboard only for organizers), Sign in or Sign out, and the light/dark switch. Who
 * is signed in, and whether they organize, is asked for the first time the menu opens, so pages stay cacheable.
 * Only the section whose sub-menu is on the page lights a tab, so a club you're in lights My Book Clubs, not Book Clubs.
 */
export function MobileMenu() {
  const path = usePathname() ?? "";
  // Open on the page it was opened on: going to another page closes it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === path;
  const [who, setWho] = useState<Who | undefined>(undefined);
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
    if (signedIn && who === undefined) accountMenu().then(setWho, () => setWho(null));
  };
  const close = () => setOpenOn(null);

  const tabList = (of: Section, tabs: SubTab[]) => (
    <ul className="border-l border-line pl-4">
      {tabs.map((t) => (
        <li key={t.href}>
          <NavLink href={t.href} also={t.also} current={section === of ? undefined : false} className="flex min-h-11 items-center font-normal">{t.label}</NavLink>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="sm:hidden">
      <button type="button" className="icon-btn -mr-2" aria-expanded={open} aria-controls={id} aria-label={open ? "Close menu" : "Menu"} onClick={toggle}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
      {open && (
        <div id={id} className="absolute inset-x-0 top-full z-40 border-b border-line bg-page shadow-md">
          <nav aria-label="Menu" className="page py-3 text-base font-semibold" onClick={(e) => (e.target as HTMLElement).closest("a") && close()}>
            <ul>
              {SECTIONS.map((sec, i) => (
                <li key={sec.section} className={i ? "mt-2 border-t border-line pt-2" : undefined}>
                  <SectionLink section={sec.section} href={sec.href} className="flex min-h-11 items-center">{sec.label}</SectionLink>
                  {tabList(sec.section, sec.tabs)}
                </li>
              ))}
              {signedIn ? (
                <li className="mt-2 border-t border-line pt-2">
                  <SectionLink section="account" href="/me" className="flex min-h-11 items-center">My Account</SectionLink>
                  {who && <p className="-mt-1 mb-1 text-sm font-normal text-fg-muted">Signed in as {who.name}</p>}
                  {tabList("account", accountTabs(Boolean(who?.organizer)))}
                  <button type="button" disabled={pending} onClick={out} className="mt-1 flex min-h-11 items-center text-fg">
                    {pending ? "Signing out…" : "Sign out"}
                  </button>
                </li>
              ) : (
                <li className="mt-2 border-t border-line pt-2">
                  <Link href="/signin" className="flex min-h-11 items-center text-fg no-underline">Sign in</Link>
                  <Link href="/signup" className="flex min-h-11 items-center text-fg no-underline">Sign up</Link>
                </li>
              )}
              <li className="mt-2 border-t border-line pt-2">
                <ThemeToggle label className="font-semibold text-fg" />
              </li>
            </ul>
          </nav>
        </div>
      )}
    </div>
  );
}
