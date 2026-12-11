/**
 * Between My Account tabs: the sub-menu stays and only the page under it shows this, the moment a tab is clicked.
 * Tabs are prefetched (SubNav), so most clicks never see it.
 */
export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="page py-8">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="animate-pulse">
        <div className="flex items-start justify-between gap-4">
          <div className="h-10 w-56 rounded-sm bg-line" />
          <div className="h-10 w-40 rounded-md bg-line" />
        </div>
        <div className="mt-8 h-28 w-full rounded-md bg-line" />
        <div className="mt-6 h-28 w-full rounded-md bg-line" />
      </div>
    </div>
  );
}
