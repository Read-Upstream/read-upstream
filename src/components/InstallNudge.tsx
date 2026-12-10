"use client";

import Link from "next/link";
import { useSyncExternalStore, useState } from "react";

const KEY = "ru_install_nudge_hidden";

function subscribe() {
  return () => {};
}
function shouldShow() {
  try {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
    return !standalone && localStorage.getItem(KEY) !== "1";
  } catch {
    return false;
  }
}

/** For members: a small card suggesting they put Read Upstream on their home screen. Hidden in the installed app. */
export function InstallNudge() {
  const show = useSyncExternalStore(subscribe, shouldShow, () => false);
  const [hidden, setHidden] = useState(false);
  if (!show || hidden) return null;
  return (
    <div className="card mt-6 flex items-start gap-3 p-4">
      <p className="flex-1 text-sm">
        <span className="font-semibold">Put the club on your home screen.</span> It opens like an app, straight to your clubs.{" "}
        <Link href="/home-screen" className="link">Show me how</Link>
      </p>
      <button
        type="button"
        className="text-sm text-fg-muted underline"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          setHidden(true);
        }}
      >
        Not now
      </button>
    </div>
  );
}
