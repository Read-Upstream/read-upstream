import { currentPerson } from "@/lib/members";
import { placeDetails, suggestAddresses } from "@/lib/address";
import { authorizeOrganizer } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Address type-ahead for organizers and hosts. Signed-in people only, so it can't be used as a free geocoder. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const key = u.searchParams.get("k") ?? "";
  const slug = u.searchParams.get("c") ?? "";
  const allowed = (await currentPerson()) || (key && slug && (await authorizeOrganizer(slug, key)));
  if (!allowed) return Response.json({ suggestions: [] }, { status: 401 });
  const session = (u.searchParams.get("s") ?? "").slice(0, 64);
  const place = u.searchParams.get("place");
  if (place) return Response.json({ place: await placeDetails(place.replace(/^g:/, ""), session) });
  return Response.json({ suggestions: await suggestAddresses(u.searchParams.get("q") ?? "", session) });
}
