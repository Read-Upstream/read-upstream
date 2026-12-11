"use client";

import { useEffect, useSyncExternalStore } from "react";
import { accountMenu } from "@/app/member-actions";

/**
 * Who is signed in, for static pages: the name and whether they organize a club, kept in a readable cookie
 * (ru_who, not a secret: it's what the page shows) so every sub-menu can show the name at once, and the header's
 * My Account can go straight to the first tab instead of through /me's redirect (Jordan, 11 Dec). My Account's own
 * sub-menu writes it on every visit, so a new name or a first club shows up everywhere.
 */
export type Who = { name: string; organizer: boolean };

const COOKIE = "ru_who";

const never = () => () => {};

/** Signed in, from a non-secret flag cookie, so static pages can show My Account instead of Sign in. */
export function useSignedIn() {
  return useSyncExternalStore(
    never,
    () => document.cookie.split("; ").includes("ru_in=1"),
    () => false,
  );
}
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

function read(): string | null {
  const raw = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE}=`));
  return raw ? raw.slice(COOKIE.length + 1) : null;
}

function parse(raw: string | null): Who | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(decodeURIComponent(raw));
    return typeof v?.n === "string" ? { name: v.n, organizer: Boolean(v.o) } : null;
  } catch {
    return null;
  }
}

/** Stores who is signed in, if it changed. */
export function rememberWho(who: Who) {
  const value = encodeURIComponent(JSON.stringify({ n: who.name, o: who.organizer ? 1 : 0 }));
  if (read() === value) return;
  const secure = location.protocol === "https:" ? "; secure" : "";
  document.cookie = `${COOKIE}=${value}; path=/; max-age=${90 * 86400}; samesite=lax${secure}`;
  listeners.forEach((fn) => fn());
}

/** Who is signed in, or null (signed out, or before the page has hydrated). Asks the server once if the cookie is missing. */
export function useWho(): Who | null {
  const signedIn = useSignedIn();
  const raw = useSyncExternalStore(subscribe, read, () => null);
  useEffect(() => {
    if (signedIn && !raw) accountMenu().then((w) => w && rememberWho(w), () => {});
  }, [signedIn, raw]);
  return signedIn ? parse(raw) : null;
}

/** "JC" for Jordan Clive; one letter for a one-word name. */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts.length === 1 ? parts[0].slice(0, 2) : `${parts[0][0]}${parts.at(-1)![0]}`).toUpperCase();
}

/** The initials and name at the left of every sub-menu (Jordan, 11 Dec). */
export function WhoChip({ name }: { name: string }) {
  return (
    <p className="flex items-center gap-2 text-sm text-fg-muted" title={`Signed in as ${name}`}>
      <span className="sr-only">Signed in as </span>
      <span aria-hidden="true" className="grid size-7 place-items-center rounded-full bg-fg text-xs font-semibold text-page">
        {initials(name)}
      </span>
      <span className="hidden max-w-48 truncate sm:inline">{name}</span>
    </p>
  );
}

/** The chip for sub-menus on static pages (Books, Clubs): nothing when signed out. */
export function SignedInChip() {
  const who = useWho();
  return who ? <WhoChip name={who.name} /> : null;
}
