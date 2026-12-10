import "server-only";
import { randomUUID } from "crypto";
import { loadLocal, mutate, serviceClient, type SuggestionRow } from "./db";
import { SITE } from "./site";

/** Reader suggestions for book pages: stored, then emailed to the editors (the organizers of SITE.editorsClub). */

export type NewSuggestion = Omit<SuggestionRow, "id" | "status" | "created_at">;

const PER_HOUR = 5;

export async function addSuggestion(s: NewSuggestion): Promise<"ok" | "rate_limited"> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const db = serviceClient();
  if (db) {
    const { count } = await db.from("book_suggestions").select("id", { count: "exact", head: true }).eq("ip_hash", s.ip_hash).gte("created_at", since);
    if ((count ?? 0) >= PER_HOUR) return "rate_limited";
    const { error } = await db.from("book_suggestions").insert(s);
    if (error) throw new Error(error.message);
    return "ok";
  }
  const r = await mutate((l) => {
    const list = (l.book_suggestions ??= []);
    if (list.filter((x) => x.ip_hash === s.ip_hash && x.created_at > since).length >= PER_HOUR) return "rate_limited";
    list.push({ ...s, id: randomUUID(), status: "open", created_at: new Date().toISOString() });
  });
  return r === "rate_limited" ? "rate_limited" : "ok";
}

/** Email addresses of the editors. */
export async function editorEmails(): Promise<string[]> {
  const db = serviceClient();
  if (db) {
    const { data: club } = await db.from("chapters").select("id").eq("slug", SITE.editorsClub).maybeSingle();
    if (!club) return [];
    const { data } = await db.from("memberships").select("people(email)").eq("chapter_id", (club as { id: string }).id).eq("role", "organizer");
    return ((data ?? []) as unknown as { people: { email: string } | null }[]).map((r) => r.people?.email).filter((e): e is string => !!e);
  }
  const l = await loadLocal();
  const club = l.chapters.find((c) => c.slug === SITE.editorsClub);
  if (!club) return [];
  const ids = (l.memberships ?? []).filter((m) => m.chapter_id === club.id && m.role === "organizer").map((m) => m.person_id);
  return (l.people ?? []).filter((p) => ids.includes(p.id)).map((p) => p.email);
}
