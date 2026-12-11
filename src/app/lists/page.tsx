import type { Metadata } from "next";
import { shareMeta } from "@/lib/share";
import { ListsClient } from "./ListsClient";
import { catalogProps } from "../books/catalog";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = shareMeta({
  path: "/lists",
  title: "Book lists",
  description: "Turn trusted best-book lists on and off. Books rank by how many of your chosen lists include them.",
});

/** Served from cache, refreshed at most once a minute; the catalog only grows when clubs add books. */
export const revalidate = 60;

export default async function ListsPage() {
  const catalog = await catalogProps();
  return (
    <>
      <div className="page py-10">
        <PageTitle title="Book lists" />
        <ListsClient {...catalog} />
      </div>
    </>
  );
}
