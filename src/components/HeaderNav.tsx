"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NavLink, SectionLink } from "./NavLink";
import { accountTabs, SECTIONS, type Section, type SubTab } from "./sections";
import { myAccountHref, useSignOut } from "./AccountLink";
import { initials, useSignedIn, useWho } from "./Who";
import { ThemeToggle } from "./ThemeToggle";

/** The section a page says it's in (SubNav's marker), read when a dropdown opens. */
const pageSection = () => (document.querySelector("[data-subnav]")?.getAttribute("data-subnav") as Section | null) ?? null;

/**
 * The header on computers and tablets (Jordan, 11 Dec): Read Upstream, Books and My Account, each opening a dropdown of its
 * pages on hover (or keyboard focus), and at the far right the avatar: your initials, opening Settings and Sign out
 * (Sign in and Sign up when signed out). The sub-menu bar under the header is gone. Phones use MobileMenu.
 */
export function HeaderNav() {
  const signedIn = useSignedIn();
  const who = useWho();
  const router = useRouter();
  const account = accountTabs(Boolean(who?.organizer));
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 text-sm font-semibold whitespace-nowrap sm:flex">
      {SECTIONS.map((s) => (
        <Dropdown key={s.section} section={s.section} href={s.href} label={s.label} tabs={s.tabs} />
      ))}
      {signedIn && (
        <Dropdown
          section="account"
          href={myAccountHref(who)}
          label="My Account"
          tabs={account}
          prefetch
          // Every tab, in full, as the pointer heads for the list, so the click shows the page at once.
          onOpen={() => account.forEach((t) => router.prefetch(t.href))}
        />
      )}
      <Avatar />
    </nav>
  );
}

/** Opens on hover and on focus; closes once a link in it is clicked (the focus would otherwise hold it open). */
function Menu({ trigger, children, align = "left", onOpen }: { trigger: ReactNode; children: ReactNode; align?: "left" | "right"; onOpen?: () => void }) {
  return (
    <div className="group relative" onMouseEnter={onOpen} onFocus={onOpen}>
      {trigger}
      <div
        className={`invisible absolute top-full z-50 pt-1 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100 ${align === "right" ? "right-0" : "-left-3"}`}
        onClick={(e) => (e.target as HTMLElement).closest("a, button") && (document.activeElement as HTMLElement | null)?.blur()}
      >
        <div className="card min-w-52 py-2 shadow-md">{children}</div>
      </div>
    </div>
  );
}

function Dropdown({ section, href, label, tabs, prefetch, onOpen }: { section: Section; href: string; label: string; tabs: SubTab[]; prefetch?: boolean; onOpen?: () => void }) {
  const path = usePathname();
  // Which section's pages may light up: the one the page says it's in, read when the list opens.
  const [lit, setLit] = useState<{ path: string | null; section: Section | null }>({ path: null, section: null });
  const open = () => {
    setLit({ path, section: pageSection() });
    onOpen?.();
  };
  const here = lit.path === path ? lit.section : null;
  return (
    <Menu
      onOpen={open}
      trigger={
        <SectionLink section={section} href={href} prefetch={prefetch} className="inline-flex min-h-11 items-center px-2">
          {label}
          <svg viewBox="0 0 12 12" className="ml-1 size-2.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 4.5 6 8l3.5-3.5" />
          </svg>
        </SectionLink>
      }
    >
      <ul aria-label={label}>
        {tabs.map((t) => (
          <li key={t.href}>
            <NavLink href={t.href} also={t.also} current={here === section ? undefined : false} prefetch={prefetch ? false : undefined} className="flex min-h-10 items-center px-4 font-normal hover:bg-line/40">
              {t.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </Menu>
  );
}

/** Your initials (a person icon when signed out). Click for Settings; hover for Settings and Sign out, or Sign in and Sign up. */
function Avatar() {
  const signedIn = useSignedIn();
  const who = useWho();
  const [pending, out] = useSignOut();
  const item = "flex min-h-10 w-full items-center px-4 font-normal text-fg no-underline hover:bg-line/40";
  const face = (
    <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-fg text-xs font-semibold text-page">
      {signedIn && who ? (
        initials(who.name)
      ) : (
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="9" r="3.5" />
          <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
        </svg>
      )}
    </span>
  );
  return (
    <Menu
      align="right"
      trigger={
        <Link
          href={signedIn ? "/me/settings" : "/signin"}
          aria-label={signedIn ? `Settings${who ? ` for ${who.name}` : ""}` : "Sign in"}
          className="ml-2 flex min-h-11 items-center no-underline"
        >
          {face}
        </Link>
      }
    >
      {signedIn ? (
        <>
          {who && <p className="px-4 pt-1 pb-2 text-xs text-fg-muted">Signed in as {who.name}</p>}
          <Link href="/me/settings" className={item}>Settings</Link>
          <ThemeToggle row className={item} />
          <button type="button" disabled={pending} onClick={out} className={`${item} text-left font-normal`}>
            {pending ? "Signing out…" : "Sign out"}
          </button>
        </>
      ) : (
        <>
          <Link href="/signin" className={item}>Sign in</Link>
          <Link href="/signup" className={item}>Sign up</Link>
          <ThemeToggle row className={item} />
        </>
      )}
    </Menu>
  );
}
