import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs, clubRoot } from "@/components/Breadcrumbs";
import { IconEdit } from "@/components/Icons";
import { notFound, redirect } from "next/navigation";
import { organizerAccess } from "@/lib/organizer";
import { clubsOf, currentPerson } from "@/lib/members";
import { rawChapter } from "@/lib/db";
import { dashboardFor } from "@/lib/dashboard";
import { monthLabel } from "@/lib/history";
import { OrganizerGate } from "../organize/OrganizerGate";
import { ClubDashboard } from "./ClubDashboard";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Club dashboard",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

export default async function DashboardPage({ params, searchParams }: PageProps<"/c/[slug]/dashboard">) {
  const { slug } = await params;
  const { k } = await searchParams;
  const key = typeof k === "string" ? k : "";
  if (!(await rawChapter(slug))) notFound();
  const me = await currentPerson();
  const view = await organizerAccess(slug, key);
  if (!view) return <OrganizerGate slug={slug} tried={Boolean(key)} signedIn={Boolean(me)} />;
  // Signed-in organizers have every club's dashboard on My Account › Dashboard (Jordan, 11 Dec). This page
  // stays for organizer links that carry a key, which work without an account.
  if (me && !key) redirect(`/me/dashboard?club=${encodeURIComponent(slug)}`);

  const [d, myClubs] = await Promise.all([dashboardFor(view), me ? clubsOf(me.id) : Promise.resolve([])]);
  const c = view.chapter;
  const others = myClubs.filter((x) => x.role === "organizer");
  const q = key ? `?k=${encodeURIComponent(key)}` : "";
  const organize = `/c/${slug}/organize${q}`;

  return (
    <div className="page py-10">
      <Breadcrumbs items={[clubRoot(true, slug), { label: c.name, href: `/c/${slug}` }, { label: "Dashboard" }]} className="mb-6" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow">Organizer dashboard</p>
          <h1 className="mt-1 text-title">{c.name}</h1>
          <p className="mt-1 text-fg-muted">
            {d.since ? `Meeting since ${monthLabel(d.since)}` : "Hasn't met yet"}
            {c.schedule ? ` · ${c.schedule}` : ""} · {plural(d.growth.total, "member")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/c/${slug}`} className="btn-quiet btn-sm">Club page</Link>
          <Link href={organize} className="btn-secondary btn-sm"><IconEdit />Edit</Link>
        </div>
      </div>

      {others.length > 1 && (
        <nav aria-label="Your clubs" className="mt-5 flex flex-wrap gap-2">
          {others.map((o) => (
            <Link key={o.slug} href={`/c/${o.slug}/dashboard`} className="chip no-underline" aria-current={o.slug === slug ? "page" : undefined} aria-pressed={o.slug === slug}>
              {o.name}
            </Link>
          ))}
        </nav>
      )}

      <ClubDashboard d={d} slug={slug} organize={organize} clubName={c.name} inviteCode={view.inviteCode} />
    </div>
  );
}
