import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from "crypto";
import { after } from "next/server";
import { chaptersFor, getChapter, loadLocal, mutate, serviceClient } from "./db";
import { SITE } from "./site";
import { todayISO } from "./dates";
import type { Chapter, Meeting } from "./types";

/**
 * Connected apps (docs/connected-apps.md). A member links another app they use and
 * their own activity is sent to it as signed JSON events. One app is configured by
 * environment variables, so nothing here names a partner. Every send goes through an
 * outbox (connection_events) so a slow or broken app never breaks the site: events
 * are tried right after the action, and again by the daily cron.
 */

// ---------- Configuration ----------

export type AppConfig = {
  id: string;
  name: string;
  authorizeUrl: string;
  tokenUrl: string;
  eventsUrl: string;
  revokeUrl: string | null;
  clientId: string;
  clientSecret: string;
};

export function appConfig(): AppConfig | null {
  const e = process.env;
  const id = e.CONNECTED_APP_ID?.trim();
  const c = {
    name: e.CONNECTED_APP_NAME?.trim(),
    authorizeUrl: e.CONNECTED_APP_AUTHORIZE_URL?.trim(),
    tokenUrl: e.CONNECTED_APP_TOKEN_URL?.trim(),
    eventsUrl: e.CONNECTED_APP_EVENTS_URL?.trim(),
    clientId: e.CONNECTED_APP_CLIENT_ID?.trim(),
    clientSecret: e.CONNECTED_APP_CLIENT_SECRET?.trim(),
  };
  if (!id || !/^[a-z0-9-]{1,40}$/.test(id) || Object.values(c).some((v) => !v)) return null;
  return { id, ...(c as Omit<AppConfig, "id" | "revokeUrl">), revokeUrl: e.CONNECTED_APP_REVOKE_URL?.trim() || null };
}

export function siteUrl() {
  return (process.env.SITE_URL || SITE.url).replace(/\/$/, "");
}

export function redirectUri(app: AppConfig) {
  return `${siteUrl()}/connect/${app.id}/callback`;
}

// ---------- Topics ----------

export const TOPICS = [
  { id: "clubs", label: "Clubs I join or run, and upcoming meetings", on: true },
  { id: "books", label: "Books I finish", on: true },
  { id: "meetings", label: "My RSVPs and the meetings I went to", on: true },
  { id: "hosting", label: "Meetings I host", on: true },
  { id: "marathons", label: "Read-a-thons I reply to", on: true },
  { id: "reviews", label: "My ratings and reviews", on: false },
  { id: "questions", label: "Discussion questions I write", on: false },
] as const;
export type Topic = (typeof TOPICS)[number]["id"];
export const DEFAULT_TOPICS: Topic[] = TOPICS.filter((t) => t.on).map((t) => t.id);
const isTopic = (t: string): t is Topic => TOPICS.some((x) => x.id === t);

export type EventType =
  | "club.joined"
  | "club.left"
  | "meeting.scheduled"
  | "meeting.cancelled"
  | "rsvp.set"
  | "meeting.attended"
  | "book.finished"
  | "meeting.hosted"
  | "question.added"
  | "marathon.joined"
  | "connection.test";

const TOPIC_OF: Record<EventType, Topic | null> = {
  "club.joined": "clubs",
  "club.left": "clubs",
  "meeting.scheduled": "clubs",
  "meeting.cancelled": "clubs",
  "rsvp.set": "meetings",
  "meeting.attended": "meetings",
  "book.finished": "books",
  "meeting.hosted": "hosting",
  "question.added": "questions",
  "marathon.joined": "marathons",
  "connection.test": null,
};

// ---------- Token encryption ----------

function key(app: AppConfig) {
  return createHash("sha256").update(`read-upstream connections:${app.clientSecret}`).digest();
}
export function sealToken(app: AppConfig, token: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(app), iv);
  const enc = Buffer.concat([c.update(token, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
function openToken(app: AppConfig, sealed: string): string | null {
  try {
    const [iv, tag, enc] = sealed.split(".").map((s) => Buffer.from(s, "base64url"));
    const d = createDecipheriv("aes-256-gcm", key(app), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch {
    return null; // client secret changed: the member reconnects
  }
}

export function sign(app: AppConfig, body: string, ts = Math.floor(Date.now() / 1000)) {
  return signWith(app.clientSecret, body, ts);
}
export function signWith(secret: string, body: string, ts = Math.floor(Date.now() / 1000)) {
  return { ts, sig: `sha256=${createHmac("sha256", secret).update(`${ts}.${body}`).digest("hex")}` };
}

/** Seals secrets that only the server reads back (developer app secrets). */
function serverKey() {
  const base = process.env.API_ENCRYPTION_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || "local-development-only";
  return createHash("sha256").update(`read-upstream api:${base}`).digest();
}
export function serverSeal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", serverKey(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}
export function serverOpen(sealed: string): string | null {
  try {
    const [iv, tag, enc] = sealed.split(".").map((x) => Buffer.from(x, "base64url"));
    const d = createDecipheriv("aes-256-gcm", serverKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}

// ---------- Storage ----------

export type Connection = {
  person_id: string;
  app: string;
  token_enc: string;
  account_label: string | null;
  topics: Topic[];
  clubs_off: string[];
  status: "active" | "needs_reconnect";
  connected_at: string;
  backfilled_at: string | null;
  delivering_until?: string | null;
};
export type SentEvent = {
  id: string;
  person_id: string;
  app: string;
  type: EventType;
  dedupe: string | null;
  payload: Envelope;
  status: "pending" | "sent" | "failed";
  attempts: number;
  next_attempt_at: string;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

export async function getConnection(personId: string, appId: string): Promise<Connection | null> {
  const db = serviceClient();
  if (db) return must(await db.from("connections").select("*").eq("person_id", personId).eq("app", appId).maybeSingle());
  return (await loadLocal()).connections?.find((c) => c.person_id === personId && c.app === appId) ?? null;
}

async function activeConnections(appId: string): Promise<Connection[]> {
  const db = serviceClient();
  if (db) return must(await db.from("connections").select("*").eq("app", appId).eq("status", "active"));
  return ((await loadLocal()).connections ?? []).filter((c) => c.app === appId && c.status === "active");
}

export async function saveConnection(c: Omit<Connection, "connected_at" | "backfilled_at"> & Partial<Pick<Connection, "backfilled_at">>) {
  const db = serviceClient();
  const row = { ...c, connected_at: new Date().toISOString() };
  if (db) {
    must(await db.from("connections").upsert(row, { onConflict: "person_id,app" }));
    return;
  }
  await mutate((l) => {
    l.connections = (l.connections ?? []).filter((x) => !(x.person_id === c.person_id && x.app === c.app));
    l.connections.push({ backfilled_at: null, ...row });
  });
}

export async function updateConnection(personId: string, appId: string, patch: Partial<Pick<Connection, "topics" | "clubs_off" | "status" | "backfilled_at">>) {
  const db = serviceClient();
  if (db) {
    must(await db.from("connections").update(patch).eq("person_id", personId).eq("app", appId));
    return;
  }
  await mutate((l) => {
    const c = l.connections?.find((x) => x.person_id === personId && x.app === appId);
    if (c) Object.assign(c, patch);
  });
}

/** Deletes the link and anything not yet sent. The sent log goes too. */
export async function deleteConnection(personId: string, appId: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("connection_events").delete().eq("person_id", personId).eq("app", appId));
    must(await db.from("connections").delete().eq("person_id", personId).eq("app", appId));
    return;
  }
  await mutate((l) => {
    l.connection_events = (l.connection_events ?? []).filter((e) => !(e.person_id === personId && e.app === appId));
    l.connections = (l.connections ?? []).filter((c) => !(c.person_id === personId && c.app === appId));
  });
}

export async function connectionByToken(appId: string, token: string): Promise<Connection | null> {
  const app = appConfig();
  if (!app || app.id !== appId) return null;
  // Tokens are sealed with a random IV, so look through this app's links. Fine at this size.
  const db = serviceClient();
  const all: Connection[] = db
    ? must(await db.from("connections").select("*").eq("app", appId))
    : ((await loadLocal()).connections ?? []).filter((c) => c.app === appId);
  return all.find((c) => openToken(app, c.token_enc) === token) ?? null;
}

export async function recentEvents(personId: string, appId: string, limit = 40): Promise<SentEvent[]> {
  const db = serviceClient();
  if (db)
    return must(
      await db.from("connection_events").select("*").eq("person_id", personId).eq("app", appId).order("created_at", { ascending: false }).limit(limit),
    );
  return ((await loadLocal()).connection_events ?? [])
    .filter((e) => e.person_id === personId && e.app === appId)
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

async function sentDedupes(personId: string, appId: string, prefix: string): Promise<Set<string>> {
  const db = serviceClient();
  if (db) {
    const rows = must(
      await db.from("connection_events").select("dedupe").eq("person_id", personId).eq("app", appId).like("dedupe", `${prefix}%`),
    ) as { dedupe: string }[];
    return new Set(rows.map((r) => r.dedupe));
  }
  return new Set(
    ((await loadLocal()).connection_events ?? [])
      .filter((e) => e.person_id === personId && e.app === appId && e.dedupe?.startsWith(prefix))
      .map((e) => e.dedupe!),
  );
}

/** Inserts an event unless one with the same dedupe key exists. Returns whether it was added. */
async function insertEvent(e: SentEvent): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const { error } = await db.from("connection_events").insert(e);
    if (error?.code === "23505") return false;
    if (error) throw new Error(error.message);
    return true;
  }
  const r = await mutate((l) => {
    l.connection_events ??= [];
    if (e.dedupe && l.connection_events.some((x) => x.person_id === e.person_id && x.app === e.app && x.dedupe === e.dedupe)) return "dup";
    l.connection_events.push(e);
  });
  return r !== "dup";
}

async function pendingEvents(personId?: string, limit = 100): Promise<SentEvent[]> {
  const db = serviceClient();
  if (db) {
    // Not filtered by time: an event still waiting for a retry holds back the member's later ones.
    let q = db.from("connection_events").select("*").eq("status", "pending");
    if (personId) q = q.eq("person_id", personId);
    return must(await q.order("created_at").limit(limit));
  }
  return ((await loadLocal()).connection_events ?? [])
    .filter((e) => e.status === "pending" && (!personId || e.person_id === personId))
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .slice(0, limit);
}

async function markEvent(id: string, patch: Partial<Pick<SentEvent, "status" | "attempts" | "next_attempt_at" | "last_error" | "sent_at">>) {
  const db = serviceClient();
  if (db) {
    must(await db.from("connection_events").update(patch).eq("id", id));
    return;
  }
  await mutate((l) => {
    const e = l.connection_events?.find((x) => x.id === id);
    if (e) Object.assign(e, patch);
  });
}

// ---------- Event shapes ----------

export type Envelope = {
  id: string;
  type: EventType;
  version: 1;
  occurred_at: string;
  backfill: boolean;
  member: { id: string };
  data: Record<string, unknown>;
};

export function clubShape(c: Chapter) {
  return {
    id: c.id,
    slug: c.slug,
    name: c.name,
    url: `${siteUrl()}/c/${c.slug}`,
    audience: c.audience,
    schedule: c.schedule,
    virtual: Boolean(c.virtual),
  };
}

export function meetingShape(c: Chapter, m: Meeting, startTime?: string | null) {
  return {
    id: m.id,
    number: m.number,
    date: m.date,
    start_time: startTime ?? c.meeting_time ?? null,
    url: `${siteUrl()}/c/${c.slug}/m/${m.number}`,
    book: m.book_title ? { title: m.book_title, author: m.book_author, cover_url: m.book_cover_url } : null,
  };
}

// ---------- Destinations ----------

/** Scopes a member grants a developer app (docs/api.md), and the activity topics each one covers. */
export const SCOPES = {
  "reading:read": { label: "See your clubs, meetings, RSVPs and the books you've read", topics: ["clubs", "books", "meetings", "hosting", "marathons"] as Topic[] },
  "reviews:read": { label: "See your ratings, reviews and discussion questions", topics: ["reviews", "questions"] as Topic[] },
  "reading:write": { label: "RSVP and mark books finished for you", topics: [] as Topic[] },
  "readalouds:write": { label: "Add read-alouds to your reading log", topics: [] as Topic[] },
} as const;
export type Scope = keyof typeof SCOPES;
export const isScope = (s: string): s is Scope => s in SCOPES;

/** Where a member's events go: the configured partner app, and developer apps they approved that take webhooks. */
export type Dest = {
  key: string; // connection_events.app: the partner's id, or "api:<app uuid>"
  url: string;
  bearer: string | null;
  secret: string;
  topics: Topic[];
  clubsOff: string[];
  kind: "env" | "api";
  grantId?: string;
};

type GrantRow = {
  id: string;
  app_id: string;
  person_id: string;
  scopes: string[];
  clubs_off: string[];
  delivering_until: string | null;
  revoked_at: string | null;
};
type ApiAppRow = { id: string; secret_enc: string; webhook_url: string | null; disabled: boolean };

async function webhookGrants(personId?: string): Promise<{ g: GrantRow; app: ApiAppRow }[]> {
  const db = serviceClient();
  let grants: GrantRow[];
  let apps: ApiAppRow[];
  if (db) {
    let q = db.from("api_grants").select("id, app_id, person_id, scopes, clubs_off, delivering_until, revoked_at").is("revoked_at", null);
    if (personId) q = q.eq("person_id", personId);
    grants = must(await q);
    if (!grants.length) return [];
    apps = must(await db.from("api_apps").select("id, secret_enc, webhook_url, disabled").in("id", Array.from(new Set(grants.map((g) => g.app_id)))));
  } else {
    const l = await loadLocal();
    grants = (l.api_grants ?? []).filter((g) => !g.revoked_at && (!personId || g.person_id === personId));
    apps = l.api_apps ?? [];
  }
  return grants.flatMap((g) => {
    const app = apps.find((a) => a.id === g.app_id);
    return app && app.webhook_url && !app.disabled ? [{ g, app }] : [];
  });
}

export async function destinations(personId: string): Promise<Dest[]> {
  const out: Dest[] = [];
  const env = appConfig();
  if (env) {
    const conn = await getConnection(personId, env.id);
    const bearer = conn?.status === "active" ? openToken(env, conn.token_enc) : null;
    if (conn && bearer)
      out.push({ key: env.id, url: env.eventsUrl, bearer, secret: env.clientSecret, topics: conn.topics, clubsOff: conn.clubs_off, kind: "env" });
  }
  for (const { g, app } of await webhookGrants(personId)) {
    const secret = serverOpen(app.secret_enc);
    if (!secret) continue;
    out.push({
      key: `api:${app.id}`,
      url: app.webhook_url!,
      bearer: null,
      secret,
      topics: g.scopes.filter(isScope).flatMap((sc) => SCOPES[sc].topics),
      clubsOff: g.clubs_off,
      kind: "api",
      grantId: g.id,
    });
  }
  return out;
}

// ---------- Sending ----------

type EmitOptions = { dedupe?: string; backfill?: boolean; clubId?: string; occurredAt?: string; only?: string };

/**
 * Queues an event for each place the member sends their activity, where the topic is
 * on and the club isn't switched off, then tries to send it after the response.
 * Never throws: a member's action always succeeds whatever happens here.
 */
export async function emit(personId: string, type: EventType, data: Record<string, unknown>, opts: EmitOptions = {}): Promise<void> {
  try {
    let any = false;
    for (const d of await destinations(personId)) {
      if (opts.only && d.key !== opts.only) continue;
      const topic = TOPIC_OF[type];
      if (topic && !d.topics.includes(topic)) continue;
      if (opts.clubId && d.clubsOff.includes(opts.clubId)) continue;
      const body = { ...data };
      if (type === "book.finished" && !d.topics.includes("reviews")) {
        delete body.stars;
        delete body.review;
      }
      const id = randomUUID();
      const now = new Date().toISOString();
      const payload: Envelope = { id, type, version: 1, occurred_at: opts.occurredAt ?? now, backfill: Boolean(opts.backfill), member: { id: personId }, data: body };
      const added = await insertEvent({
        id,
        person_id: personId,
        app: d.key,
        type,
        dedupe: opts.dedupe ?? null,
        payload,
        status: "pending",
        attempts: 0,
        next_attempt_at: now,
        last_error: null,
        created_at: now,
        sent_at: null,
      });
      any ||= added;
    }
    if (any && !opts.backfill) later(() => deliverPending(personId));
  } catch (e) {
    console.error("connections emit", type, e);
  }
}

/** Runs work after the response when inside a request; otherwise right away. */
function later(fn: () => Promise<unknown>) {
  try {
    after(() => fn().catch((e) => console.error("connections", e)));
  } catch {
    void fn().catch((e) => console.error("connections", e));
  }
}

const BACKOFF_MIN = [1, 5, 30, 120, 360, 720, 1440, 1440, 1440];
const MAX_ATTEMPTS = BACKOFF_MIN.length + 1;

const CLAIM_MS = 5 * 60_000;

/** Claims a member's link for sending, so their events go one at a time. */
async function claim(personId: string, d: Dest): Promise<boolean> {
  const now = new Date();
  const until = new Date(now.getTime() + CLAIM_MS).toISOString();
  const db = serviceClient();
  if (db) {
    const q =
      d.kind === "env"
        ? db.from("connections").update({ delivering_until: until }).eq("person_id", personId).eq("app", d.key).eq("status", "active")
        : db.from("api_grants").update({ delivering_until: until }).eq("id", d.grantId!).is("revoked_at", null);
    const rows = must(await q.or(`delivering_until.is.null,delivering_until.lt.${now.toISOString()}`).select("delivering_until")) as unknown[];
    return rows.length > 0;
  }
  const r = await mutate((l) => {
    const c =
      d.kind === "env"
        ? l.connections?.find((x) => x.person_id === personId && x.app === d.key && x.status === "active")
        : l.api_grants?.find((x) => x.id === d.grantId && !x.revoked_at);
    if (!c || (c.delivering_until && c.delivering_until > now.toISOString())) return "busy";
    c.delivering_until = until;
  });
  return r !== "busy";
}

async function release(personId: string, d: Dest) {
  const db = serviceClient();
  if (db) {
    if (d.kind === "env") must(await db.from("connections").update({ delivering_until: null }).eq("person_id", personId).eq("app", d.key));
    else must(await db.from("api_grants").update({ delivering_until: null }).eq("id", d.grantId!));
    return;
  }
  await mutate((l) => {
    const c = d.kind === "env" ? l.connections?.find((x) => x.person_id === personId && x.app === d.key) : l.api_grants?.find((x) => x.id === d.grantId);
    if (c) c.delivering_until = null;
  });
}

type Tally = { sent: number; failed: number; retrying: number };

/**
 * Sends what's due. Called after each action and by the daily cron. Each member's
 * events go to each place one at a time, oldest first; if one has to wait for a
 * retry, the ones after it wait too, so the app sees them in order.
 */
export async function deliverPending(personId?: string, limit = 100): Promise<Tally> {
  const out: Tally = { sent: 0, failed: 0, retrying: 0 };
  const add = (r: Tally) => {
    out.sent += r.sent;
    out.failed += r.failed;
    out.retrying += r.retrying;
  };
  const due = await pendingEvents(personId, limit);
  const groups = new Map<string, SentEvent[]>();
  for (const ev of due) {
    const k = `${ev.person_id} ${ev.app}`;
    groups.set(k, [...(groups.get(k) ?? []), ev]);
  }
  const dests = new Map<string, Dest[]>();
  for (const [k, events] of groups) {
    const [pid, key] = k.split(" ");
    if (!dests.has(pid)) dests.set(pid, await destinations(pid));
    const d = dests.get(pid)!.find((x) => x.key === key);
    if (!d || !(await claim(pid, d))) continue; // not connected any more, or someone else is sending right now
    try {
      const r = await deliverFor(d, events);
      add(r);
      // More may have queued while we were sending.
      if (r.drained) {
        const more = (await pendingEvents(pid, limit)).filter((e) => e.app === key);
        if (more.length) add(await deliverFor(d, more));
      }
    } finally {
      await release(pid, d);
    }
  }
  return out;
}

async function post(d: Dest, ev: SentEvent) {
  const body = JSON.stringify(ev.payload);
  const { ts, sig } = signWith(d.secret, body);
  try {
    const res = await fetch(d.url, {
      method: "POST",
      headers: {
        ...(d.bearer ? { Authorization: `Bearer ${d.bearer}` } : {}),
        "Content-Type": "application/json",
        "User-Agent": "ReadUpstream-Webhooks/1",
        "X-ReadUpstream-Event": ev.type,
        "X-ReadUpstream-Delivery": ev.id,
        "X-ReadUpstream-Timestamp": String(ts),
        "X-ReadUpstream-Signature": sig,
      },
      body,
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    return {
      status: res.status,
      error: res.ok ? null : `HTTP ${res.status}`,
      retryAfter: Math.min(3600, Number(res.headers.get("retry-after")) || 0),
    };
  } catch (e) {
    return { status: 0, error: e instanceof Error ? e.message.slice(0, 200) : "Network error", retryAfter: 0 };
  }
}

async function deliverFor(d: Dest, events: SentEvent[]) {
  const out = { sent: 0, failed: 0, retrying: 0, drained: true };
  for (const ev of events) {
    if (ev.next_attempt_at > new Date().toISOString()) return { ...out, drained: false }; // still waiting to retry
    let r = await post(d, ev);
    // The app is busy with this member's previous event: a short wait, then try again.
    for (let busy = 0; r.status === 429 && r.retryAfter > 0 && r.retryAfter <= 30 && busy < 3; busy++) {
      await new Promise((ok) => setTimeout(ok, r.retryAfter * 1000));
      r = await post(d, ev);
    }
    const { status, error, retryAfter } = r;
    const attempts = ev.attempts + 1;
    if (status >= 200 && status < 300) {
      await markEvent(ev.id, { status: "sent", attempts, sent_at: new Date().toISOString(), last_error: null });
      out.sent++;
      continue;
    }
    if (d.kind === "env" && (status === 401 || status === 403)) {
      await markEvent(ev.id, { attempts, last_error: "The app says this link is no longer valid." });
      await updateConnection(ev.person_id, d.key, { status: "needs_reconnect" });
      out.retrying++;
      return { ...out, drained: false };
    }
    if ((status >= 400 && status < 500 && status !== 429) || attempts >= MAX_ATTEMPTS) {
      await markEvent(ev.id, { status: "failed", attempts, last_error: error });
      out.failed++;
      continue;
    }
    // Busy (429), down or slow: wait, and hold this member's later events behind it.
    const wait = status === 429 && retryAfter ? retryAfter * 1000 : BACKOFF_MIN[Math.min(attempts - 1, BACKOFF_MIN.length - 1)] * 60_000;
    await markEvent(ev.id, { attempts, last_error: error, next_attempt_at: new Date(Date.now() + wait).toISOString() });
    out.retrying++;
    return { ...out, drained: false };
  }
  return out;
}

/** Tells the app a member disconnected. Best effort. */
export async function notifyRevoke(app: AppConfig, conn: Connection) {
  if (!app.revokeUrl) return;
  const token = openToken(app, conn.token_enc);
  if (!token) return;
  const body = JSON.stringify({ type: "connection.revoked", member: { id: conn.person_id } });
  const { ts, sig } = sign(app, body);
  await fetch(app.revokeUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "X-ReadUpstream-Timestamp": String(ts),
      "X-ReadUpstream-Signature": sig,
    },
    body,
    signal: AbortSignal.timeout(10_000),
  }).catch((e) => console.error("connections revoke", e));
}

// ---------- Upcoming meetings, history ----------

type MyClubRow = { id: string; slug: string; role: "organizer" | "member" };

async function myClubIds(personId: string): Promise<MyClubRow[]> {
  const db = serviceClient();
  if (db) {
    const rows = must(await db.from("memberships").select("role, chapters(id, slug)").eq("person_id", personId)) as unknown as {
      role: "organizer" | "member";
      chapters: { id: string; slug: string } | null;
    }[];
    return rows.filter((r) => r.chapters).map((r) => ({ ...r.chapters!, role: r.role }));
  }
  const l = await loadLocal();
  return (l.memberships ?? []).flatMap((m) => {
    const c = l.chapters.find((x) => x.id === m.chapter_id);
    return m.person_id === personId && c ? [{ id: c.id, slug: c.slug, role: m.role }] : [];
  });
}

const UPCOMING_PER_CLUB = 3;

/**
 * Sends meeting.scheduled for each club's next few meetings (again when the date or
 * book changes), and meeting.cancelled for sent meetings that were deleted.
 */
export async function syncUpcoming(personId: string): Promise<void> {
  const dests = (await destinations(personId)).filter((d) => d.topics.includes("clubs"));
  if (!dests.length) return;
  const today = todayISO();
  const clubs = await myClubIds(personId);
  const loaded = await chaptersFor(clubs.map((c) => c.slug));
  const chapters = clubs.map((c) => loaded.get(c.slug)).filter((c): c is NonNullable<typeof c> => Boolean(c));
  const live = new Set(chapters.flatMap((c) => c.meetings.map((m) => m.id)));
  for (const d of dests) {
    const sent = await sentDedupes(personId, d.key, "meeting.scheduled:");
    const cancelled = await sentDedupes(personId, d.key, "meeting.cancelled:");
    for (const c of chapters) {
      if (d.clubsOff.includes(c.id)) continue;
      const next = c.meetings.filter((m) => m.date >= today && !m.imported).slice(0, UPCOMING_PER_CLUB);
      for (const m of next) {
        const dedupe = `meeting.scheduled:${m.id}:${c.slug}:${m.number}:${m.date}:${createHash("sha1").update(m.book_title ?? "").digest("hex").slice(0, 8)}`;
        if (sent.has(dedupe)) continue;
        await emit(personId, "meeting.scheduled", { club: clubShape(c), meeting: meetingShape(c, m) }, { dedupe, clubId: c.id, only: d.key });
      }
    }
    // Meetings we told this app about that no longer exist.
    const told = new Map<string, { club: string; number: number }>();
    for (const k of sent) {
      const [, meetingId, slug, number] = k.split(":");
      if (meetingId && slug) told.set(meetingId, { club: slug, number: Number(number) });
    }
    for (const [meetingId, where] of told) {
      if (live.has(meetingId) || cancelled.has(`meeting.cancelled:${meetingId}`)) continue;
      const c = chapters.find((x) => x.slug === where.club);
      if (!c) continue;
      await emit(personId, "meeting.cancelled", { club: clubShape(c), meeting: { id: meetingId, number: where.number } }, { dedupe: `meeting.cancelled:${meetingId}`, clubId: c.id, only: d.key });
    }
  }
}

/** Sends the member's clubs and past reading once, marked backfill. */
export async function backfill(personId: string): Promise<number> {
  const app = appConfig();
  if (!app) return 0;
  const conn = await getConnection(personId, app.id);
  if (!conn || conn.status !== "active") return 0;
  const { historyOf } = await import("./meetings");
  const history = await historyOf(personId);
  const today = todayISO();
  let n = 0;
  for (const club of await myClubIds(personId)) {
    const c = await getChapter(club.slug);
    if (!c) continue;
    const opts = { backfill: true, clubId: c.id, only: app.id };
    await emit(personId, "club.joined", { club: clubShape(c), role: club.role }, { ...opts, dedupe: `club.joined:${c.id}:${club.role}` });
    for (const m of c.meetings) {
      const h = history[m.id];
      if (!h || m.date > today) continue;
      const meeting = meetingShape(c, m);
      const at = `${m.date}T12:00:00.000Z`;
      if (h.attended) {
        await emit(personId, "meeting.attended", { club: clubShape(c), meeting, attended: true }, { ...opts, occurredAt: at, dedupe: `backfill:attended:${m.id}` });
        n++;
      }
      if (h.finished !== null && h.finished !== undefined) {
        await emit(
          personId,
          "book.finished",
          { club: clubShape(c), meeting, finished: h.finished, stars: h.stars ?? undefined },
          { ...opts, occurredAt: at, dedupe: `backfill:finished:${m.id}` },
        );
        n++;
      }
    }
  }
  await updateConnection(personId, app.id, { backfilled_at: new Date().toISOString() });
  later(() => deliverPending(personId, 500));
  return n;
}

/** Daily cron: upcoming meetings for everyone connected, then anything due. */
export async function dailyConnections() {
  const people = new Set<string>();
  const app = appConfig();
  if (app) for (const c of await activeConnections(app.id)) people.add(c.person_id);
  for (const { g } of await webhookGrants()) people.add(g.person_id);
  for (const pid of people) await syncUpcoming(pid).catch((e) => console.error("connections sync", e));
  const db = serviceClient();
  if (db) await db.from("api_hits").delete().lt("minute", new Date(Date.now() - 86_400_000).toISOString());
  return { people: people.size, ...(await deliverPending(undefined, 1000)) };
}

// ---------- Hooks used by the rest of the site ----------

/** For hooks that only know ids: the club and meeting shapes, if the member is connected. */
async function meetingContext(personId: string, slug: string, meetingId: string) {
  if (!(await destinations(personId)).length) return null;
  const c = await getChapter(slug);
  const m = c?.meetings.find((x) => x.id === meetingId);
  if (!c || !m) return null;
  const { detailsFor } = await import("./meetings");
  const d = (await detailsFor([m.id]))[m.id];
  return { c, club: clubShape(c), meeting: meetingShape(c, m, d?.start_time) };
}

export async function trackMeeting(
  personId: string,
  slug: string,
  meetingId: string,
  type: "rsvp.set" | "meeting.attended" | "book.finished" | "meeting.hosted" | "question.added",
  extra: Record<string, unknown>,
) {
  try {
    const ctx = await meetingContext(personId, slug, meetingId);
    if (!ctx) return;
    await emit(personId, type, { club: ctx.club, meeting: ctx.meeting, ...extra }, { clubId: ctx.c.id });
    if (type === "rsvp.set" || type === "meeting.hosted") later(() => syncUpcoming(personId));
  } catch (e) {
    console.error("connections track", type, e);
  }
}

export async function trackMembership(personId: string, chapterId: string, change: { role: "organizer" | "member" } | "left") {
  try {
    if (!(await destinations(personId)).length) return;
    const db = serviceClient();
    const slug = db
      ? ((await db.from("chapters").select("slug").eq("id", chapterId).maybeSingle()).data as { slug: string } | null)?.slug
      : (await loadLocal()).chapters.find((c) => c.id === chapterId)?.slug;
    const c = slug ? await getChapter(slug) : null;
    if (!c) return;
    if (change === "left") await emit(personId, "club.left", { club: clubShape(c) }, { clubId: c.id });
    else {
      await emit(personId, "club.joined", { club: clubShape(c), role: change.role }, { clubId: c.id });
      later(() => syncUpcoming(personId));
    }
  } catch (e) {
    console.error("connections membership", e);
  }
}

/** A signed-in member replied to a marathon invite. Replies don't need an account, so only these sync. */
export async function trackMarathonReply(slug: string, dates: Record<string, "yes" | "maybe" | "no">, kids: number) {
  try {
    const { currentPerson } = await import("./members");
    const me = await currentPerson();
    if (!me || !(await destinations(me.id)).length) return;
    const { getEvent } = await import("./marathon-events");
    const { eventMarathon } = await import("./book-marathon");
    const e = await getEvent(slug);
    if (!e) return;
    const vals = e.finalDate ? [dates[e.finalDate]].filter(Boolean) : Object.values(dates);
    const answer = vals.includes("yes") ? "yes" : vals.includes("maybe") ? "maybe" : "no";
    const book = eventMarathon(e.details);
    await emit(me.id, "marathon.joined", {
      marathon: {
        id: e.slug,
        slug: e.slug,
        name: e.details.group,
        book: book ? { id: book.id, title: book.title } : { id: e.details.marathonId, title: null },
        url: `${siteUrl()}/read-a-thons/e/${e.slug}`,
        date: e.finalDate,
      },
      answer,
      kids,
    });
  } catch (err) {
    console.error("connections marathon", err);
  }
}

export function topicsFrom(list: string[]): Topic[] {
  return Array.from(new Set(list.filter(isTopic)));
}
