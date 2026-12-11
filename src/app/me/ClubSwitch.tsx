import Link from "next/link";

/**
 * A left-aligned toggle between the person's clubs, for the Dashboard and My Book Clubs tabs (Jordan, 11 Dec).
 * Each club is a link to `?club=<slug>`, so the choice survives a reload and can be linked to.
 */
export function ClubSwitch({ clubs, current, path }: { clubs: { slug: string; name: string }[]; current: string; path: string }) {
  return (
    <nav aria-label="Your clubs" className="segmented max-w-full flex-wrap">
      {clubs.map((c) => (
        <Link
          key={c.slug}
          href={`${path}?club=${encodeURIComponent(c.slug)}`}
          aria-current={c.slug === current ? "page" : undefined}
          className="segment inline-flex items-center no-underline aria-[current=page]:bg-fg aria-[current=page]:text-page"
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}
