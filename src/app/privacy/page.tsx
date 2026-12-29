import Link from "next/link";
import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { FishBullet } from "@/components/ClubIcons";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Read Upstream collects, why, and how to have it deleted. Never sold, no ads.",
};

/** Plain-language privacy page (Jordan, 10 Dec). Update UPDATED whenever what we collect changes. */
const UPDATED = "29 December 2026";

function Bullets({ items }: { items: React.ReactNode[] }) {
  return (
    <ul className="mt-3 space-y-2">
      {items.map((x, i) => (
        <li key={i} className="flex gap-3">
          <FishBullet size={18} className="h-lh shrink-0" />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

export default function Privacy() {
  const mail = `mailto:${SITE.privacyEmail}`;
  return (
    <div className="page page-reading py-12">
      <PageTitle title="What we collect, and why">
        <p className="serif mt-4 text-heading leading-snug">
          We collect only what it takes to run your book club. We never sell it, there are no ads, and we don&rsquo;t track you
          around the web.
        </p>
        <p className="mt-3 text-sm text-fg-muted">Last updated {UPDATED}.</p>
      </PageTitle>

      <h2 className="mt-10 text-heading">If you start or bring a club</h2>
      <Bullets
        items={[
          <><strong>Your email.</strong> Your club is tied to your account, so your email is how you sign in to run it, how you reset a forgotten password, and how we reach you about your club. A read-a-thon made while signed in goes on your account the same way; one made signed out keeps a private organizer link, and its email is how you get that link back. It is never shown on your club&rsquo;s page.</>,
          <><strong>Your club&rsquo;s details:</strong> its name, city, who it&rsquo;s for, and when and where it meets. These are on your club&rsquo;s page for anyone to see, like a sign on the door. A kids&rsquo; or family club starts with its city and coming meeting dates shown to members only; its organizer can change that. If you meet at home, the street address is never on the public page.</>,
          <><strong>Your zip code</strong>, if you give it, so we can point people near you toward your club. It is never shown.</>,
        ]}
      />

      <h2 className="mt-10 text-heading">If you make an account or join a club</h2>
      <Bullets
        items={[
          <><strong>Your name, email and password.</strong> Your password is stored scrambled; nobody at Read Upstream can read it.</>,
          <><strong>Your clubs and meetings:</strong> which clubs you&rsquo;re in, whether you&rsquo;re coming, and the books you propose.</>,
          <><strong>Who&rsquo;s in your club.</strong> Signed-in members of a club see its member list: each name, organizers marked, and the month they joined. Visitors see only how many members there are. You choose whether members see your full name or your first name and last initial, in <Link href="/me/settings#your-name" className="link">My Account › Settings</Link>. Emails are never shown.</>,
          <><strong>Meeting records:</strong> the ratings, the questions a book raised, and who should read it. These are kept without names.</>,
          <><strong>Your read-aloud log</strong>, if you keep one: for each entry, the day, the book, how many minutes if you say, and which app added it, if one did. It holds nothing about kids, not even how many were listening. Only you see it. An app you connect can add to it only if you approve that, and it sees only the entries it added. You can change, delete or download all of it in <Link href="/me/read-alouds" className="link">My Account › Read-alouds</Link>.</>,
          <><strong>Your email settings.</strong> Every email we send has a link to stop them, and you can switch them off in <Link href="/me/settings" className="link">My Account › Settings</Link>.</>,
        ]}
      />

      <h2 className="mt-10 text-heading">Everyone else</h2>
      <Bullets
        items={[
          <>If you leave your email on a club&rsquo;s page or suggest an edit to a book page, we keep what you wrote so the right person can reply.</>,
          <>To stop spam, we keep a one-way scrambled code made from your internet address. We can&rsquo;t turn it back into the address.</>,
          <>Your browser keeps your light or dark setting, your sign-in, and any organizer links you use, so you don&rsquo;t have to find them again. No advertising or tracking cookies.</>,
        ]}
      />

      <h2 className="mt-10 text-heading">Kids</h2>
      <p className="mt-2">
        Kids&rsquo; clubs are always run by a parent. We don&rsquo;t ask kids for an email or an account; kids take part through a
        parent.
      </p>

      <h2 className="mt-10 text-heading">Who else sees it</h2>
      <p className="mt-2">
        Nobody buys it, and no advertiser sees it. A few services run the site for us and handle data only to do that job: Supabase
        (our database and sign-in), Vercel (hosting) and Resend (sending email).
      </p>
      <p className="mt-3">
        If you choose to connect another app to your account, such as {SITE.supporters[0].name}, it sees only what that connection
        says it will, and you can disconnect it any time from <Link href="/me/settings#connected-apps" className="link">My Account › Settings</Link>.
      </p>
      <p className="mt-3">
        The site is open source, so anyone can check exactly what it stores in the{" "}
        <a href={SITE.repo} className="link">code on GitHub</a>.
      </p>

      <h2 className="mt-10 text-heading">Getting a copy, or deleting it</h2>
      <p className="mt-2">
        Organizers can download their club&rsquo;s whole record any time. To delete your account, your club, or your email from
        anything here, write to <a href={mail} className="link">{SITE.privacyEmail}</a> and we&rsquo;ll do it within 30 days. You
        can also ask us what we hold about you.
      </p>

      <h2 className="mt-10 text-heading">Changes</h2>
      <p className="mt-2">
        If what we collect changes, we&rsquo;ll update this page and its date first.
      </p>
    </div>
  );
}
