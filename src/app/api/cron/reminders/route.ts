import { sendDueReminders } from "@/lib/reminders";
import { sendDueAutoEmails } from "@/lib/club-email";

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
    return Response.json({ ...reminders, auto });
  } catch (e) {
    console.error("reminders", e);
    return Response.json({ status: "error" }, { status: 500 });
  }
}
