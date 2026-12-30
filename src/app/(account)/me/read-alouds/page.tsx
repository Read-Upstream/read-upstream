import type { Metadata } from "next";
import { bookBySlug, coverFor } from "@/lib/books";
import { todayISO } from "@/lib/dates";
import { dayAfter, yearTotals } from "@/lib/read-aloud-rules";
import { addedBy, appNames, bookKeyOf, readAloudsOf } from "@/lib/read-alouds";
import { requireAccount } from "../account";
import { ReadAloudLog } from "./ReadAloudLog";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Read-alouds · My Account", robots: { index: false } };

/**
 * My Account › Read-alouds (Jordan, 29 Dec): the member's own log. This year's days, hours and books, then every entry,
 * newest first. Only the member sees it, and it says nothing about who listened.
 */
export default async function ReadAloudsTab() {
  const { me } = await requireAccount("/me/read-alouds");
  const rows = await readAloudsOf(me.id);
  const names = await appNames(rows);
  const today = todayISO();
  const year = today.slice(0, 4);
  return (
    <ReadAloudLog
      today={today}
      latest={dayAfter(today)}
      year={year}
      totals={yearTotals(rows.map((r) => ({ date: r.date, minutes: r.minutes, bookKey: bookKeyOf(r) })), year)}
      entries={rows.map((r) => {
        const book = r.slug ? bookBySlug(r.slug) : null;
        return {
          id: r.id,
          date: r.date,
          minutes: r.minutes,
          title: r.title,
          author: r.author,
          href: book ? `/books/${book.slug}` : null,
          cover: book ? coverFor(book) : null,
          app: addedBy(r, names),
        };
      })}
    />
  );
}
