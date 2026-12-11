import { BooksNav } from "@/components/SubNav";
import { AccountNav } from "@/app/(account)/me/AccountNav";
import { myAccount } from "@/app/(account)/me/account";

/**
 * A read-a-thon invite sits under My Account's Events for someone signed in (its breadcrumbs start there), and under
 * Books' Read-a-thons for families without an account. The sub-menu follows (Jordan, 11 Dec).
 */
export default async function EventLayout({ children }: LayoutProps<"/read-a-thons/e/[slug]">) {
  const account = await myAccount().catch(() => null);
  return (
    <>
      {account ? <AccountNav organizer={account.organizer} name={account.me.name} /> : <BooksNav />}
      {children}
    </>
  );
}
