import { UpstreamNav } from "@/components/SubNav";

/** /clubs sits under Read Upstream's Book Clubs (Jordan, 11 Dec). */
export default function Layout({ children }: LayoutProps<"/clubs">) {
  return (
    <>
      <UpstreamNav />
      {children}
    </>
  );
}
