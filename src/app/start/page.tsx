import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { StartForm } from "./StartForm";

export const metadata: Metadata = shareMeta({
  path: "/start",
  title: "Start a book club",
  description:
    "Start a book club with your community. A page for your club, book lists, a simple format and a record of every meeting. No cost. Completely free.",
});

export default async function Start({ searchParams }: PageProps<"/start">) {
  const { existing } = await searchParams;
  const bring = existing === "1";
  return (
    <div className="page py-10 sm:py-14">
      <p className="eyebrow">No cost. Completely free.</p>
      {bring ? (
        <>
          <h1 className="mt-2 text-title">Bring your book club</h1>
          <p className="mt-3 max-w-2xl text-lg">
            Keep your name, your people and your schedule. Answer a few questions, then paste in the books you&rsquo;ve
            already read and invite your members. About five minutes.
          </p>
        </>
      ) : (
        <>
          <h1 className="mt-2 text-title">Start a book club with your community</h1>
          <p className="mt-3 max-w-2xl text-lg">
            Three people and a book is enough. Answer two questions and your club&rsquo;s page is ready. Then take two minutes
            to set the place, the time and the first book. Already meeting? Choose &ldquo;A club that already meets&rdquo;.
          </p>
        </>
      )}

      <div className="mt-10">
        <StartForm key={bring ? "existing" : "new"} initialKind={bring ? "existing" : "new"} />
      </div>

    </div>
  );
}
