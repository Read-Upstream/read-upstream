import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { StartForm } from "./StartForm";
import { PageTitle } from "@/components/PageTitle";
import { currentPerson } from "@/lib/members";

export const dynamic = "force-dynamic";

export const metadata: Metadata = shareMeta({
  path: "/start",
  title: "Start a book club",
  description:
    "Start a book club with your community. A page for your club, book lists, a simple format and a record of every meeting. No cost. Completely free.",
});

export default async function Start({ searchParams }: PageProps<"/start">) {
  const { existing } = await searchParams;
  const bring = existing === "1";
  const p = await currentPerson();
  const me = p ? { name: p.name, email: p.email } : null;
  return (
    <div className="page py-10 sm:py-14">
      {bring ? (
        <PageTitle
          title="Bring your book club"
          lead={<>
            Keep your name, your people and your schedule. Answer a few questions, then paste in the books you&rsquo;ve
            already read and invite your members. About five minutes. No cost, completely free.
          </>}
        />
      ) : (
        <PageTitle
          title="Start a book club with your community"
          lead={<>
            Three people and a book is enough. Answer two questions and your club&rsquo;s page is ready. Then take two minutes
            to set the place, the time and the first book. No cost, completely free. Already meeting? Choose &ldquo;A club that
            already meets&rdquo;.
          </>}
        />
      )}

      <div>
        <StartForm key={bring ? "existing" : "new"} initialKind={bring ? "existing" : "new"} me={me} />
      </div>

    </div>
  );
}
