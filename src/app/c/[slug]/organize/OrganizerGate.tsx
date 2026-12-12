"use client";

import { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { recallKey } from "@/lib/organizer-key";
import { PageTitle } from "@/components/PageTitle";

/**
 * Who can't open the club tools yet. Organizers get in by signing in (Jordan, 12 Dec: no private link to keep).
 * - `claim`: they opened a working organizer link from before accounts while signed out. Signing in, or making an
 *   account, ties the club to them, and the link is never needed again.
 * - Signed out: sign in. A phone that still remembers an old organizer link sends it along, so it can be claimed.
 * - Signed in, not an organizer: ask one of the club's organizers to make you one.
 */
export function OrganizerGate({ slug, signedIn, tried = false, claim }: { slug: string; signedIn: boolean; tried?: boolean; claim?: string }) {
  const router = useRouter();
  // undefined while rendering on the server, then an old organizer link saved on this phone (or null).
  const saved = useSyncExternalStore(
    () => () => {},
    () => recallKey(slug),
    () => undefined,
  );
  const checking = !claim && !tried && saved !== null;

  useEffect(() => {
    if (!claim && !tried && saved) router.replace(`/c/${slug}/organize?k=${encodeURIComponent(saved)}`);
  }, [slug, tried, saved, claim, router]);

  if (checking) return <p className="page py-12 text-fg-muted">Opening…</p>;

  const next = encodeURIComponent(claim ?? `/c/${slug}/organize`);
  const back = (
    <p className="mt-6 text-sm text-fg-muted">
      <Link href={`/c/${slug}`} className="link">Back to the club page</Link>
    </p>
  );

  if (signedIn)
    return (
      <div className="page page-form py-12">
        <PageTitle title="Edit club">
          <p className="mt-3">
            Only the club&rsquo;s organizers can edit it, and this account isn&rsquo;t one of them yet. Ask an organizer to open
            Members in their club settings and choose &ldquo;Make organizer&rdquo; next to your name.
          </p>
        </PageTitle>
        {back}
      </div>
    );

  return (
    <div className="page page-form py-12">
      <PageTitle title="Edit club">
        <p className="mt-3">
          {claim
            ? "Sign in once and this club is tied to your account. After that, you just sign in on any phone or computer to run it."
            : "Sign in with the account you started the club with."}
        </p>
      </PageTitle>
      <div className="flex flex-wrap gap-3">
        <Link href={`/signin?next=${next}`} className="btn-primary">Sign in</Link>
        <Link href={`/signup?next=${next}`} className="btn-secondary">Create an account</Link>
      </div>
      <p className="mt-6 text-sm text-fg-muted">
        Forgot your password? <Link href="/forgot" className="link">We&rsquo;ll email you a link</Link>.{" "}
        <Link href={`/c/${slug}`} className="link">Back to the club page</Link>
      </p>
    </div>
  );
}
