import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getChapter, rawChapter } from "@/lib/db";
import { currentPerson, roleIn } from "@/lib/members";
import { AUDIENCE_LABEL, isKidsClub, publicClub } from "@/lib/clubs";
import { todayISO } from "@/lib/dates";
import { AudienceIcon } from "@/components/ClubIcons";
import { AuthForm } from "@/components/AuthForm";
import { MeetingHeader } from "@/components/MeetingCard";
import { JoinButton } from "./JoinButton";
import { Breadcrumbs, clubRoot } from "@/components/Breadcrumbs";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Join a book club", robots: { index: false }, referrer: "no-referrer" };

export default async function Join({ params, searchParams }: PageProps<"/c/[slug]/join">) {
  const { slug } = await params;
  const { i } = await searchParams;
  const code = typeof i === "string" ? i : "";
  const [raw, club, me] = await Promise.all([rawChapter(slug), getChapter(slug), currentPerson()]);
  if (!raw || !club) redirect("/");
  if (me && (await roleIn(raw.id, me.id))) redirect(`/c/${slug}`);

  const valid = Boolean(code && raw.invite_code && code === raw.invite_code);
  // Someone with a working invite sees when the club meets; anyone else sees only the month.
  const c = valid ? club : publicClub(club);
  const next = c.meetings.find((m) => m.date >= todayISO());
  const here = `/c/${slug}/join?i=${encodeURIComponent(code)}`;

  return (
    <div className="page page-form py-10">
      <Breadcrumbs items={[clubRoot(false), { label: c.name, href: `/c/${slug}` }, { label: "Join" }]} className="mb-6" />
      <p className="eyebrow">You&rsquo;re invited</p>
      <div className="mt-2 flex items-center gap-3">
        <AudienceIcon audience={c.audience} size={48} />
        <div>
          <h1 className="text-title">{c.name}</h1>
          <p className="text-fg-muted">
            {AUDIENCE_LABEL[c.audience]}
            {c.schedule ? ` · ${c.schedule}` : ""}
            {c.virtual ? " · Virtual" : ""}
          </p>
        </div>
      </div>
      {next && (
        <div className="card mt-6 p-4">
          <MeetingHeader m={next} time={c.meeting_time} tz={c.virtual ? c.time_zone : null} />
        </div>
      )}

      {!valid ? (
        <div className="card mt-6 p-5">
          <p className="serif text-subheading">This invite link has expired.</p>
          <p className="mt-1">Ask whoever sent it for a new one. You can still see the club&rsquo;s page.</p>
          <Link href={`/c/${slug}`} className="btn-secondary mt-4">See the club page</Link>
        </div>
      ) : me ? (
        <div className="mt-6">
          <p>
            Signed in as <b>{me.name}</b>. As a member you can propose books
            {raw.who_can_invite === "members" ? ", invite friends" : ""} and see who else is in the club
            {c.virtual ? ". You'll also get the video call link" : ""}.
          </p>
          <JoinButton slug={slug} code={code} name={c.name} />
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-lg">Create an account to join. It takes a minute, costs nothing and works for every club you&rsquo;re in.</p>
          <div className="card mt-4 p-5">
            <AuthForm mode="signup" next={here} kidsNote={isKidsClub(c.audience)} />
          </div>
        </div>
      )}
    </div>
  );
}
