import { BooksNav } from "@/components/SubNav";

/** The Books sub-menu on every page under /lists, with the tab it sits under lit (Jordan, 11 Dec). */
export default function Layout({ children }: LayoutProps<"/lists">) {
  return (
    <>
      <BooksNav />
      {children}
    </>
  );
}
