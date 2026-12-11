import { ClubsNav } from "@/components/SubNav";

/** The Clubs sub-menu (Book Clubs, Start a Book Club, Bring Your Book Club; Jordan, 11 Dec). */
export default function Layout({ children }: LayoutProps<"/clubs">) {
  return (
    <>
      <ClubsNav />
      {children}
    </>
  );
}
