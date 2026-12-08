import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentPerson } from "@/lib/members";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signin">) {
  const { next } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentPerson()) redirect(to);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl sm:text-4xl">Sign in</h1>
      <p className="mt-2 text-muted">
        Your book clubs, proposals and invites, on any phone or computer.
      </p>
      <div className="card mt-6 p-5">
        <AuthForm mode="signin" next={to} />
      </div>
      <p className="mt-4 text-sm text-muted">
        Forgot your password? Password reset by email is coming soon. Until then, create a new account and ask your organizer to
        add you again.
      </p>
    </div>
  );
}
