import "server-only";
/**
 * How many times each book has been read on Read Upstream: once for every club meeting about it that has
 * happened (private clubs and unlisted ones too) and once for every read-a-thon of it that has happened.
 * Shown as a number badge on the top right of every cover on the site (Jordan, 11 Dec).
 *
 * Clubs count only once they are trusted on the shared pages (see "Shared pages" in db.ts), so a made-up club
 * can't paste in a reading history and put numbers on covers. Only counts leave here: never a club or a group.
 */
import { CLUB_READS } from "@/data/club-reads";
import { todayISO } from "@/lib/dates";
import { trustedChapters } from "@/lib/db";
import { heldReadathonBooks } from "@/lib/marathon-events";
import { titleKey } from "@/lib/title-key";

/** titleKey → times read. Books never read are left out. */
export type ReadCounts = Record<string, number>;

export async function readCounts(): Promise<ReadCounts> {
  const today = todayISO();
  const out: ReadCounts = {};
  const add = (t: string) => {
    const k = titleKey(t);
    if (k) out[k] = (out[k] ?? 0) + 1;
  };
  // Club name + year + book, so an imported history that is also in CLUB_READS counts once (as on book pages).
  const seen = new Set<string>();
  const chapters = await trustedChapters().catch((e) => {
    console.error("read-counts clubs", (e as Error).message);
    return [];
  });
  for (const { chapter: c } of chapters)
    for (const m of c.meetings) {
      if (!m.book_title || m.date >= today) continue;
      seen.add(`${c.name}|${m.date.slice(0, 4)}|${titleKey(m.book_title)}`);
      add(m.book_title);
    }
  for (const r of CLUB_READS) if (!seen.has(`${r.club}|${r.year}|${titleKey(r.t)}`)) add(r.t);
  const readathons = await heldReadathonBooks().catch((e) => {
    console.error("read-counts read-a-thons", (e as Error).message);
    return [];
  });
  for (const r of readathons) add(r.title);
  return out;
}
