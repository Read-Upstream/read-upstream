import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { authorizeOrganizer, updateClub } from "@/lib/db";
import { organizerAccess, withExtras } from "@/lib/organizer";
import { addMember, currentPerson } from "@/lib/members";
import { releaseHeldRatings } from "@/lib/meetings";
import { wayBack } from "@/lib/app-return";
import { OrganizerGate } from "./OrganizerGate";
import { OrganizerClient } from "./OrganizerClient";

export const dynamic = "force-dynamic";
// Reading a long pasted history and matching every title can take most of a minute.
export const maxDuration = 120;
export const metadata: Metadata = {
  title: "Edit club",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function OrganizePage({ params, searchParams }: PageProps<"/c/[slug]/organize">) {
  const { slug } = await params;
  const q = await searchParams;
  const { k, setup, book, author } = q;
  const key = typeof k === "string" ? k : "";
  const me = await currentPerson();

  // An organizer link from before accounts (Jordan, 12 Dec): it still works, once. Signed in, it ties the club to this
  // account and the link is never needed again. Signed out, the gate asks them to sign in or make an account first.
  const byKey = key ? await authorizeOrganizer(slug, key) : null;
  if (byKey && me) {
    await addMember(byKey.chapter.id, me.id, "organizer");
    // Once means once: the link stops working, so nobody who finds it later can make themselves an organizer.
    await updateClub(byKey.chapter.id, { organizer_key_hash: null });
    // Ratings a club brought with its history, held for whoever claims it (0049): they become this person's own.
    await releaseHeldRatings(byKey.chapter.id, me.id);
    redirect(`/c/${slug}/organize${setup === "1" ? "?setup=1" : ""}`);
  }
  if (byKey) return <OrganizerGate slug={slug} claim={`/c/${slug}/organize?k=${encodeURIComponent(key)}`} signedIn={false} />;

  const view = await organizerAccess(slug, "");
  if (!view) return <OrganizerGate slug={slug} tried={Boolean(key)} signedIn={Boolean(me)} />;
  const data = await withExtras(view);
  return (
    <OrganizerClient
      slug={slug}
      initial={data}
      startInSetup={setup === "1" || !view.setupDone}
      back={await wayBack(q, { club: view.chapter.id })}
      firstBook={typeof book === "string" && book.trim() ? { title: book.trim().slice(0, 200), author: typeof author === "string" ? author.trim().slice(0, 120) : "" } : null}
    />
  );
}
