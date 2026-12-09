import "server-only";
import { promises as fs } from "fs";
import path from "path";
import { randomBytes } from "crypto";
import { serviceClient } from "./db";

/**
 * "Help us choose" polls (P14). Supabase on Vercel (migration 0012); locally a JSON file in .data/.
 */

export type Poll = { id: string; title: string | null; slugs: string[]; created_at: string };
type Vote = { poll_id: string; voter: string; slug: string; created_at: string };
type Local = { polls: (Poll & { creator_ip_hash: string | null })[]; votes: Vote[] };

const LOCAL_PATH = path.join(process.cwd(), ".data", "book-polls.json");
async function loadLocal(): Promise<Local> {
  try {
    return JSON.parse(await fs.readFile(LOCAL_PATH, "utf8"));
  } catch {
    return { polls: [], votes: [] };
  }
}
let chain: Promise<unknown> = Promise.resolve();
function mutateLocal<T>(fn: (l: Local) => T): Promise<T> {
  const next = chain.then(async () => {
    const l = await loadLocal();
    const r = fn(l);
    await fs.mkdir(path.dirname(LOCAL_PATH), { recursive: true });
    await fs.writeFile(LOCAL_PATH, JSON.stringify(l, null, 2));
    return r;
  });
  chain = next.catch(() => {});
  return next;
}
function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export const MAX_POLLS_PER_DAY = 20;

export async function createPoll(slugs: string[], title: string | null, ipHash: string): Promise<string | "rate_limited"> {
  const id = randomBytes(6).toString("base64url");
  const since = new Date(Date.now() - 86400_000).toISOString();
  const db = serviceClient();
  if (db) {
    const { count } = await db.from("book_polls").select("id", { count: "exact", head: true }).eq("creator_ip_hash", ipHash).gte("created_at", since);
    if ((count ?? 0) >= MAX_POLLS_PER_DAY) return "rate_limited";
    must(await db.from("book_polls").insert({ id, title, slugs, creator_ip_hash: ipHash }));
    return id;
  }
  return mutateLocal((l) => {
    if (l.polls.filter((p) => p.creator_ip_hash === ipHash && p.created_at >= since).length >= MAX_POLLS_PER_DAY) return "rate_limited" as const;
    l.polls.push({ id, title, slugs, creator_ip_hash: ipHash, created_at: new Date().toISOString() });
    return id;
  });
}

export async function getPoll(id: string): Promise<{ poll: Poll; counts: Record<string, number>; total: number } | null> {
  const db = serviceClient();
  let poll: Poll | null;
  let votes: { slug: string }[];
  if (db) {
    poll = must(await db.from("book_polls").select("id, title, slugs, created_at").eq("id", id).maybeSingle());
    votes = poll ? must(await db.from("book_poll_votes").select("slug").eq("poll_id", id)) : [];
  } else {
    const l = await loadLocal();
    poll = l.polls.find((p) => p.id === id) ?? null;
    votes = l.votes.filter((v) => v.poll_id === id);
  }
  if (!poll) return null;
  const counts: Record<string, number> = Object.fromEntries(poll.slugs.map((s) => [s, 0]));
  for (const v of votes) if (v.slug in counts) counts[v.slug]++;
  return { poll, counts, total: votes.length };
}

export async function myVote(id: string, voter: string): Promise<string | null> {
  const db = serviceClient();
  if (db) {
    const r = must(await db.from("book_poll_votes").select("slug").eq("poll_id", id).eq("voter", voter).maybeSingle()) as { slug: string } | null;
    return r?.slug ?? null;
  }
  return (await loadLocal()).votes.find((v) => v.poll_id === id && v.voter === voter)?.slug ?? null;
}

/** One vote per browser; voting again changes it. */
export async function castVote(id: string, voter: string, slug: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("book_poll_votes").upsert({ poll_id: id, voter, slug, created_at: new Date().toISOString() }, { onConflict: "poll_id,voter" }));
    return;
  }
  await mutateLocal((l) => {
    l.votes = l.votes.filter((v) => !(v.poll_id === id && v.voter === voter));
    l.votes.push({ poll_id: id, voter, slug, created_at: new Date().toISOString() });
  });
}
