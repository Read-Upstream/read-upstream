import Link from "next/link";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { chapterForPage, getChapter, rawChapter } from "@/lib/db";
import { shareMeta } from "@/lib/share";
import { currentPerson, roleIn } from "@/lib/members";
import { AUDIENCE_LABEL, MEMBERS_SEE_WHERE, hidesWhere, isKidsClub, nextSession, publicClub, rsvpable, publicWhere, takesNewMembers } from "@/lib/clubs";
import { todayISO } from "@/lib/dates";
import { AudienceIcon } from "@/components/ClubIcons";
import { AuthForm } from "@/components/AuthForm";
import { MeetingHeader } from "@/components/MeetingCard";
import { JoinButton } from "./JoinButton";
import { clubRoot } from "@/components/Breadcrumbs";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
/**
 * An invite link is shared as the bare link (Jordan, 12 Dec), so its preview says what it is: "Join <club>", with the
 * club's own picture (./opengraph-image.tsx). Public facts only, as on the club page: no venue, time or invite code.
 */
export async function generateMetadata({ params }: PageProps<"/c/[slug]/join">): Promise<Metadata> {
  const { slug } = await params;
  const c = await chapterForPage(slug).catch(() => null);
  const base = { robots: { index: false }, referrer: "no-referrer" } as const;
  if (!c) return { title: "Join a book club", ...base };
  const where = publicWhere(c);
  return shareMeta({
    path: `/c/${c.slug}/join`,
    title: `Join ${c.name}`,
    description: `You're invited to ${c.name}, a book club for ${AUDIENCE_LABEL[c.audience].toLowerCase()}${where ? `. ${where}` : ""}. Free on Read Upstream.`,
    ...base,
  });
}

export default async function Join({ params, searchParams }: PageProps<"/c/[slug]/join">) {
  const { slug } = await params;
  const { i, have } = await searchParams;
  const code = typeof i === "string" ? i : "";
  const [raw, club, me] = await Promise.all([rawChapter(slug), getChapter(slug), currentPerson()]);
  if (!raw || !club) redirect("/");
  if (me && (await roleIn(raw.id, me.id))) redirect(`/c/${slug}`);

  // A club taking new members needs no invite link: Join and RSVP (Jordan, 12 Dec). The banner's sign-up link lands here.
  const open = takesNewMembers(club);
  const valid = open || Boolean(code && raw.invite_code && code === raw.invite_code);
  // Someone with a working invite, or joining an open club, sees when it meets; anyone else sees only the month.
  // The venue's name and address stay for members either way.
  // Where and when a kids' or family club meets is for its members, invite or not (Jordan, 22 Dec).
  const hidden = hidesWhere(club);
  const c = isKidsClub(club.audience) ? publicClub(club) : open ? { ...club, place: null } : valid ? club : publicClub(club);
  const today = todayISO();
  const upcoming = (open ? nextSession(club.meetings, today) : null) ?? club.meetings.find((m) => m.date >= today);
  const rsvpTo = open && rsvpable(upcoming) ? upcoming : null;
  const pending = open && upcoming && !rsvpable(upcoming);
  const next = c.meetings.find((m) => m.id === upcoming?.id);
  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams({ ...(code ? { i: code } : {}), ...extra });
    const t = p.toString();
    return `/c/${slug}/join${t ? `?${t}` : ""}`;
  };
  const here = qs({});
  const signingIn = have === "1";

  return (
    <div className="page page-form py-10">
      <PageTitle
        crumbs={[clubRoot(false), { label: c.name, href: `/c/${slug}` }, { label: "Join" }]}
        icon={<AudienceIcon audience={c.audience} size={48} />}
        title={c.name}
      >
        <p className="mt-2 text-fg-muted">
          {open ? "Taking new members" : <>You&rsquo;re invited</>} · {AUDIENCE_LABEL[c.audience]}
          {c.schedule ? ` · ${c.schedule}` : ""}
          {open ? (publicWhere(c) ? ` · ${publicWhere(c)}` : "") : c.virtual ? " · Virtual" : ""}
        </p>
        {hidden && <p className="mt-2 text-fg-muted">{MEMBERS_SEE_WHERE}.</p>}
      </PageTitle>
      {next && (
        <div className="card mt-6 p-4">
          {open && <p className="mb-3 text-sm font-semibold">{rsvpTo ? "Next session" : pending ? "Next session · date pending" : "Next meeting"}</p>}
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
          {open && rsvpTo && <p className="mt-2">Join and you&rsquo;re on the list for the next session. You can change your RSVP any time.</p>}
          {pending && <p className="mt-2">The day isn&rsquo;t set yet. Join now and you can RSVP once it is.</p>}
          <JoinButton slug={slug} code={code} open={open} label={rsvpTo ? "Join and RSVP" : `Join ${c.name}`} />
        </div>
      ) : (
        <div className="mt-6">
          <p className="text-base">
            {signingIn
              ? `Sign in to join${rsvpTo ? " and RSVP" : ""}.`
              : <>Create an account to join{rsvpTo ? " and RSVP" : ""}. It takes a minute, costs nothing and works for every club you&rsquo;re in.</>}
          </p>
          <div className="card mt-4 p-5">
            <AuthForm
              mode={signingIn ? "signin" : "signup"}
              next={here}
              kidsNote={isKidsClub(c.audience)}
              otherHref={signingIn ? qs({}) : qs({ have: "1" })}
            />
          </div>
        </div>
      )}
    </div>
  );
}
