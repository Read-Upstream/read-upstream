import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentPerson } from "@/lib/members";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentPerson()) redirect(to);
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl sm:text-4xl">Create your account</h1>
      <p className="mt-2 text-muted">
        One account for every book club you&rsquo;re in. No cost, no ads.
      </p>
      <div className="card mt-6 p-5">
        <AuthForm mode="signup" next={to} />
      </div>
    </div>
  );
}
