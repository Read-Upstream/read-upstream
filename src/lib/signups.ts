import "server-only";
import { loadLocal, mutate, serviceClient } from "./db";

/**
 * Open sign-up: people leave their email on a club's page (to hear when it
 * starts, or to be invited). Only the club's organizers see the list.
 */

export type Signup = { email: string; name: string | null; created_at: string };

export async function addSignup(chapterId: string, s: { email: string; name: string | null; ip_hash: string }): Promise<"ok" | "duplicate" | "rate_limited"> {
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const db = serviceClient();
  if (db) {
    const { count } = await db
      .from("club_signups")
      .select("email", { count: "exact", head: true })
      .eq("ip_hash", s.ip_hash)
      .gte("created_at", hourAgo);
    if ((count ?? 0) >= 5) return "rate_limited";
    const { error } = await db.from("club_signups").insert({ chapter_id: chapterId, ...s });
    if (error?.code === "23505") return "duplicate";
    if (error) throw new Error(error.message);
    return "ok";
  }
  const r = await mutate((l) => {
    l.club_signups ??= [];
    if (l.club_signups.filter((x) => x.ip_hash === s.ip_hash && x.created_at > hourAgo).length >= 5) return "rate_limited";
    if (l.club_signups.some((x) => x.chapter_id === chapterId && x.email === s.email)) return "duplicate";
    l.club_signups.push({ chapter_id: chapterId, ...s, created_at: new Date().toISOString() });
    return "ok";
  });
  return r as "ok" | "duplicate" | "rate_limited";
}

export async function signupsFor(chapterId: string): Promise<Signup[]> {
  const db = serviceClient();
  if (db) {
    const { data, error } = await db
      .from("club_signups")
      .select("email, name, created_at")
      .eq("chapter_id", chapterId)
      .order("created_at");
    if (error) {
      // Before migration 0020 has run, the table doesn't exist yet.
      console.error("club_signups", error.message);
      return [];
    }
    return data ?? [];
  }
  return ((await loadLocal()).club_signups ?? [])
    .filter((x) => x.chapter_id === chapterId)
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map(({ email, name, created_at }) => ({ email, name, created_at }));
}
