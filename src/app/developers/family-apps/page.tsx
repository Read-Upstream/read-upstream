import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";
import { StepNumber } from "@/components/Steps";
import { FAMILY_APP_STANDARD, HAS_FAMILY_APPS } from "@/lib/family-apps";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Standard for family apps",
  description: "What an app must do before Read Upstream lists it for families.",
};

const DOCS = `${SITE.repo}/blob/main/docs/family-apps.md`;

export default function FamilyAppStandard() {
  return (
    <div className="page page-reading py-10">
      <PageTitle
        crumbs={[{ label: "Developers", href: "/developers" }, { label: "Family apps" }]}
        title="Standard for family apps"
        lead="Read Upstream can send parents to apps that handle kids’ reading at home. An app must meet all five points to be listed. They’re the same for every app."
      />
      <ol className="space-y-8">
        {FAMILY_APP_STANDARD.map((s, i) => (
          <li key={s.title}>
            <StepNumber n={i + 1} />
            <h2 className="mt-3 text-heading">{s.title}</h2>
            <p className="mt-2">{s.body}</p>
          </li>
        ))}
      </ol>

      <section className="mt-12">
        <h2 className="text-heading">Get your app listed</h2>
        <p className="mt-2">
          Open an issue on GitHub that answers each point. Applications are public, so anyone can check them. The{" "}
          <a href={DOCS} className="link">guide for family apps</a> says what to include. You don&rsquo;t need a listing to{" "}
          <Link href="/developers" className="link">build on Read Upstream</Link>.{!HAS_FAMILY_APPS && " No app is listed yet."}
        </p>
        <a href={`${SITE.repo}/issues/new?title=${encodeURIComponent("Family app: your app’s name")}`} className="btn-primary mt-5">
          Apply on GitHub
        </a>
      </section>

      <section className="mt-12">
        <h2 className="text-heading">What a listing means</h2>
        <p className="mt-2">
          The app&rsquo;s makers have said publicly that it meets these points. It isn&rsquo;t a recommendation or an audit, and a
          listed app gets no private data and no say in what Read Upstream publishes. An app that stops meeting the standard comes
          off the list. To report one, <a href={`${SITE.repo}/issues`} className="link">open an issue</a>.
        </p>
      </section>
    </div>
  );
}
