import { PageLoading } from "@/components/PageLoading";

/**
 * Between Books pages (a book, its reviews, Themes, the map): the Books sub-menu stays and the page under it shows the
 * outline at once. The root loading state sits above this section's layout, so without this a click here showed nothing.
 */
export default PageLoading;
