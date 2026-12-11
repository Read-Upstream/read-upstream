import type { Metadata } from "next";
import { EventForm } from "./EventForm";
import { popularCovers } from "@/lib/marathon-events";
import { Breadcrumbs } from "@/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Invite people to a read-a-thon",
  description: "Make a free invite for a read-a-thon: date options, place, overnight plans and chaperones. Families reply; you get the headcount.",
};

export default async function InvitePage({ searchParams }: PageProps<"/read-a-thons/invite">) {
  const { book } = await searchParams;
  const covers = await popularCovers();
  return (
    <div className="page py-10">
      <Breadcrumbs items={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: "Invite people" }]} />
      <h1 className="mt-2 text-title">Invite people to a read-a-thon</h1>
      <p className="mt-3 text-lg">
        Fill this in once and you get an invite page to share. Families say which dates work, who&rsquo;s coming and how they can help.
        You see the headcount and pick the date. Free, no account.
      </p>
      <div className="mt-8">
        <EventForm initialBook={typeof book === "string" ? book : undefined} covers={covers} />
      </div>
    </div>
  );
}
