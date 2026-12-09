"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { CopyShare } from "@/components/CopyShare";
import { deleteReply, getOrganizerEvent, setFinalDate } from "@/app/marathon-actions";
import { EventForm } from "@/app/marathons/invite/EventForm";
import type { OrganizerEvent } from "@/lib/marathon-events";
import { HELPS, dateLabel, rosterKey, type Response } from "@/lib/marathon-event-types";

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
}: {
  slug: string;
  orgKey: string;
  initial: OrganizerEvent;
  bookTitle: string;
  isNew: boolean;
}) {
  const [ev, setEv] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [qr, setQr] = useState("");
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const d = ev.details;
  const origin = useSyncExternalStore(
    () => () => {},
    () => window.location.origin,
    () => "https://readupstream.org",
  );
  const [removing, setRemoving] = useState<string | null>(null);
  const inviteUrl = `${origin}/marathons/e/${slug}`;
  const orgUrl = `${origin}/marathons/e/${slug}/organize?k=${encodeURIComponent(orgKey)}`;
  const message = `You're invited: ${bookTitle}, read aloud, cover to cover, with ${d.group}. ${
    ev.finalDate ? `It's on ${dateLabel(ev.finalDate, d.days.length)}.` : "Which date works for your family?"
  } Reply here: ${inviteUrl}`;

  useEffect(() => {
    QRCode.toDataURL(inviteUrl, { margin: 1, width: 320, color: { dark: "#1E2E3A", light: "#FFFDF8" } }).then(setQr, () => {});
  }, [inviteUrl]);

  const tally = useMemo(
    () =>
      d.dates.map((date) => {
        const t = { date, yes: 0, maybe: 0, no: 0, kids: 0, adults: 0 };
        for (const r of ev.responses) {
          const a = r.dates[date];
          if (a) t[a] += 1;
          if (a === "yes") {
            t.kids += r.kids.length;
            t.adults += r.adults;
          }
        }
        return t;
      }),
    [d.dates, ev.responses],
  );
  const best = tally.reduce((b, t) => (t.yes + t.maybe / 2 > b.yes + b.maybe / 2 ? t : b), tally[0]);
  const coming = ev.responses.filter((r) => going(r, ev.finalDate));
  const kidsCount = coming.reduce((a, r) => a + r.kids.length, 0);
  const adultsCount = coming.reduce((a, r) => a + r.adults, 0);

  const refresh = () => startTransition(async () => setEv((await getOrganizerEvent(slug, orgKey)) ?? ev));
  const pick = (date: string | null) => startTransition(async () => setEv((await setFinalDate(slug, orgKey, date)) ?? ev));

  function toRoleSheet() {
    const readers = coming.flatMap((r) => [
      ...r.kids.map((k) => ({ name: k.name, strength: k.strength })),
      ...(r.adults > 0 ? [{ name: r.name.split(" ")[0], strength: 4 }] : []),
    ]);
    try {
      localStorage.setItem(rosterKey(d.marathonId), JSON.stringify(readers));
    } catch {}
    router.push(`/marathons/${d.marathonId}/roles?from=invite`);
  }

  if (editing)
    return (
      <div className="mx-auto max-w-2xl px-4 py-10">
        <button type="button" className="text-sm font-semibold underline" onClick={() => setEditing(false)}>Back to organizer tools</button>
        <h1 className="mt-3 text-4xl">Edit the invite</h1>
        <div className="mt-6">
          <EventForm
            edit={{ slug, orgKey, details: d, priv: ev.priv }}
            onSaved={() => {
              setEditing(false);
              refresh();
            }}
          />
        </div>
      </div>
    );

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="eyebrow">Marathon organizer · private</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">{d.group}: {bookTitle}</h1>

      {isNew && (
        <section className="mt-6 border-l-4 border-salmon bg-card p-5" aria-labelledby="save-h">
          <h2 id="save-h" className="text-2xl">Save your private organizer link</h2>
          <p className="mt-1">
            This link is the only way back to these tools (this phone remembers it too). Don&rsquo;t share it: anyone with it can see replies
            and contact details.
          </p>
          <p className="mt-3 break-all rounded bg-paper p-2 font-mono text-sm">{orgUrl}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <CopyShare url={orgUrl} copyLabel="Copy organizer link" shareLabel="Save it" title="My marathon organizer link" />
            <a
              className="btn-secondary"
              href={`mailto:${encodeURIComponent(ev.priv.email)}?subject=${encodeURIComponent(`Organizer link: ${d.group} ${bookTitle} marathon`)}&body=${encodeURIComponent(orgUrl)}`}
            >
              Email it to myself
            </a>
          </div>
        </section>
      )}

      <section className="card mt-8 grid gap-6 p-5 sm:grid-cols-[1fr_auto]" aria-labelledby="share-h">
        <div>
          <h2 id="share-h" className="text-2xl">Share the invite</h2>
          <p className="mt-1 text-muted">Send this to families: in your group email, a text thread, or on a screen with the QR code.</p>
          <p className="mt-3 break-all font-semibold">
            <Link href={`/marathons/e/${slug}`} className="underline">{inviteUrl}</Link>
          </p>
          <CopyShare url={inviteUrl} text={message} title={`${bookTitle} marathon`} className="mt-3" />
          <p className="label mt-5">A message you can paste</p>
          <p className="rounded-md border border-rule bg-paper p-3 text-sm">{message}</p>
          <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
            <button type="button" className="underline" onClick={() => setEditing(true)}>Edit the invite</button>
            <Link href={`/marathons/${d.marathonId}`} className="underline">Reading plan and wall chart</Link>
          </div>
        </div>
        {qr && <img src={qr} alt="QR code for the invite" width={160} height={160} className="rounded border border-rule" />}
      </section>

      <section className="mt-10" aria-labelledby="dates-h">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="dates-h" className="text-2xl">{ev.finalDate ? "The date" : "Which date works"}</h2>
          <button type="button" className="text-sm font-semibold underline" onClick={refresh} disabled={pending}>
            {pending ? "Checking…" : "Check for new replies"}
          </button>
        </div>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {tally.map((t) => {
            const isFinal = ev.finalDate === t.date;
            return (
              <li key={t.date} className={`card p-4 ${isFinal ? "border-ink ring-2 ring-ink" : ""}`}>
                <p className="serif text-xl leading-tight">{dateLabel(t.date, d.days.length)}</p>
                <p className="mt-2">
                  <strong>{t.yes}</strong> yes · {t.maybe} maybe · {t.no} no
                </p>
                <p className="text-sm text-muted">From the yeses: {t.kids} kids, {t.adults} adults</p>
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
          <p className="mt-2 text-sm text-muted">Setting the date changes the invite to &ldquo;It&rsquo;s on&rdquo; and shows the street address, if you added one.</p>
        )}
      </section>

      <section className="mt-10" aria-labelledby="who-h">
        <h2 id="who-h" className="text-2xl">Who&rsquo;s coming</h2>
        <p className="mt-1">
          {ev.responses.length} {ev.responses.length === 1 ? "family has" : "families have"} replied.{" "}
          {ev.finalDate ? "Coming on the date" : "In total"}: <strong>{kidsCount} kids</strong> and <strong>{adultsCount} adults</strong>.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {HELPS.map(([id, label]) => {
            const names = coming.filter((r) => r.helps.includes(id)).map((r) => r.name);
            return (
              <div key={id} className="rounded-md border border-rule p-3">
                <p className="font-semibold">{label}</p>
                <p className="text-sm text-muted">{names.length ? names.join(", ") : "No one yet"}</p>
              </div>
            );
          })}
        </div>
        <button type="button" className="btn-primary mt-5" onClick={toRoleSheet} disabled={kidsCount + coming.length === 0}>
          Make a role sheet from these replies
        </button>
        <p className="mt-1 text-sm text-muted">
          Brings in each kid with their reading strength, plus one adult per family. You can change anything before making the sheet.
        </p>
      </section>

      <section className="mt-10" aria-labelledby="replies-h">
        <h2 id="replies-h" className="text-2xl">Replies</h2>
        {ev.responses.length === 0 && <p className="mt-2 text-muted">No replies yet. Share the invite to get started.</p>}
        <ul className="mt-3 divide-y divide-rule border-y border-rule">
          {ev.responses.map((r) => (
            <li key={r.id} className="py-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="serif text-xl">{r.name}</p>
                <a
                  href={r.contact.includes("@") ? `mailto:${r.contact}` : `tel:${r.contact.replace(/[^\d+]/g, "")}`}
                  className="font-semibold underline"
                >
                  {r.contact}
                </a>
              </div>
              <p className="mt-1 text-sm">
                {r.kids.length > 0 ? `Kids: ${r.kids.map((k) => `${k.name} (${k.strength})`).join(", ")}. ` : ""}
                Adults: {r.adults}.
              </p>
              <p className="text-sm">
                {d.dates.map((x) => `${dateLabel(x, 1).split(",").slice(0, 2).join(",")}: ${r.dates[x] ?? "no answer"}`).join(" · ")}
              </p>
              {r.helps.length > 0 && (
                <p className="text-sm">Can help: {r.helps.map((h) => HELPS.find(([id]) => id === h)?.[1]).join(", ")}</p>
              )}
              {r.foodNeeds && <p className="text-sm">Food: {r.foodNeeds}</p>}
              {r.note && <p className="mt-1 text-sm italic">&ldquo;{r.note}&rdquo;</p>}
              {removing === r.id ? (
                <p className="mt-2 text-sm">
                  Remove {r.name}&rsquo;s reply?{" "}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => startTransition(async () => setEv((await deleteReply(slug, orgKey, r.id)) ?? ev))}
                  >
                    Yes, remove
                  </button>{" "}
                  <button type="button" className="underline" onClick={() => setRemoving(null)}>Keep it</button>
                </p>
              ) : (
                <button type="button" className="mt-2 text-sm text-muted underline" onClick={() => setRemoving(r.id)}>
                  Remove this reply
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
