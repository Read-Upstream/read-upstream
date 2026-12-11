import { ClubsNav } from "@/components/SubNav";
import { AccountNav } from "@/app/(account)/me/AccountNav";
import { myAccount } from "@/app/(account)/me/account";

/**
 * A club's pages sit where their breadcrumbs say (clubRoot): under My Account's My Book Clubs for someone in the
 * club, else under Clubs' Book Clubs. The sub-menu follows, with that tab lit on every page of the club (Jordan, 11 Dec).
 */
export default async function ClubLayout({ children, params }: LayoutProps<"/c/[slug]">) {
  const { slug } = await params;
  const account = await myAccount().catch(() => null);
  const inClub = Boolean(account?.clubs.some((c) => c.slug === slug));
  return (
    <>
      {account && inClub ? <AccountNav organizer={account.organizer} name={account.me.name} /> : <ClubsNav />}
      {children}
    </>
  );
}
