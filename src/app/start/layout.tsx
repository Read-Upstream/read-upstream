import { UpstreamNav } from "@/components/SubNav";

/** Under Read Upstream in the header; the Clubs menu is gone (Jordan, 11 Dec). Start a Book Club is reached from buttons, not the header. */
export default function Layout({ children }: LayoutProps<"/start">) {
  return (
    <>
      <UpstreamNav />
      {children}
    </>
  );
}
