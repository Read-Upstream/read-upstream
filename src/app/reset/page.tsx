import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./ResetForm";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/reset">) {
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  return (
    <div className="page page-form py-12">
      <PageTitle title="Choose a new password" />
      {token ? (
        <div className="card p-5">
          <ResetForm token={token} />
        </div>
      ) : (
        <p>
          This link is missing its code. <Link href="/forgot" className="link">Ask for a new one</Link>.
        </p>
      )}
    </div>
  );
}
