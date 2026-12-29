import { currentPerson } from "@/lib/members";
import { readAloudCsv } from "@/lib/read-aloud-rules";
import { addedBy, appNames, readAloudsOf } from "@/lib/read-alouds";

export const dynamic = "force-dynamic";

/** The member's whole read-aloud log as a CSV file. */
export async function GET() {
  const me = await currentPerson();
  if (!me) return new Response("Sign in to download your read-alouds.", { status: 401 });
  const rows = await readAloudsOf(me.id);
  const names = await appNames(rows);
  return new Response(readAloudCsv(rows.map((r) => ({ ...r, app: addedBy(r, names) }))), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="read-alouds.csv"',
      "Cache-Control": "no-store",
    },
  });
}
