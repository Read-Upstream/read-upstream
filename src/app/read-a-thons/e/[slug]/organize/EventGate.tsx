"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recallKey } from "@/lib/organizer-key";
import { PageTitle } from "@/components/PageTitle";

/**
 * No (or a wrong) key in the link, and not signed in as the read-a-thon's organizer: use the key saved on this
 * device, or ask for the organizer link. A signed-in organizer never sees this for a read-a-thon linked to their
 * account; it is linked when they make it signed in, or the first time they open its organizer link signed in.
 */
export function EventGate({ slug, tried, signedInAs }: { slug: string; tried: boolean; signedInAs: string | null }) {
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

  if (checking) return <p className="page py-12 text-fg-muted">Opening organizer tools…</p>;

  return (
    <div className="page py-12">
      <PageTitle title="Read-a-thon organizer">
      {signedInAs ? (
        <p className="mt-3">
          This read-a-thon isn&rsquo;t linked to your account ({signedInAs}) yet, usually because it was made while signed out.
          Paste the private organizer link you saved when you made it, once, and from then on it opens from My Account on any
          device.
        </p>
      ) : (
        <p className="mt-3">
          <Link href={`/signin?next=${encodeURIComponent(`/read-a-thons/e/${slug}/organize`)}`} className="link">Sign in</Link> with the
          account you made it with, or paste the private organizer link you saved. On the device you made it from, this page
          opens by itself.
        </p>
      )}
      </PageTitle>
      <form
        className="space-y-3"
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
