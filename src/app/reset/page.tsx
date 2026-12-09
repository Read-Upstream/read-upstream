import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./ResetForm";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" };

export default async function Page({ searchParams }: PageProps<"/reset">) {
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-title">Choose a new password</h1>
      {token ? (
        <div className="card mt-6 p-5">
          <ResetForm token={token} />
        </div>
      ) : (
        <p className="mt-4">
          This link is missing its code. <Link href="/forgot" className="link">Ask for a new one</Link>.
        </p>
      )}
    </div>
  );
}
