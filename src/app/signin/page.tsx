import type { Metadata } from "next";
import Link from "next/link";
import { emailOn } from "@/lib/email";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentPerson } from "@/lib/members";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signin">) {
  const { next, why } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentPerson()) redirect(to);
  return (
    <div className="page page-form py-12">
      <PageTitle title="Sign in">
        {why === "calendar" ? (
          <p role="status" className="mt-2 font-semibold">Sign in first to add this meeting to your calendar. We&rsquo;ll take you straight there.</p>
        ) : (
          <p className="mt-2 text-fg-muted">
            Your book clubs, proposals and invites, on any phone or computer.
          </p>
        )}
      </PageTitle>
      <div className="card p-5">
        <AuthForm mode="signin" next={to} />
      </div>
      <p className="mt-4 text-sm text-fg-muted">
        {emailOn() ? (
          <Link href="/forgot" className="link">Forgot your password?</Link>
        ) : (
          <>Forgot your password? Resetting it by email is coming soon.</>
        )}
      </p>
    </div>
  );
}
