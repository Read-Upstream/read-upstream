"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recallKey } from "@/lib/organizer-key";
import { KeyIcon } from "@/components/ClubIcons";

/** No (or a wrong) key in the link: use the one saved on this phone, or ask for the organizer link. */
export function OrganizerGate({ slug, tried, signedIn }: { slug: string; tried: boolean; signedIn: boolean }) {
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState(tried ? "That organizer link didn't work." : "");
  // undefined while rendering on the server, then the key saved on this phone (or null).
  const saved = useSyncExternalStore(
    () => () => {},
    () => recallKey(slug),
    () => undefined,
  );
  const checking = !tried && saved !== null;

  useEffect(() => {
    if (!tried && saved) router.replace(`/c/${slug}/organize?k=${encodeURIComponent(saved)}`);
  }, [slug, tried, saved, router]);

  if (checking) return <p className="mx-auto max-w-xl px-4 py-12 text-fg-muted">Opening organizer tools…</p>;

  return (
    <div className="mx-auto max-w-xl px-4 py-12">
      <KeyIcon size={48} />
      <h1 className="mt-3 text-title">Organizer tools</h1>
      <p className="mt-3">
        Paste the private organizer link you saved when you started the club. On the phone you started it from, this page
        opens by itself.
      </p>
      <form
        className="mt-6 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          const m = /[?&]k=([^&#\s]+)/.exec(link.trim());
          const key = m ? decodeURIComponent(m[1]) : link.trim();
          if (!key) return setError("Paste the whole link.");
          setError("");
          router.push(`/c/${slug}/organize?k=${encodeURIComponent(key)}`);
        }}
      >
        <label htmlFor="org-link" className="label">Organizer link</label>
        <input
          id="org-link"
          value={link}
          onChange={(e) => setLink(e.target.value)}
          placeholder="https://readupstream.org/c/…/organize?k=…"
          autoCapitalize="none"
          autoCorrect="off"
          className="field"
        />
        {error && <p role="alert" className="font-semibold">{error}</p>}
        <button className="btn-primary w-full sm:w-auto">Open organizer tools</button>
      </form>
      <p className="mt-6 text-sm text-fg-muted">
        {!signedIn && (
          <>
            Organizers with an account can{" "}
            <Link href={`/signin?next=/c/${slug}/organize`} className="text-fg underline">sign in</Link> instead.{" "}
          </>
        )}
        Lost it? Look for the email you sent yourself from the setup page, or the browser on the phone you started the club
        from. <Link href={`/c/${slug}`} className="text-fg underline">Back to the club page</Link>
      </p>
    </div>
  );
}
