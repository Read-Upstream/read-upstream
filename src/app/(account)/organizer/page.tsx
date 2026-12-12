import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { organizerViewsFor, type OrganizerView } from "@/lib/db";
import { dashboardFor } from "@/lib/dashboard";
import { monthLabel } from "@/lib/history";
import { IconEdit } from "@/components/Icons";
import { ClubDashboard } from "@/app/c/[slug]/dashboard/ClubDashboard";
import { requireAccount } from "../me/account";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Organizer dashboard · My Account", robots: { index: false } };

/**
 * My Account › Organizer (/organizer): every club you organize, one after another (Jordan, 11 Dec). Each club's
 * name is a section title with Edit club at the right of the same row, the first one right under the page title.
 * Organizers only.
 */
export default async function OrganizerTab() {
  const { clubs } = await requireAccount("/organizer");
  const mine = clubs.filter((c) => c.role === "organizer");
  if (!mine.length) redirect("/me/clubs");
  // Every club you run in one load, then each dashboard's own lookups side by side.
  const views = await organizerViewsFor(mine.map((c) => c.slug)).catch(() => new Map<string, OrganizerView>());
  const boards = await Promise.all(
    mine.map(async (club) => {
      const view = views.get(club.slug) ?? null;
      return { club, view, d: view ? await dashboardFor(view) : null };
    }),
  );

  return (
    <div className="page py-8">
      <PageTitle title="Organizer Dashboard" />
      {boards.map(({ club, view, d }, i) => (
        <section key={club.slug} aria-labelledby={`org-${club.slug}`} className={i ? "mt-16 pt-10" : "mt-6"}>
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h2 id={`org-${club.slug}`} className="min-w-0 scroll-mt-20 text-headline">{club.name}</h2>
            <Link href={`/c/${club.slug}/organize`} className="btn-secondary btn-sm shrink-0"><IconEdit />Edit club</Link>
          </div>
          {view && d && (
            <p className="mt-1 text-fg-muted">
              {d.since ? `Meeting since ${monthLabel(d.since)}` : "Hasn't met yet"}
              {view.chapter.schedule ? ` · ${view.chapter.schedule}` : ""} · {d.growth.total} {d.growth.total === 1 ? "member" : "members"}
            </p>
          )}
          {view && d ? (
            <ClubDashboard d={d} slug={club.slug} organize={`/c/${club.slug}/organize`} clubName={club.name} inviteCode={view.inviteCode} idp={`-${club.slug}`} />
          ) : (
            <p className="card mt-6 p-5 text-fg-muted">This club&rsquo;s dashboard couldn&rsquo;t be loaded. Try again in a minute.</p>
          )}
        </section>
      ))}
    </div>
  );
}
