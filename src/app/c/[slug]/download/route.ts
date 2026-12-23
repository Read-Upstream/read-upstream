import { getChapter } from "@/lib/db";
import { todayISO } from "@/lib/dates";
import { publicClub, slugify } from "@/lib/clubs";
import { currentPerson, roleIn } from "@/lib/members";
import type { Meeting } from "@/lib/types";

export const dynamic = "force-dynamic";

const cell = (v: string | number | null | undefined) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function dateCell(m: Meeting) {
  switch (m.date_precision) {
    case "none":
      return "";
    case "year":
      return m.date.slice(0, 4);
    case "month":
      return m.date.slice(0, 7);
    default:
      return m.date;
  }
}

/**
 * A club's whole record as a CSV file that opens in any spreadsheet. Members get each
 * meeting's exact date; visitors get the month, as on the club page (Jordan, 10 Dec).
 * The columns match what "Paste in past books" reads, so a club can always take its
 * history with it.
 */
export async function GET(_req: Request, ctx: RouteContext<"/c/[slug]/download">) {
  const { slug } = await ctx.params;
  const club = await getChapter(slug);
  if (!club) return new Response("Not found", { status: 404 });
  const me = await currentPerson();
  const c = me && (await roleIn(club.id, me.id)) ? club : publicClub(club);
  const today = todayISO();
  const head = ["No.", "Date", "Title", "Author", "Club rating", "Members rated", "Finished", "Average rating", "Questions it raised", "Who should read it", "Books mentioned"];
  const rows = c.meetings
    .filter((m) => m.date < today && m.book_title)
    .map((m) => [
      m.number,
      dateCell(m),
      m.book_title,
      m.book_author,
      m.club_rating,
      m.results.members_rated || "",
      m.results.members_rated ? m.results.finished_count : "",
      m.results.avg_stars,
      m.notes?.questions.join(" | "),
      m.notes?.who_should_read,
      m.notes?.books_mentioned.join(" | "),
    ]);
  const csv = [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${slugify(c.name) || "book-club"}-record.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
