import type { Metadata } from "next";
import Link from "next/link";
import { UnsubscribeButton } from "./UnsubscribeButton";

export const metadata: Metadata = { title: "Stop club emails", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  const sp = await searchParams;
  const p = typeof sp.p === "string" ? sp.p : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  return (
    <div className="mx-auto max-w-lg px-5 py-16">
      <h1 className="text-heading">Stop club emails</h1>
      <p className="mt-3 text-fg-muted">
        You won&rsquo;t get emails that organizers send to your clubs. Meeting reminders are separate, and you can change both on{" "}
        <Link href="/me" className="link">
          My Events
        </Link>
        .
      </p>
      {p && t ? (
        <UnsubscribeButton p={p} t={t} />
      ) : (
        <p className="mt-6">
          This link is missing a part. Sign in and turn off club emails on{" "}
          <Link href="/me" className="link">
            My Events
          </Link>
          .
        </p>
      )}
    </div>
  );
}
