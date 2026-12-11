import type { Metadata } from "next";
import { EventForm } from "./EventForm";
import { popularCovers } from "@/lib/marathon-events";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = {
  title: "Invite people to a read-a-thon",
  description: "Make a free invite for a read-a-thon: date options, place, overnight plans and chaperones. Families reply; you get the headcount.",
};

export default async function InvitePage({ searchParams }: PageProps<"/read-a-thons/invite">) {
  const { book } = await searchParams;
  const covers = await popularCovers();
  return (
    <div className="page py-10">
      <PageTitle
        crumbs={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: "Invite people" }]}
        title="Invite people to a read-a-thon"
        lead={<>
          Fill this in once and you get an invite page to share. Families say which dates work, who&rsquo;s coming and how they can help.
          You see the headcount and pick the date. Free, no account.
        </>}
      />
      <div>
        <EventForm initialBook={typeof book === "string" ? book : undefined} covers={covers} />
      </div>
    </div>
  );
}
