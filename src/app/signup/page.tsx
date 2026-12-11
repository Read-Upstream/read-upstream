import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { currentPerson } from "@/lib/members";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create your account", robots: { index: false } };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  const to = typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentPerson()) redirect(to);
  return (
    <div className="page page-form py-12">
      <PageTitle title="Create your account">
        <p className="mt-2 text-fg-muted">
          One account for every book club you&rsquo;re in. No cost, no ads.
        </p>
      </PageTitle>
      <div className="card p-5">
        <AuthForm mode="signup" next={to} />
      </div>
    </div>
  );
}
