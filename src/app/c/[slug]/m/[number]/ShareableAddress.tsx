"use client";

import { useEffect } from "react";

/**
 * Puts the member's share link in the address bar, so copying the address or using the browser's own Share sends the
 * link whose preview shows the day and time, the same as the Share button.
 */
export function ShareableAddress({ path }: { path: string }) {
  useEffect(() => {
    const to = new URL(path, window.location.origin);
    const here = new URL(window.location.href);
    if (here.pathname !== to.pathname || here.searchParams.get("s") === to.searchParams.get("s")) return;
    here.searchParams.set("s", to.searchParams.get("s") ?? "");
    window.history.replaceState(null, "", here);
  }, [path]);
  return null;
}
