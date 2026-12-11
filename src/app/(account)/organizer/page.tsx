import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { organizerViewFor } from "@/lib/db";
import { dashboardFor } from "@/lib/dashboard";
import { monthLabel } from "@/lib/history";
import { ClubDashboard } from "@/app/c/[slug]/dashboard/ClubDashboard";
import { requireAccount, pickClub } from "../me/account";
import { ClubSwitch } from "../me/ClubSwitch";
import { PageTop } from "../me/PageTop";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Organizer dashboard · My Account", robots: { index: false } };

/**
 * My Account › Organizer, at /organizer (was Dashboard at /me/dashboard; Jordan, 11 Dec): one club you organize at
 * a time. "Organizer Dashboard" is the page title; the club toggle sits at the top right with Edit club under it,
 * and the club's name is the section title. Organizers only.
 */
export default async function OrganizerTab({ searchParams }: PageProps<"/organizer">) {
  const { clubs } = await requireAccount("/organizer");
  const mine = clubs.filter((c) => c.role === "organizer");
  if (!mine.length) redirect("/me/clubs");
  const club = pickClub(mine, (await searchParams).club)!;
  const view = await organizerViewFor(club.slug);
  const d = view ? await dashboardFor(view) : null;

  return (
    <div className="page py-8">
      <PageTop
        title="Organizer Dashboard"
        action={
          <>
            {mine.length > 1 && <ClubSwitch clubs={mine} current={club.slug} path="/organizer" />}
            <Link href={`/c/${club.slug}/organize`} className="btn-secondary btn-sm">Edit club</Link>
          </>
        }
      />
      <section className="mt-8" aria-labelledby="org-club">
        <h2 id="org-club" className="text-headline">{club.name}</h2>
        {view && d && (
          <p className="mt-1 text-fg-muted">
            {d.since ? `Meeting since ${monthLabel(d.since)}` : "Hasn't met yet"}
            {view.chapter.schedule ? ` · ${view.chapter.schedule}` : ""} · {d.growth.total} {d.growth.total === 1 ? "member" : "members"}
          </p>
        )}
      </section>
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
