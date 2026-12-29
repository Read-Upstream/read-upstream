import { apiError, guard, json, preflight } from "@/lib/api";
import { readAloudShape } from "@/lib/api-data";
import { todayISO } from "@/lib/dates";
import { checkEntry, isAppKey } from "@/lib/read-aloud-rules";
import { putFromApp, removeFromApp } from "@/lib/read-alouds";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

type Ctx = RouteContext<"/api/v1/me/read-alouds/[key]">;

/** The key and nothing else: no query either, so nothing unlisted can ride along. */
async function keyOf(req: Request, ctx: Ctx): Promise<string | null> {
  if (new URL(req.url).search) return null;
  let key = (await ctx.params).key;
  try {
    key = decodeURIComponent(key);
  } catch {}
  return isAppKey(key) ? key : null;
}
const BAD_KEY = "The key can be up to 100 letters, digits, dots, dashes, underscores and colons, starting with a letter or digit, with nothing after it in the address.";

/** Adds an entry to the member's log, or updates the one this app sent with the same key. */
export async function PUT(req: Request, ctx: Ctx) {
  const g = await guard(req, "readalouds:write");
  if ("response" in g) return g.response;
  const key = await keyOf(req, ctx);
  if (!key) return apiError(400, "invalid_request", BAD_KEY, g.headers);
  const checked = checkEntry(await req.json().catch(() => null), todayISO(), "app");
  if (!checked.ok) return apiError(400, "invalid_request", checked.message, g.headers);
  const row = await putFromApp(g.grant!.person_id, g.grant!.app_id, key, checked.entry);
  return json({ read_aloud: readAloudShape(row) }, 200, g.headers);
}

/** Removes an entry this app sent. Asking twice is fine. */
export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(req, "readalouds:write");
  if ("response" in g) return g.response;
  const key = await keyOf(req, ctx);
  if (!key) return apiError(400, "invalid_request", BAD_KEY, g.headers);
  return json({ deleted: await removeFromApp(g.grant!.person_id, g.grant!.app_id, key) }, 200, g.headers);
}
