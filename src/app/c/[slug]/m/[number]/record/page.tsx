import Link from "next/link";
import type { Metadata } from "next";
import { getRecord } from "@/app/actions";
import { getChapter } from "@/lib/db";
import { RecordClient } from "./RecordClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Meeting record", robots: { index: false } };

export default async function RecordPage({ params, searchParams }: PageProps<"/c/[slug]/m/[number]/record">) {
  const { slug, number } = await params;
  const { k } = await searchParams;
  const n = Number(number);
  const key = typeof k === "string" ? k : "";
  const snap = Number.isInteger(n) && key ? await getRecord({ slug, number: n, key }, "") : null;

  if (!snap) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-title">This record link isn&rsquo;t right</h1>
        <p className="mt-3">Ask your host to share the link again, or open it from the club page with the record code.</p>
        <Link href={`/c/${slug}`} className="btn-secondary mt-6">Back to the club page</Link>
      </div>
    );
  }
  const chapter = await getChapter(slug);
  return <RecordClient refInfo={{ slug, number: n, key }} chapterName={chapter?.name ?? ""} meetingTime={chapter?.meeting_time ?? null} initial={snap} />;
}
