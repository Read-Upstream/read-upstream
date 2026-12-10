import { sendDueReminders } from "@/lib/reminders";
import { sendDueAutoEmails } from "@/lib/club-email";
import { refreshClubBookLookups } from "@/lib/club-books";
import { dailyConnections } from "@/lib/connections";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Daily at 8 AM Mountain (vercel.json). If CRON_SECRET is set in Vercel, only the
 * scheduler can call this. Without it, a stray call is harmless: each reminder goes
 * out once, and only two days before its meeting.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return new Response("Unauthorized", { status: 401 });
  try {
    const reminders = await sendDueReminders();
    const auto = await sendDueAutoEmails();
    // Open Library facts for books clubs added that the catalog hasn't looked up yet.
    const books = await refreshClubBookLookups(30).catch((e) => {
      console.error("book lookups", e);
      return { looked: 0 };
    });
    // Connected apps: upcoming meetings, then retries of anything that didn't go through.
    const connections = await dailyConnections().catch((e) => {
      console.error("connections", e);
      return { status: "error" };
    });
    return Response.json({ ...reminders, auto, books, connections });
  } catch (e) {
    console.error("reminders", e);
    return Response.json({ status: "error" }, { status: 500 });
  }
}
