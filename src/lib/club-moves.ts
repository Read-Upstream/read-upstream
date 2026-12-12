// Old club addresses and where each club lives now, for src/proxy.ts. Loaded whole (it is a short list) and kept for a
// minute, so a club page costs no extra database round; a rename on this server clears it at once. A rename on
// another server shows within the minute, and until then the old address still opens the club (chapterBySlug in
// src/lib/db.ts looks in the history too), just without the redirect.
import { createClient } from "@supabase/supabase-js";
import { promises as fs } from "fs";
import path from "path";

const TTL_MS = 60_000;
// On globalThis, not in module variables: the proxy and the server actions are bundled separately, so each would get
// its own copy, and a rename (a server action) couldn't clear the proxy's.
type Moves = { cache: { at: number; map: Map<string, string> } | null; loading: Promise<Map<string, string>> | null };
const KEY = Symbol.for("readupstream.clubMoves");
const g = globalThis as unknown as Record<symbol, Moves | undefined>;
const state: Moves = (g[KEY] ??= { cache: null, loading: null });

async function load(): Promise<Map<string, string>> {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
  const map = new Map<string, string>();
  if (url && key) {
    const db = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await db.from("club_address_history").select("old_slug, chapters(slug)");
    if (error) throw new Error(error.message);
    for (const r of (data ?? []) as unknown as { old_slug: string; chapters: { slug: string } | null }[])
      if (r.chapters?.slug) map.set(r.old_slug, r.chapters.slug);
    return map;
  }
  if (process.env.VERCEL) return map;
  // Local development: the JSON store (src/lib/db.ts).
  try {
    const local = JSON.parse(await fs.readFile(path.join(process.cwd(), ".data", "local-db.json"), "utf8"));
    const slugOf = new Map<string, string>((local.chapters ?? []).map((c: { id: string; slug: string }) => [c.id, c.slug]));
    for (const h of local.address_history ?? []) {
      const to = slugOf.get(h.chapter_id);
      if (to) map.set(h.old_slug, to);
    }
  } catch {
    // No local file yet: nothing has moved.
  }
  return map;
}

/** Old address -> the club's address now. Never throws: on a database error nothing redirects this minute. */
export async function movedClubs(): Promise<Map<string, string>> {
  const c = state.cache;
  if (c && Date.now() - c.at < TTL_MS) return c.map;
  state.loading ??= load()
    .then((map) => {
      state.cache = { at: Date.now(), map };
      return map;
    })
    .catch((e) => {
      console.error("movedClubs", e);
      return state.cache?.map ?? new Map<string, string>();
    })
    .finally(() => {
      state.loading = null;
    });
  return state.loading;
}

/** Called after a rename so this server redirects the old address straight away. */
export function forgetMovedClubs() {
  state.cache = null;
}
