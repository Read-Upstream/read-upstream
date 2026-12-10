"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recallKey } from "@/lib/organizer-key";

/** No (or a wrong) key in the link: use the one saved on this phone, or ask for the organizer link. */
export function EventGate({ slug, tried }: { slug: string; tried: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState(tried ? "That organizer link didn't work." : "");
  const saved = useSyncExternalStore(
    () => () => {},
    () => recallKey(`marathon:${slug}`),
    () => undefined,
  );
  const checking = !tried && saved !== null;

  useEffect(() => {
    if (!tried && saved) router.replace(`/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(saved)}`);
  }, [slug, tried, saved, router]);

  if (checking) return <p className="mx-auto max-w-xl px-4 py-12 text-fg-muted">Opening organizer tools…</p>;

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <h1 className="text-title">Read-a-thon organizer</h1>
      <p className="mt-3">Paste the private organizer link you saved when you made the invite. On the phone you made it from, this page opens by itself.</p>
      <form
        className="mt-6 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const m = /[?&]k=([^&#\s]+)/.exec(link.trim());
          const key = m ? decodeURIComponent(m[1]) : link.trim();
          if (!key) return setError("Paste the whole link.");
          setError("");
          router.push(`/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(key)}`);
        }}
      >
        <label htmlFor="org-link" className="label">Organizer link</label>
        <input id="org-link" value={link} onChange={(e) => setLink(e.target.value)} autoCapitalize="none" autoCorrect="off" className="field" />
        {error && <p role="alert" className="font-semibold">{error}</p>}
        <button className="btn-primary w-full sm:w-auto">Open organizer tools</button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        <Link href={`/read-a-thons/e/${slug}`} className="text-fg underline">Back to the invite</Link>
      </p>
    </div>
  );
}
