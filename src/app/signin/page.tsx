import type { Metadata } from "next";
import Link from "next/link";
import { emailOn } from "@/lib/email";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentPerson } from "@/lib/members";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signin">) {
  const { next, why } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentPerson()) redirect(to);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-title">Sign in</h1>
      {why === "calendar" ? (
        <p role="status" className="mt-2 font-semibold">Sign in first to add this meeting to your calendar. We&rsquo;ll take you straight there.</p>
      ) : (
        <p className="mt-2 text-fg-muted">
          Your book clubs, proposals and invites, on any phone or computer.
        </p>
      )}
      <div className="card mt-6 p-5">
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
