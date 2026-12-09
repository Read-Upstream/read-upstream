import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MARATHONS, getMarathon } from "@/lib/marathons";
import { RoleSheet } from "./RoleSheet";

export function generateStaticParams() {
  return MARATHONS.map((m) => ({ id: m.id }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/marathons/[id]/roles">): Promise<Metadata> {
  const { id } = await params;
  const m = getMarathon(id);
  return m ? { title: `Role sheet: ${m.title}` } : {};
}

export default async function RolesPage({ params }: PageProps<"/marathons/[id]/roles">) {
  const { id } = await params;
  const m = getMarathon(id);
  if (!m) notFound();
  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <p className="eyebrow print:hidden">
        <Link href="/marathons" className="hover:underline">Read-aloud marathons</Link> ·{" "}
        <Link href={`/marathons/${m.id}`} className="hover:underline">{m.title}</Link>
      </p>
      <h1 className="mt-2 text-4xl sm:text-5xl print:hidden">Role sheet</h1>
      <p className="mt-3 max-w-2xl text-lg print:hidden">
        One voice at a time, and everyone reads. The role sheet hands out turns across all of {m.title}, gives the hard sections to your
        strongest readers, and makes sure nobody reads twice in a row.
      </p>
      <div className="mt-8">
        <RoleSheet id={m.id} title={m.title} unit={m.unit} />
      </div>
    </div>
  );
}
