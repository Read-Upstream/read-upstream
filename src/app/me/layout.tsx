import { requireAccount } from "./account";
import { AccountNav } from "./AccountNav";

/**
 * My Account (was My Events; Jordan, 11 Dec): a sub-menu under the header with Dashboard (organizers only),
 * My Book Clubs, Events and Settings, each its own page under /me. The person's initials and name sit at the left
 * of the sub-menu, the one place that says who is signed in (the "Signed in as" eyebrow is gone).
 */
export default async function AccountLayout({ children }: LayoutProps<"/me">) {
  const { me, organizer } = await requireAccount("/me");
  return (
    <>
      <AccountNav organizer={organizer} name={me.name} />
      {children}
    </>
  );
}
