"use client";

import { BackToApp } from "@/components/FromApp";
import type { WayBack } from "@/lib/app-return";
import Link from "next/link";
import { eventsRoot } from "@/components/Breadcrumbs";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import QRCode from "qrcode";
import { useRouter } from "next/navigation";
import { rememberKey } from "@/lib/organizer-key";
import { CopyShare } from "@/components/CopyShare";
import { deleteMarathonEvent, deleteReply, getOrganizerEvent, setFinalDate } from "@/app/marathon-actions";
import { EventForm, VISIBILITY } from "@/app/read-a-thons/invite/EventForm";
import { Fact, SavedFacts } from "@/components/Saved";
import type { OrganizerEvent } from "@/lib/marathon-events";
import { HELPS, chaperonesStillNeeded, dateLabel, eventSpan, eventTitle, type Response } from "@/lib/marathon-event-types";
import { QR_COLORS } from "@/design/brand";
import { PageTitle } from "@/components/PageTitle";
import { daySpan, fmtTime, readingTimesText } from "@/lib/reading-times";

function going(r: Response, date: string | null) {
  if (!date) return true;
  return r.dates[date] !== "no";
}

export function EventOrganizer({
  slug,
  orgKey,
  initial,
  bookTitle,
  isNew,
  startEditing = false,
  covers,
  back,
}: {
  slug: string;
  orgKey: string;
  initial: OrganizerEvent;
  bookTitle: string;
  isNew: boolean;
  /** Open straight into the edit form (?edit=1, e.g. from My Events or the invite page). */
  startEditing?: boolean;
  /** Popular read-a-thon covers for the edit form's book chooser. */
  covers?: Record<string, string | null>;
  /** The app that sent them to make this, to go back to (docs/api.md). */
  back?: WayBack | null;
}) {
  const [ev, setEv] = useState(initial);
  const [editing, setEditing] = useState(startEditing);
  const router = useRouter();
  const [qr, setQr] = useState("");
  const [pending, startTransition] = useTransition();
  const d = ev.details;
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://readupstream.org",
  );
  const [removing, setRemoving] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const inviteUrl = `${origin}/read-a-thons/e/${slug}`;
  const orgUrl = `${origin}/read-a-thons/e/${slug}/organize?k=${encodeURIComponent(orgKey)}`;
  // No date picked yet: ask families outright to choose the date that works best (Jordan, 10 Dec). A date picked but
  // only its month shown: say the day isn't set yet. A set day: say it.
  const message = `You're invited: ${eventTitle(bookTitle)}, with ${d.group}. ${
    !ev.finalDate
      ? `Please choose the date that works best for your family here`
      : d.monthOnly
        ? `It's planned for ${dateLabel(ev.finalDate, eventSpan(d), true)}, and the exact day isn't set yet. Say you're coming here, and we'll confirm the day`
        : `It's on ${dateLabel(ev.finalDate, eventSpan(d))}. Reply here`
  }: ${inviteUrl}`;

  useEffect(() => {
    QRCode.toDataURL(inviteUrl, { margin: 1, width: 320, color: QR_COLORS }).then(setQr, () => {});
  }, [inviteUrl]);

  const tally = useMemo(
    () =>
      d.dates.map((date) => {
        const t = { date, yes: 0, maybe: 0, no: 0, kids: 0, adults: 0 };
        for (const r of ev.responses) {
          const a = r.dates[date];
          if (a) t[a] += 1;
          if (a === "yes") {
            t.kids += r.kids;
            t.adults += r.adults;
          }
        }
        return t;
      }),
    [d.dates, ev.responses],
  );
  const best = tally.reduce((b, t) => (t.yes + t.maybe / 2 > b.yes + b.maybe / 2 ? t : b), tally[0]);
  const coming = ev.responses.filter((r) => going(r, ev.finalDate));
  const kidsCount = coming.reduce((a, r) => a + r.kids, 0);
  const adultsCount = coming.reduce((a, r) => a + r.adults, 0);

  const refresh = () => startTransition(async () => setEv((await getOrganizerEvent(slug, orgKey)) ?? ev));
  const seen = VISIBILITY.find(([v]) => v === ev.visibility) ?? VISIBILITY[0];
  const chaperoneVolunteers = coming.filter((r) => r.helps.includes("chaperone") || r.helps.includes("overnight")).length;
  const chaperonesWanted = chaperonesStillNeeded(d, chaperoneVolunteers);
  const remove = () =>
    startTransition(async () => {
      setDeleteError("");
      if (await deleteMarathonEvent(slug, orgKey)) router.push("/read-a-thons");
      else setDeleteError("That didn't work. Open this page from your organizer link and try again.");
    });
  const pick = (date: string | null) => startTransition(async () => setEv((await setFinalDate(slug, orgKey, date)) ?? ev));

  if (editing)
    return (
      <div className="page py-10">
        <PageTitle
          crumbs={[eventsRoot, { label: eventTitle(bookTitle), href: `/read-a-thons/e/${slug}` }, { label: "Edit the invite" }]}
          title="Edit the invite"
          action={<button type="button" className="btn-quiet btn-sm" onClick={() => setEditing(false)}>Back to organizer tools</button>}
        />
        <div>
          <EventForm
            edit={{ slug, orgKey, details: d, priv: ev.priv, visibility: ev.visibility, finalDate: ev.finalDate }}
            covers={covers}
            signedIn={ev.onMyAccount}
            onSaved={() => {
              // Saved, then show it: the invite page, with the saved details read-only (Jordan, 10 Dec).
              if (orgKey && !ev.onMyAccount) rememberKey(`marathon:${slug}`, orgKey);
              router.push(`/read-a-thons/e/${slug}?saved=1`);
            }}
          />
        </div>
      </div>
    );

  return (
    <div className="@container page py-10">
      <PageTitle
        crumbs={[eventsRoot, { label: eventTitle(bookTitle), href: `/read-a-thons/e/${slug}` }, { label: "Organizer tools" }]}
        title={eventTitle(bookTitle)}
      >
        <p className="mt-1 text-fg-muted">
          {ev.onMyAccount ? "Organizer tools. Only you see this page." : "Organizer tools. Only people with your organizer link see this page."}
        </p>
      </PageTitle>
      {back && (
        <div className="mb-6">
          <BackToApp back={back} text="Your read-a-thon is ready. Share the invite from here, or go back." />
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn-secondary" onClick={() => setEditing(true)}>Edit the invite</button>
        <Link href={`/read-a-thons/e/${slug}`} className="btn-quiet">See the invite as families will</Link>
      </div>
      {/* The saved settings, read-only, so the organizer can see a change took (Jordan, 11 Dec). */}
      <SavedFacts className="card mt-6 p-5" onEdit={() => setEditing(true)}>
        {/* The hours and, when it's only part of them, the reading times (Jordan, 12 Dec). */}
        <Fact label="Hours">
          {d.days.map((day, i) => {
            const { s, e } = daySpan(day);
            return (
              <span key={i} className="block">
                {d.days.length > 1 ? `Day ${i + 1}: ` : ""}
                {fmtTime(s, d.timeFormat)} to {fmtTime(e, d.timeFormat)}
                <span className="block text-sm text-fg-muted">{readingTimesText(day, d.timeFormat) || "Reading the whole time"}</span>
              </span>
            );
          })}
        </Fact>
        <Fact label="Who can find it">
          <span className="font-semibold">{seen[1]}</span>
          <span className="block text-sm text-fg-muted">{seen[2]}</span>
        </Fact>
        <Fact label="Chaperones">
          {d.chaperones.length + chaperoneVolunteers} so far
          {d.chaperonesNeeded ? ` of ${d.chaperonesNeeded} needed` : ""}
          {chaperonesWanted > 0 && <span className="block text-sm text-fg-muted">The invite asks for {chaperonesWanted} more, with a sign-up.</span>}
        </Fact>
      </SavedFacts>
      {isNew && (
        <p className="mt-3 text-fg-muted">Check the invite page, and edit anything, before you share it. Changes show up right away.</p>
      )}

      {/* Signed in, it's on the account: no private link to keep (Jordan, 12 Dec). My Account lists it on any device. */}
      {isNew && !ev.onMyAccount && (
        <section className="mt-6 border-l-4 border-accent bg-surface p-5" aria-labelledby="save-h">
          <h2 id="save-h" className="text-heading">Save your private organizer link</h2>
          <p className="mt-1">
            This link is the only way back to these tools (this phone remembers it too). Don&rsquo;t share it: anyone with it can see replies
            and contact details.
          </p>
          <p className="mt-3 break-all rounded-sm bg-page p-2 font-mono text-sm">{orgUrl}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <CopyShare url={orgUrl} copyLabel="Copy organizer link" shareLabel="Save it" />
            <a
              className="btn-secondary"
              href={`mailto:${encodeURIComponent(ev.priv.email)}?subject=${encodeURIComponent(`Organizer link: ${eventTitle(bookTitle)} (${d.group})`)}&body=${encodeURIComponent(orgUrl)}`}
            >
              Email it to myself
            </a>
          </div>
        </section>
      )}

      <section className="card mt-8 grid gap-6 p-5 @xl:grid-cols-[1fr_auto]" aria-labelledby="share-h">
        <div>
          <h2 id="share-h" className="text-heading">Share the invite</h2>
          <p className="mt-1 text-fg-muted">Send this to families: in your group email, a text thread, or on a screen with the QR code.</p>
          <p className="mt-3 break-all font-semibold">
            <Link href={`/read-a-thons/e/${slug}`} className="underline">{inviteUrl}</Link>
          </p>
          <CopyShare url={inviteUrl} shareLabel="Share invite" copyLabel="Copy invite link" className="mt-3" />
          <p className="label mt-5">A message you can paste</p>
          <p className="inset text-sm">{message}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            {d.book ? (
              <Link href={`/read-a-thons/e/${slug}#schedule-h`} className="underline">Reading schedule</Link>
            ) : (
              <Link href={`/read-a-thons/${d.marathonId}`} className="underline">Reading plan and wall chart</Link>
            )}
          </div>
        </div>
        {qr && <img src={qr} alt="QR code for the invite" width={160} height={160} className="rounded-sm border border-line" />}
      </section>

      <section className="mt-10" aria-labelledby="dates-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="dates-h" className="text-heading">{ev.finalDate ? "The date" : "Which date works"}</h2>
          <button type="button" className="link text-sm" onClick={refresh} disabled={pending}>
            {pending ? "Checking…" : "Check for new replies"}
          </button>
        </div>
        <ul className="mt-3 grid gap-3 @xl:grid-cols-2">
          {tally.map((t) => {
            const isFinal = ev.finalDate === t.date;
            return (
              <li key={t.date} className={`card p-4 ${isFinal ? "border-fg ring-2 ring-fg" : ""}`}>
                <p className="serif text-subheading leading-tight">{dateLabel(t.date, eventSpan(d))}</p>
                <p className="mt-2">
                  <strong>{t.yes}</strong> yes · {t.maybe} maybe · {t.no} no
                </p>
                <p className="text-sm text-fg-muted">From the yeses: {t.kids} kids, {t.adults} adults</p>
                {isFinal ? (
                  <p className="mt-3 font-semibold">
                    The date is set.{" "}
                    <button type="button" className="text-sm underline" onClick={() => pick(null)} disabled={pending}>Undo</button>
                  </p>
                ) : (
                  !ev.finalDate && (
                    <button type="button" className={`${t === best && t.yes > 0 ? "btn-primary" : "btn-secondary"} mt-3`} onClick={() => pick(t.date)} disabled={pending}>
                      Set this as the date
                    </button>
                  )
                )}
              </li>
            );
          })}
        </ul>
        {!ev.finalDate && (
          <p className="mt-2 text-sm text-fg-muted">Setting the date changes the invite to &ldquo;It&rsquo;s on&rdquo; and shows the street address, if you added one.</p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="who-h">
        <h2 id="who-h" className="text-heading">Who&rsquo;s coming</h2>
        <p className="mt-1">
          {ev.responses.length} {ev.responses.length === 1 ? "family has" : "families have"} replied.{" "}
          {ev.finalDate ? "Coming on the date" : "In total"}: <strong>{kidsCount} kids</strong> and <strong>{adultsCount} adults</strong>.
        </p>
        <div className="mt-4 grid gap-3 @xl:grid-cols-2">
          {HELPS.filter(([id]) => id !== "secondNight" || d.secondNight).map(([id, label]) => {
            const names = coming.filter((r) => r.helps.includes(id)).map((r) => r.name);
            return (
              <div key={id} className="inset">
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-fg-muted">{names.length ? names.join(", ") : "No one yet"}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="replies-h">
        <h2 id="replies-h" className="text-heading">Replies</h2>
        {ev.responses.length === 0 && <p className="mt-2 text-fg-muted">No replies yet. Share the invite to get started.</p>}
        <ul className="mt-3">
          {ev.responses.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="serif text-subheading">{r.name}</p>
                <a
                  href={r.contact.includes("@") ? `mailto:${r.contact}` : `tel:${r.contact.replace(/[^\d+]/g, "")}`}
                  className="link"
                >
                  {r.contact}
                </a>
              </div>
              <p className="mt-1 text-sm">
                {r.kids > 0 ? `Kids: ${r.kids}. ` : ""}
                Adults: {r.adults}.
              </p>
              <p className="text-sm">
                {d.dates.map((x) => `${dateLabel(x, 1).split(",").slice(0, 2).join(",")}: ${r.dates[x] ?? "no answer"}`).join(" · ")}
              </p>
              {r.helps.includes("secondNight") && <p className="text-sm">Staying the second night.</p>}
              {r.helps.some((h) => h !== "secondNight") && (
                <p className="text-sm">Can help: {r.helps.filter((h) => h !== "secondNight").map((h) => HELPS.find(([id]) => id === h)?.[1]).join(", ")}</p>
              )}
              {r.foodNeeds && <p className="text-sm">Food: {r.foodNeeds}</p>}
              {r.note && <p className="mt-1 text-sm italic">&ldquo;{r.note}&rdquo;</p>}
              {removing === r.id ? (
                <p className="mt-2 text-sm">
                  Remove {r.name}&rsquo;s reply?{" "}
                  <button
                    type="button"
                    className="link"
                    onClick={() => startTransition(async () => setEv((await deleteReply(slug, orgKey, r.id)) ?? ev))}
                  >
                    Yes, remove
                  </button>{" "}
                  <button type="button" className="underline" onClick={() => setRemoving(null)}>Keep it</button>
                </p>
              ) : (
                <button type="button" className="mt-2 text-sm text-fg-muted underline" onClick={() => setRemoving(r.id)}>
                  Remove this reply
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 pt-6" aria-labelledby="delete-h">
        <h2 id="delete-h" className="text-subheading">Delete this read-a-thon</h2>
        {confirmDelete ? (
          <div className="mt-2" role="alert">
            <p className="font-semibold">
              Delete it for good? The invite link stops working and all {ev.responses.length} {ev.responses.length === 1 ? "reply is" : "replies are"} deleted too. This can&rsquo;t be undone.
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" disabled={pending} onClick={remove}>
                {pending ? "Deleting…" : "Yes, delete it"}
              </button>
              <button type="button" className="btn-secondary" disabled={pending} onClick={() => setConfirmDelete(false)}>Keep it</button>
            </div>
            {deleteError && <p className="mt-2 font-semibold">{deleteError}</p>}
          </div>
        ) : (
          <>
            <p className="mt-1 text-sm text-fg-muted">Takes it off the site, with its replies. You&rsquo;ll be asked to confirm.</p>
            <button type="button" className="btn-secondary mt-3" onClick={() => setConfirmDelete(true)}>Delete this read-a-thon</button>
          </>
        )}
      </section>
    </div>
  );
}
