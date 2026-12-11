import { requireAccount } from "./account";
import { AccountNav } from "./AccountNav";

/**
 * My Account (was My Events; Jordan, 11 Dec): a sub-menu under the header with Dashboard (organizers only),
 * Book Club, Events and Settings, each its own page under /me. The person's name sits at the right of the
 * sub-menu, the one place that says who is signed in (the "Signed in as" eyebrow is gone).
 */
export default async function AccountLayout({ children }: LayoutProps<"/me">) {
  const { me, organizer } = await requireAccount("/me");
  const tabs = [
    ...(organizer ? [{ href: "/me/dashboard", label: "Dashboard" }] : []),
    { href: "/me/clubs", label: "Book Club" },
    { href: "/me/events", label: "Events" },
    { href: "/me/settings", label: "Settings" },
  ];
  return (
    <>
      <AccountNav tabs={tabs} name={me.name} />
      {children}
    </>
  );
}
