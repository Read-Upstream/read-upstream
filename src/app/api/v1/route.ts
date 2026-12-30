import { apiBase, guard, json, preflight } from "@/lib/api";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

/** What the API offers. Docs: /developers. */
export async function GET(req: Request) {
  const g = await guard(req);
  if ("response" in g) return g.response;
  const base = apiBase();
  return json(
    {
      name: "Read Upstream API",
      version: 1,
      docs: `${SITE.url}/developers`,
      license: "Data under CC BY 4.0. Credit Read Upstream with a link.",
      public: [`${base}/clubs`, `${base}/clubs/{slug}`, `${base}/books?q=&list=`, `${base}/books/{slug}`, `${base}/lists`, `${base}/marathons`],
      member: [
        `${base}/me`,
        `${base}/me/clubs`,
        `${base}/me/meetings?when=upcoming|past|all`,
        `${base}/me/reading`,
        `POST ${base}/me/meetings/{id}/rsvp`,
        `POST ${base}/me/meetings/{id}/review`,
        `${base}/me/read-alouds?from=&to=`,
        `PUT ${base}/me/read-alouds/{key}`,
        `DELETE ${base}/me/read-alouds/{key}`,
      ],
      oauth: { authorize: `${SITE.url}/oauth/authorize`, token: `${base}/oauth/token`, revoke: `${base}/oauth/revoke` },
    },
    200,
    g.headers,
  );
}
