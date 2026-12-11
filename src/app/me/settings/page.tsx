import type { Metadata } from "next";
import { clubEmailsOn } from "@/lib/club-email";
import { emailOn } from "@/lib/email";
import { remindersOn } from "@/lib/members";
import { HomeScreenSteps } from "@/components/HomeScreenSteps";
import { AccountSettings } from "../AccountSettings";
import { ConnectedApps } from "../ConnectedApps";
import { RemindersToggle } from "../RemindersToggle";
import { ClubEmailsToggle } from "../ClubEmailsToggle";
import { requireAccount } from "../account";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Settings · My Account", robots: { index: false } };

/** My Account › Settings: Your account, Connected apps, then Put Read Upstream on your home screen (Jordan, 11 Dec). */
export default async function SettingsTab({ searchParams }: PageProps<"/me/settings">) {
  const { me, clubs } = await requireAccount("/me/settings");
  const { error } = await searchParams;
  const [reminders, clubEmails] = await Promise.all([remindersOn(me.id), clubEmailsOn(me.id)]);
  return (
    <div className="page py-8">
      <h1 className="sr-only">Settings</h1>
      <AccountSettings
        name={me.name}
        email={me.email}
        first
        emails={
          clubs.length > 0 ? (
            emailOn() ? (
              <div className="card mt-3 space-y-4 p-5">
                <RemindersToggle initial={reminders} />
                <ClubEmailsToggle initial={clubEmails} />
              </div>
            ) : (
              <p className="card mt-3 p-5 text-fg-muted">
                Meeting reminders and club emails are coming soon. Until then, use Add to calendar on each meeting.
              </p>
            )
          ) : null
        }
      />
      <ConnectedApps personId={me.id} error={typeof error === "string" ? error : undefined} />
      <div className="mt-10">
        <HomeScreenSteps />
      </div>
    </div>
  );
}
