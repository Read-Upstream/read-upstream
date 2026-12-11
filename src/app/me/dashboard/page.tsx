import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { organizerViewFor } from "@/lib/db";
import { dashboardFor } from "@/lib/dashboard";
import { monthLabel } from "@/lib/history";
import { ClubDashboard } from "@/app/c/[slug]/dashboard/ClubDashboard";
import { requireAccount, pickClub } from "../account";
import { ClubSwitch } from "../ClubSwitch";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Dashboard · My Account", robots: { index: false } };

/** My Account › Dashboard: one club you organize at a time, picked with the club toggle (organizers only). */
export default async function DashboardTab({ searchParams }: PageProps<"/me/dashboard">) {
  const { clubs } = await requireAccount("/me/dashboard");
  const mine = clubs.filter((c) => c.role === "organizer");
  if (!mine.length) redirect("/me/clubs");
  const club = pickClub(mine, (await searchParams).club)!;
  const view = await organizerViewFor(club.slug);
  const d = view ? await dashboardFor(view) : null;

  return (
    <div className="page py-8">
      {mine.length > 1 && <ClubSwitch clubs={mine} current={club.slug} path="/me/dashboard" />}
      <div className={`flex flex-wrap items-end justify-between gap-4 ${mine.length > 1 ? "mt-6" : ""}`}>
        <div className="min-w-0">
          <p className="eyebrow">Organizer dashboard</p>
          <h1 className="mt-1 text-title">{club.name}</h1>
          {view && d && (
            <p className="mt-1 text-fg-muted">
              {d.since ? `Meeting since ${monthLabel(d.since)}` : "Hasn't met yet"}
              {view.chapter.schedule ? ` · ${view.chapter.schedule}` : ""} · {d.growth.total} {d.growth.total === 1 ? "member" : "members"}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/c/${club.slug}`} className="btn-quiet btn-sm">Club page</Link>
          <Link href={`/c/${club.slug}/organize`} className="btn-secondary btn-sm">Edit club</Link>
        </div>
      </div>
      {view && d ? (
        <ClubDashboard
          d={d}
          slug={club.slug}
          organize={`/c/${club.slug}/organize`}
          clubName={club.name}
          inviteCode={view.inviteCode}
        />
      ) : (
        <p className="card mt-6 p-5 text-fg-muted">This club&rsquo;s dashboard couldn&rsquo;t be loaded. Try again in a minute.</p>
      )}
    </div>
  );
}
