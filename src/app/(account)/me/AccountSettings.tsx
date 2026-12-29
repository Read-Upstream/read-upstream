"use client";

import { useActionState, useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { deleteMyAccount, saveAccount, type AccountState } from "@/app/member-actions";
import { Fact, SavedFacts } from "@/components/Saved";
import { IconEdit } from "@/components/Icons";
import { PageTitle } from "@/components/PageTitle";

const IDLE: AccountState = { status: "idle", message: "" };

/** The top of My Account › Settings and Your account: name, email and password (Saved, then edit), the email
 *  switches, and deleting the account. Edit sits at the top right of the page, the main action, as on every My
 *  Account page (PageTitle; Jordan, 11 Dec). */
export function AccountSettings({ name, email, emails }: { name: string; email: string; emails?: ReactNode }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  return (
    <>
      <PageTitle
        title="Settings"
        action={
          !editing && (
            <button type="button" onClick={() => setEditing(true)} className="btn-secondary btn-sm">
              <IconEdit />Edit
            </button>
          )
        }
      />
      <section className="mt-8" aria-labelledby="your-account">
        <h2 id="your-account" className="text-heading">Your account</h2>
        {editing ? (
          <EditAccount
            name={name}
            email={email}
            onDone={() => {
              setEditing(false);
              router.refresh();
            }}
          />
        ) : (
          // One row: Name, Email, Password (Jordan, 10 Dec); Edit is at the top of the page.
          <SavedFacts row className="card mt-3 p-5">
            <Fact label="Name">{name}</Fact>
            <Fact label="Email"><span className="break-words">{email}</span></Fact>
            <Fact label="Password">
              <button type="button" onClick={() => setEditing(true)} className="link">Change password</button>
            </Fact>
          </SavedFacts>
        )}
        {emails}
        <DeleteAccount />
      </section>
    </>
  );
}

function EditAccount({ name, email, onDone }: { name: string; email: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveAccount, IDLE);
  const [newEmail, setNewEmail] = useState(email);
  const [password, setPassword] = useState("");
  useEffect(() => {
    if (state.status === "ok") onDone();
  }, [state, onDone]);
  const err = (f: string) => (state.status === "error" && state.field === f ? state.message : null);
  const needsCurrent = newEmail.trim().toLowerCase() !== email || password.length > 0;
  return (
    <form action={action} className="card mt-3 space-y-4 p-5">
      <div>
        <label htmlFor="acct-name" className="label">Name</label>
        <input id="acct-name" name="name" defaultValue={name} maxLength={80} autoComplete="name" required className="field sm:max-w-md" />
        <p className="help">Members of your clubs see it.</p>
        {err("name") && <p role="alert" className="mt-1 font-semibold">{err("name")}</p>}
      </div>
      <div>
        <label htmlFor="acct-email" className="label">Email</label>
        <input
          id="acct-email"
          name="email"
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          maxLength={254}
          autoComplete="email"
          required
          className="field sm:max-w-md"
        />
        <p className="help">You sign in with it, and reminders and club emails go to it.</p>
        {err("email") && <p role="alert" className="mt-1 font-semibold">{err("email")}</p>}
      </div>
      <div>
        <label htmlFor="acct-password" className="label">New password <span className="font-normal text-fg-muted">(optional)</span></label>
        <input
          id="acct-password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          maxLength={200}
          autoComplete="new-password"
          className="field sm:max-w-md"
        />
        <p className="help">Leave blank to keep your password. At least 8 characters. Changing it signs you out on other devices.</p>
        {err("password") && <p role="alert" className="mt-1 font-semibold">{err("password")}</p>}
      </div>
      {needsCurrent && (
        <div>
          <label htmlFor="acct-current" className="label">Current password</label>
          <input id="acct-current" name="current" type="password" autoComplete="current-password" required className="field sm:max-w-md" />
          <p className="help">To change your email or password, confirm it&rsquo;s you. Forgot it? <Link href="/forgot" className="link">Reset it by email</Link>.</p>
          {err("current") && <p role="alert" className="mt-1 font-semibold">{err("current")}</p>}
        </div>
      )}
      {state.status === "error" && <p role="alert" className="font-semibold">{state.field ? `Not saved yet. ${state.message}` : state.message}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={pending} className="btn-primary">{pending ? "Saving…" : "Save"}</button>
        <button type="button" onClick={onDone} className="btn-quiet">Cancel</button>
      </div>
    </form>
  );
}

function DeleteAccount() {
  const [state, action, pending] = useActionState(deleteMyAccount, IDLE);

  const err = (f: string) => (state.status === "error" && state.field === f ? state.message : null);
  return (
    <details className="disclosure mt-4">
      <summary>Delete my account</summary>
      <form action={action} className="mt-3 space-y-4">
        <p className="max-w-reading">
          This deletes your account, your club memberships, RSVPs, ratings and reviews, your read-aloud log, and your email settings, for good. It
          can&rsquo;t be undone. Clubs you organize keep running for their other organizers, so if you&rsquo;re the only one, make someone else an organizer first. Read-a-thons keep running from their organizer links. Questions or
          books you suggested stay on them without your name.
        </p>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="confirm" value="yes" required className="check mt-0.5" />
          <span className="font-semibold">I understand. Delete my account and my data.</span>
        </label>
        {err("confirm") && <p role="alert" className="font-semibold">{err("confirm")}</p>}
        <div>
          <label htmlFor="del-current" className="label">Your password</label>
          <input id="del-current" name="current" type="password" autoComplete="current-password" required className="field sm:max-w-md" />
          {err("current") && <p role="alert" className="mt-1 font-semibold">{err("current")}</p>}
        </div>
        {state.status === "error" && !state.field && <p role="alert" className="font-semibold">{state.message}</p>}
        <button type="submit" disabled={pending} className="btn-secondary">{pending ? "Deleting…" : "Delete my account"}</button>
      </form>
    </details>
  );
}
