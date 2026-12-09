import Link from "next/link";
import type { Metadata } from "next";
import { EventForm } from "./EventForm";

export const metadata: Metadata = {
  title: "Invite people to a read-aloud marathon",
  description: "Make a free invite for a read-aloud marathon: date options, place, overnight plans and chaperones. Families reply; you get the headcount.",
};

export default async function InvitePage({ searchParams }: PageProps<"/marathons/invite">) {
  const { book } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <p className="eyebrow">
        <Link href="/marathons" className="hover:underline">Read-aloud marathons</Link>
      </p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Invite people to a marathon</h1>
      <p className="mt-3 text-lg">
        Fill this in once and you get an invite page to share. Families say which dates work, who&rsquo;s coming and how they can help.
        You see the headcount, pick the date, and turn the replies into a role sheet. Free, no account.
      </p>
      <div className="mt-8">
        <EventForm initialBook={typeof book === "string" ? book : undefined} />
      </div>
    </div>
  );
}
