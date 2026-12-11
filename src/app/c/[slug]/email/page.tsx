import Link from "next/link";
import { clubRoot } from "@/components/Breadcrumbs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getChapter } from "@/lib/db";
import { currentPerson } from "@/lib/members";
import { DAILY_CAP, autoSettings, canEmailClub, recentEmails, recipientsFor, sentToday, templateData } from "@/lib/club-email";
import { buildTemplate, pickerTemplates } from "@/lib/email-templates";
import { membersOf, roleIn } from "@/lib/members";
import { emailOn } from "@/lib/email";
import { formatDate } from "@/lib/dates";
import { EmailForm } from "./EmailForm";
import { AutoEmails } from "./AutoEmails";
import { PageTitle } from "@/components/PageTitle";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Email the club", robots: { index: false } };

export default async function EmailClubPage({ params }: PageProps<"/c/[slug]/email">) {
  const { slug } = await params;
  const [c, me] = await Promise.all([getChapter(slug), currentPerson()]);
  if (!c) notFound();

  const crumbs = [clubRoot(Boolean(me), c.slug), { label: c.name, href: `/c/${c.slug}` }, { label: "Email the club" }];
  if (!me) {
    return (
      <div className="page py-10">
        <PageTitle crumbs={crumbs} title="Email the club">
          <p className="mt-3">
            Sign in with your own account so members&rsquo; replies come to your inbox.{" "}
            <Link href={`/signin?next=/c/${c.slug}/email`} className="link">
              Sign in
            </Link>
          </p>
        </PageTitle>
      </div>
    );
  }
  if (!(await canEmailClub(c, me))) {
    return (
      <div className="page py-10">
        <PageTitle crumbs={crumbs} title="Email the club">
          <p className="mt-3">Organizers, and the host of the next meeting, can email the club from here.</p>
        </PageTitle>
      </div>
    );
  }

  const [{ on, off }, today, recent, data, role, auto, members] = await Promise.all([
    recipientsFor(c.id, me.id),
    sentToday(c.id),
    recentEmails(c.id, 5),
    templateData(c, me),
    roleIn(c.id, me.id),
    autoSettings(c.slug),
    membersOf(c.id),
  ]);
  const templates = pickerTemplates(data);
  const autoFrom = members.find((m) => m.id === auto.senderId && m.role === "organizer")?.name ?? null;
  const previews = {
    announce: buildTemplate(data.voting ? "picked" : "announce", data),
    recap: buildTemplate("recap", data),
    welcome: buildTemplate("welcome", { ...data, member: "Sam" }),
  };
  return (
    <div className="page py-10">
      <PageTitle crumbs={crumbs} title="Email the club">
        <p className="mt-2 text-fg-muted">
          Each member gets their own copy from &ldquo;{me.name} via {c.name}&rdquo;. When they reply, it goes straight to your inbox at{" "}
          <span className="font-semibold text-fg">{me.email}</span>, not to everyone.
        </p>
      </PageTitle>
      {!emailOn() ? (
        <p className="card p-5">Club emails aren&rsquo;t switched on for Read Upstream yet. They will be soon.</p>
      ) : (
        <EmailForm
          slug={c.slug}
          count={on.length}
          off={off}
          left={Math.max(0, DAILY_CAP - today)}
          cap={DAILY_CAP}
          templates={templates}
        />
      )}
      {role === "organizer" && (
        <AutoEmails
          slug={c.slug}
          initial={auto.auto}
          from={autoFrom}
          me={me.name}
          voting={data.voting}
          previews={previews}
          on={emailOn()}
        />
      )}
      {recent.length > 0 && (
        <section className="mt-10" aria-labelledby="sent">
          <h2 id="sent" className="text-subheading">Sent lately</h2>
          <ul className="mt-2 divide-y divide-line">
            {recent.map((e) => (
              <li key={e.id} className="py-2 text-sm">
                <span className="font-semibold">{e.subject}</span>
                <span className="block text-fg-muted">
                  {e.sender ?? "Someone"} · {formatDate(e.sent_at.slice(0, 10))} · {e.recipients} {e.recipients === 1 ? "member" : "members"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
