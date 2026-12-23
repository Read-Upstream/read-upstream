import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { StartForm } from "./StartForm";
import { PageTitle } from "@/components/PageTitle";
import { FromAppNote } from "@/components/FromApp";
import { currentPerson } from "@/lib/members";
import { fromApp } from "@/lib/app-return";
import { isAudience } from "@/lib/clubs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = shareMeta({
  path: "/start",
  title: "Start a book club",
  description:
    "Start a book club with your community. A page for your club, book lists, a simple format and a record of every meeting. No cost. Completely free.",
});

export default async function Start({ searchParams }: PageProps<"/start">) {
  const q = await searchParams;
  const bring = q.existing === "1";
  const from = await fromApp(q);
  // Details an app (or any link) can fill in: docs/api.md.
  const text = (k: string, len: number) => (typeof q[k] === "string" ? q[k].trim().slice(0, len) : "");
  const audience = text("audience", 20);
  const fill = {
    name: text("name", 80),
    audience: isAudience(audience) ? audience : null,
    ages: text("ages", 40),
    town: text("town", 80),
    zip: text("zip", 5),
    virtual: q.virtual === "1",
  };
  // The first book waits for the setup step that asks for it; the way back goes along too.
  const carry = new URLSearchParams(from && from !== "unregistered" ? from.carry : "");
  for (const [k, len] of [["book", 200], ["author", 120]] as const) if (text(k, len)) carry.set(k, text(k, len));
  const here = new URLSearchParams(Object.entries(q).filter((e): e is [string, string] => typeof e[1] === "string")).toString();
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
        <FromAppNote from={from} made="club" />
        <StartForm
          key={bring ? "existing" : "new"}
          initialKind={bring ? "existing" : "new"}
          me={me}
          fill={fill}
          carry={carry.toString()}
          here={`/start${here ? `?${here}` : ""}`}
        />
      </div>

    </div>
  );
}
