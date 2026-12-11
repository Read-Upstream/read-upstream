import Link from "next/link";

/**
 * Organizer / Member at the top right of My Book Clubs, only for people who organize a club (Jordan, 11 Dec).
 * Links to ?view=, so the choice survives a reload. Drawn like the club toggle it replaced.
 */
export function RoleSwitch({ current }: { current: "organizer" | "member" }) {
  return (
    <nav aria-label="Show clubs where you are" className="segmented max-w-full">
      {(["organizer", "member"] as const).map((v) => (
        <Link
          key={v}
          href={v === "organizer" ? "/me/clubs" : "/me/clubs?view=member"}
          aria-current={v === current ? "page" : undefined}
          className="segment inline-flex items-center no-underline aria-[current=page]:bg-fg aria-[current=page]:text-page"
        >
          {v === "organizer" ? "Organizer" : "Member"}
        </Link>
      ))}
    </nav>
  );
}
