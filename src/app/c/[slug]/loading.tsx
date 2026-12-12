import { PageLoading } from "@/components/PageLoading";

/**
 * Between a club's pages (the club, a meeting, Organize, Email): the sub-menu stays and the page under it shows the
 * outline at once. These pages are built per visit, so without this a click from a club to a meeting showed nothing for
 * a second (Jordan, 12 Dec).
 */
export default PageLoading;
