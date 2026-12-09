import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { clubsOf, currentPerson } from "@/lib/members";
import { AUDIENCE_LABEL } from "@/lib/clubs";
import type { Audience } from "@/lib/types";
import { AudienceIcon } from "@/components/ClubIcons";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { SignOutButton } from "./SignOutButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My book clubs", robots: { index: false } };

export default async function Me() {
  const me = await currentPerson();
  if (!me) redirect("/signin?next=/me");
  const clubs = await clubsOf(me.id);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="eyebrow">Signed in as {me.name}</p>
      <h1 className="mt-1 text-title">My book clubs</h1>

      {clubs.length === 0 ? (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">You&rsquo;re not in a book club yet.</p>
          <p className="mt-1 text-fg-muted">Open an invite link from a friend, or start one yourself.</p>
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {clubs.map((c) => (
            <li key={c.slug}>
              <Link href={`/c/${c.slug}`} className="card flex items-center gap-4 p-4 no-underline hover:border-fg">
                <AudienceIcon audience={c.audience as Audience} size={44} />
                <span className="min-w-0 flex-1">
                  <span className="serif block text-subheading leading-tight text-fg">{c.name}</span>
                  <span className="text-sm text-fg-muted">
                    {AUDIENCE_LABEL[c.audience as Audience] ?? "Book club"} · {c.role === "organizer" ? "Organizer" : "Member"}
                  </span>
                </span>
                <span aria-hidden="true" className="text-heading text-fg">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link href="/start" className="btn-secondary mt-6">Start a book club with your community</Link>

      <div className="mt-10">
        <HomeScreenSteps />
      </div>

      <div className="mt-10 border-t border-line pt-6">
        <SignOutButton />
      </div>
    </div>
  );
}
