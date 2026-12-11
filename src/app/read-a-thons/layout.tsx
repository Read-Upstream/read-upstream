import { ReadAThonsNav } from "@/components/SubNav";

/** The Books sub-menu, Read-a-thons lit, on every read-a-thon page but an invite (its own layout; Jordan, 11 Dec). */
export default function Layout({ children }: LayoutProps<"/read-a-thons">) {
  return (
    <>
      <ReadAThonsNav />
      {children}
    </>
  );
}
