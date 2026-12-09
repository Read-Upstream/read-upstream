import { checkUnsubscribe, setClubEmailsOn } from "@/lib/club-email";

// One-click unsubscribe (RFC 8058): mail apps POST here from the List-Unsubscribe header.
export async function POST(req: Request) {
  const u = new URL(req.url);
  const p = u.searchParams.get("p") ?? "";
  const t = u.searchParams.get("t") ?? "";
  if (!checkUnsubscribe(p, t)) return new Response("Bad link", { status: 400 });
  await setClubEmailsOn(p, false);
  return new Response("Unsubscribed", { status: 200 });
}
