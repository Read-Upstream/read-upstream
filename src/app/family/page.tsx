import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { IconExample, IconFriends, IconInvite, IconMonthly } from "@/components/Icons";
import { PageTitle } from "@/components/PageTitle";
import { StepCards } from "@/components/Steps";
import { FAMILY_APPS, HAS_FAMILY_APPS, SHOWING_SAMPLES } from "@/lib/family-apps";
import { shareMeta } from "@/lib/share";

export const metadata: Metadata = shareMeta({
  path: "/family",
  title: "Raise a reading family",
  description: "Pick a family app for your kids’ reading at home, and use Read Upstream for book clubs and read-a-thons with other families.",
  preview: "Kids who read start with a family that reads.",
});

const STEPS = [
  { title: "Pick a family app", body: "Each one above has agreed to the same public standard.", Icon: IconExample },
  { title: "Set up your family there", body: "You make the account and add your kids in the app, not here.", Icon: IconMonthly },
  { title: "Read with other families", body: "Join a book club or plan a read-a-thon on Read Upstream.", Icon: IconFriends },
  { title: "Link the two, if you like", body: "Some apps can bring in your own clubs and books. You see what an app asks for before you say yes.", Icon: IconInvite },
];

/** Raise a reading family (Jordan, 11 Dec). Off until an app is listed in src/lib/family-apps.ts. */
export default function FamilyPage() {
  if (!HAS_FAMILY_APPS) notFound();
  return (
    <div className="page py-10 sm:py-14">
      <PageTitle
        title="Raise a reading family"
        lead="Read Upstream is for grown-ups: book clubs, read-a-thons and good books. For your kids’ own reading at home, pick a family app."
      />

      <section aria-labelledby="apps">
        <h2 id="apps" className="text-headline">Pick a family app</h2>
        {SHOWING_SAMPLES && <p className="card mt-4 p-4">These are made-up apps on a test copy of the site. The live site shows only real ones.</p>}
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {FAMILY_APPS.map((a) => (
            <li key={a.id} className="card flex flex-col p-5">
              <h3 className="serif text-subheading">{a.name}</h3>
              <p className="mt-1.5">{a.blurb}</p>
              <dl className="mt-4 space-y-1 text-sm">
                {[["Made by", a.maker], ["Cost", a.cost], ["Ties to Read Upstream", a.ties]].map(([k, v]) => (
                  <div key={k} className="flex flex-wrap gap-x-2">
                    <dt className="font-semibold">{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 pt-5">
                <a href={a.setupUrl} className="btn-primary" rel="noopener">Set up with {a.name}</a>
                <a href={a.privacyUrl} className="link text-sm" rel="noopener">Its privacy policy</a>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-2xl text-sm text-fg-muted">
          Other companies make these apps. A listing means an app has agreed to{" "}
          <Link href="/developers/family-apps" className="link">our standard for family apps</Link>. It isn&rsquo;t a recommendation.
        </p>
      </section>

      <section className="mt-16" aria-labelledby="how">
        <h2 id="how" className="text-headline">How it works</h2>
        <StepCards items={STEPS} className="mt-6" />
      </section>

      <section className="mt-16 max-w-reading" aria-labelledby="why-apart">
        <h2 id="why-apart" className="text-headline">Why your kids&rsquo; reading isn&rsquo;t kept here</h2>
        <p className="mt-3">
          Read Upstream&rsquo;s code and book data are open to everyone, and accounts are for adults. Kids&rsquo; names, ages and
          reading belong with a company that asks for your consent and answers for keeping them safe. Every listed app has
          agreed never to send us anything about your kids.
        </p>
      </section>

      <section className="mt-16" aria-labelledby="with-others">
        <h2 id="with-others" className="text-headline">Read with other families</h2>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/start" className="btn-secondary">Start a book club</Link>
          <Link href="/read-a-thons" className="btn-secondary">Plan a read-a-thon</Link>
          <Link href="/clubs" className="btn-secondary">See the book clubs</Link>
        </div>
      </section>
    </div>
  );
}
