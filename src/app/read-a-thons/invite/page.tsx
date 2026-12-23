import type { Metadata } from "next";
import { EventForm } from "./EventForm";
import { popularCovers } from "@/lib/marathon-events";
import { PageTitle } from "@/components/PageTitle";
import { FromAppNote } from "@/components/FromApp";
import { currentPerson } from "@/lib/members";
import { fromApp } from "@/lib/app-return";

export const metadata: Metadata = {
  title: "Invite people to a read-a-thon",
  description: "Make a free invite for a read-a-thon: date options, place, overnight plans and chaperones. Families reply; you get the headcount.",
};

export default async function InvitePage({ searchParams }: PageProps<"/read-a-thons/invite">) {
  const q = await searchParams;
  const { book } = q;
  const [covers, me, from] = await Promise.all([popularCovers(), currentPerson(), fromApp(q)]);
  const here = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => typeof e[1] === "string"));
  return (
    <div className="page py-10">
      <PageTitle
        crumbs={[{ label: "Read-a-thons", href: "/read-a-thons" }, { label: "Invite people" }]}
        title="Invite people to a read-a-thon"
        lead={<>
          Fill this in once and you get an invite page to share. Families say which dates work, who&rsquo;s coming and how they can help.
          You see the headcount and pick the date. Free{me ? ", and it goes on your account" : ", no account"}.
        </>}
      />
      <div>
        <FromAppNote from={from} made="read-a-thon" signInFirst={me ? undefined : `/signin?next=${encodeURIComponent(`/read-a-thons/invite?${here}`)}`} />
        <EventForm
          initialBook={typeof book === "string" ? book : undefined}
          covers={covers}
          signedIn={Boolean(me)}
          carry={from && from !== "unregistered" ? from.carry : ""}
        />
      </div>
    </div>
  );
}
