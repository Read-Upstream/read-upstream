import type { Metadata } from "next";
import Link from "next/link";
import { UnsubscribeButton } from "./UnsubscribeButton";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "Stop club emails", robots: { index: false } };

export default async function UnsubscribePage({ searchParams }: PageProps<"/unsubscribe">) {
  const sp = await searchParams;
  const p = typeof sp.p === "string" ? sp.p : "";
  const t = typeof sp.t === "string" ? sp.t : "";
  return (
    <div className="page page-form py-16">
      <PageTitle title="Stop club emails">
        <p className="mt-3 text-fg-muted">
          You won&rsquo;t get emails that organizers send to your clubs. Meeting reminders are separate, and you can change both on{" "}
          <Link href="/me/settings" className="link">
            My Account › Settings
          </Link>
          .
        </p>
      </PageTitle>
      {p && t ? (
        <UnsubscribeButton p={p} t={t} />
      ) : (
        <p>
          This link is missing a part. Sign in and turn off club emails in{" "}
          <Link href="/me/settings" className="link">
            My Account › Settings
          </Link>
          .
        </p>
      )}
    </div>
  );
}
