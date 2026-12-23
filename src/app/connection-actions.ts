"use server";

import { currentPerson } from "@/lib/members";
import {
  appConfig,
  backfill,
  deleteConnection,
  getConnection,
  notifyRevoke,
  syncMarathons,
  syncUpcoming,
  topicsFrom,
  updateConnection,
  type Topic,
} from "@/lib/connections";

type Result = { ok: true } | { ok: false; error: string };

async function mine() {
  const me = await currentPerson();
  const app = appConfig();
  if (!me || !app) return null;
  const conn = await getConnection(me.id, app.id);
  return conn ? { me, app, conn } : null;
}

export async function setConnectionTopic(topic: Topic, on: boolean): Promise<Result> {
  const x = await mine();
  if (!x) return { ok: false, error: "Not connected." };
  const set = new Set(x.conn.topics);
  if (on) set.add(topic);
  else set.delete(topic);
  await updateConnection(x.me.id, x.app.id, { topics: topicsFrom(Array.from(set)) });
  if (on && topic === "clubs") await syncUpcoming(x.me.id);
  if (on && topic === "marathons") await syncMarathons(x.me.id);
  return { ok: true };
}

export async function setConnectionClub(chapterId: string, on: boolean): Promise<Result> {
  const x = await mine();
  if (!x) return { ok: false, error: "Not connected." };
  const off = new Set(x.conn.clubs_off);
  if (on) off.delete(chapterId);
  else off.add(chapterId);
  await updateConnection(x.me.id, x.app.id, { clubs_off: Array.from(off) });
  if (on) await syncUpcoming(x.me.id);
  return { ok: true };
}

export async function sendHistory(): Promise<{ ok: true; count: number } | { ok: false; error: string }> {
  const x = await mine();
  if (!x) return { ok: false, error: "Not connected." };
  if (x.conn.backfilled_at) return { ok: true, count: 0 };
  return { ok: true, count: await backfill(x.me.id) };
}

export async function skipHistory(): Promise<Result> {
  const x = await mine();
  if (!x) return { ok: false, error: "Not connected." };
  await updateConnection(x.me.id, x.app.id, { backfilled_at: new Date().toISOString() });
  return { ok: true };
}

export async function disconnect(): Promise<Result> {
  const x = await mine();
  if (!x) return { ok: true };
  await notifyRevoke(x.app, x.conn);
  await deleteConnection(x.me.id, x.app.id);
  return { ok: true };
}
