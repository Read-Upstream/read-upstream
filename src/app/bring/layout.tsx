import { UpstreamNav } from "@/components/SubNav";

/** Read Upstream's Bring Your Book Club (Jordan, 11 Dec). */
export default function Layout({ children }: LayoutProps<"/bring">) {
  return (
    <>
      <UpstreamNav />
      {children}
    </>
  );
}
