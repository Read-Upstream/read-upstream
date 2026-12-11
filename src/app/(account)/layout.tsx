import { requireAccount } from "./me/account";
import { AccountNav } from "./me/AccountNav";

/**
 * My Account: a sub-menu under the header with Organizer (organizers only, at /organizer), My Book Clubs, Events
 * and Settings (Jordan, 11 Dec). One layout for all of them, so moving between tabs swaps only the page under the
 * sub-menu. The person's initials and name sit at the left of the sub-menu.
 */
export default async function AccountLayout({ children }: LayoutProps<"/">) {
  const { me, organizer } = await requireAccount("/me");
  return (
    <>
      <AccountNav organizer={organizer} name={me.name} />
      {children}
    </>
  );
}
