import "server-only";
import { randomUUID } from "crypto";
import { BOOKS } from "./books";
import { sameBookKey } from "./book-search";
import { loadLocal, mutate, serviceClient } from "./db";
import type { ReadAloudInput } from "./read-aloud-rules";

/**
 * A member's own read-aloud log (0055): what they read aloud, typed at My Account › Read-alouds or added by an app they
 * approved for readalouds:write. Only the member sees it. It never changes the "times read" count on covers.
 */
export type ReadAloudRow = {
  id: string;
  person_id: string;
  date: string;
  minutes: number | null;
  title: string;
  author: string | null;
  slug: string | null;
  app_id: string | null;
  app_key: string | null;
  created_at: string;
  updated_at: string;
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

const BY_KEY = new Map<string, string>();
for (const b of BOOKS) {
  const k = sameBookKey(b.t, b.a);
  if (b.a && !BY_KEY.has(k)) BY_KEY.set(k, b.slug);
}

const fields = (e: ReadAloudInput) => ({
  ...e,
  slug: e.author ? (BY_KEY.get(sameBookKey(e.title, e.author)) ?? null) : null,
  updated_at: new Date().toISOString(),
});

/** One key per book, for counting different ones. */
export const bookKeyOf = (r: Pick<ReadAloudRow, "slug" | "title" | "author">) => r.slug ?? sameBookKey(r.title, r.author);

const newestFirst = (a: ReadAloudRow, b: ReadAloudRow) => b.date.localeCompare(a.date) || b.created_at.localeCompare(a.created_at) || a.id.localeCompare(b.id);

/** Entries, newest first: all of a member's, or only the ones one app sent. */
export async function readAloudsOf(personId: string, only: { appId?: string; from?: string; to?: string } = {}): Promise<ReadAloudRow[]> {
  const db = serviceClient();
  if (!db)
    return ((await loadLocal()).read_alouds ?? [])
      .filter((r) => r.person_id === personId && (!only.appId || r.app_id === only.appId) && (!only.from || r.date >= only.from) && (!only.to || r.date <= only.to))
      .sort(newestFirst);
  // The database hands back at most 1,000 rows at a time.
  const PAGE = 1000;
  const out: ReadAloudRow[] = [];
  for (;;) {
    let q = db.from("read_alouds").select("*").eq("person_id", personId);
    if (only.appId) q = q.eq("app_id", only.appId);
    if (only.from) q = q.gte("date", only.from);
    if (only.to) q = q.lte("date", only.to);
    const rows = must(
      await q.order("date", { ascending: false }).order("created_at", { ascending: false }).order("id").range(out.length, out.length + PAGE - 1),
    ) as ReadAloudRow[];
    out.push(...rows);
    if (rows.length < PAGE) return out;
  }
}

/** The names of the apps that added entries. */
export async function appNames(rows: ReadAloudRow[]): Promise<Map<string, string>> {
  const ids = [...new Set(rows.flatMap((r) => (r.app_id ? [r.app_id] : [])))];
  if (!ids.length) return new Map();
  const db = serviceClient();
  const apps: { id: string; name: string }[] = db
    ? must(await db.from("api_apps").select("id, name").in("id", ids))
    : ((await loadLocal()).api_apps ?? []).filter((a) => ids.includes(a.id));
  return new Map(apps.map((a) => [a.id, a.name]));
}

/** Which app added an entry, or null when the member typed it. An app that is gone from Read Upstream has no name left. */
export const addedBy = (r: ReadAloudRow, names: Map<string, string>) => (r.app_key === null ? null : ((r.app_id && names.get(r.app_id)) || "an app"));

/** An app adds an entry, or updates the one it sent before with the same key. */
export async function putFromApp(personId: string, appId: string, key: string, entry: ReadAloudInput): Promise<ReadAloudRow> {
  const row = { person_id: personId, app_id: appId, app_key: key, ...fields(entry) };
  const db = serviceClient();
  if (db) return must(await db.from("read_alouds").upsert(row, { onConflict: "person_id,app_id,app_key" }).select("*").single());
  const id = await mutate((l) => {
    const all = (l.read_alouds ??= []);
    const was = all.find((r) => r.person_id === personId && r.app_id === appId && r.app_key === key);
    if (was) {
      Object.assign(was, row);
      return was.id;
    }
    const made = { id: randomUUID(), created_at: row.updated_at, ...row };
    all.push(made);
    return made.id;
  });
  return (await loadLocal()).read_alouds!.find((r) => r.id === id)!;
}

/** An app removes an entry it sent. Whether there was one. */
export async function removeFromApp(personId: string, appId: string, key: string): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const gone = must(await db.from("read_alouds").delete().eq("person_id", personId).eq("app_id", appId).eq("app_key", key).select("id")) as unknown[];
    return gone.length > 0;
  }
  return removeLocal((r) => r.person_id === personId && r.app_id === appId && r.app_key === key);
}

/** The member adds an entry by hand. */
export async function addByHand(personId: string, entry: ReadAloudInput) {
  const row = { person_id: personId, app_id: null, app_key: null, ...fields(entry) };
  const db = serviceClient();
  if (db) {
    must(await db.from("read_alouds").insert(row));
    return;
  }
  await mutate((l) => {
    (l.read_alouds ??= []).push({ id: randomUUID(), created_at: row.updated_at, ...row });
  });
}

/** The member changes any entry of their own, whoever added it. False when it isn't theirs or is gone. */
export async function editByHand(personId: string, id: string, entry: ReadAloudInput): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const rows = must(await db.from("read_alouds").update(fields(entry)).eq("person_id", personId).eq("id", id).select("id")) as unknown[];
    return rows.length > 0;
  }
  const r = await mutate((l) => {
    const was = l.read_alouds?.find((x) => x.person_id === personId && x.id === id);
    if (!was) return "none";
    Object.assign(was, fields(entry));
  });
  return r !== "none";
}

/** The member deletes any entry of their own. */
export async function deleteByHand(personId: string, id: string): Promise<void> {
  const db = serviceClient();
  if (db) {
    must(await db.from("read_alouds").delete().eq("person_id", personId).eq("id", id));
    return;
  }
  await removeLocal((r) => r.person_id === personId && r.id === id);
}

async function removeLocal(match: (r: ReadAloudRow) => boolean): Promise<boolean> {
  const r = await mutate((l) => {
    const kept = (l.read_alouds ?? []).filter((x) => !match(x));
    const n = (l.read_alouds ?? []).length - kept.length;
    l.read_alouds = kept;
    return n ? "gone" : "none";
  });
  return r === "gone";
}
