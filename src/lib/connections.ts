import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, randomUUID } from "crypto";
import { after } from "next/server";
import { getChapter, loadLocal, mutate, serviceClient } from "./db";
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
  { id: "marathons", label: "Read-aloud marathons I reply to", on: true },
  { id: "reviews", label: "My star ratings and reviews", on: false },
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
  return { ts, sig: `sha256=${createHmac("sha256", app.clientSecret).update(`${ts}.${body}`).digest("hex")}` };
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

async function pendingEvents(appId: string, personId?: string, limit = 100): Promise<SentEvent[]> {
  const db = serviceClient();
  if (db) {
    // Not filtered by time: an event still waiting for a retry holds back the member's later ones.
    let q = db.from("connection_events").select("*").eq("app", appId).eq("status", "pending");
    if (personId) q = q.eq("person_id", personId);
    return must(await q.order("created_at").limit(limit));
  }
  return ((await loadLocal()).connection_events ?? [])
    .filter((e) => e.app === appId && e.status === "pending" && (!personId || e.person_id === personId))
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

// ---------- Sending ----------

type EmitOptions = { dedupe?: string; backfill?: boolean; clubId?: string; occurredAt?: string; force?: boolean };

/**
 * Queues an event for a member if they've connected the app, the topic is on and the
 * club isn't switched off, then tries to send it after the response. Never throws:
 * a member's action always succeeds whatever happens here.
 */
export async function emit(personId: string, type: EventType, data: Record<string, unknown>, opts: EmitOptions = {}): Promise<void> {
  try {
    const app = appConfig();
    if (!app) return;
    const conn = await getConnection(personId, app.id);
    if (!conn || conn.status !== "active") return;
    const topic = TOPIC_OF[type];
    if (topic && !conn.topics.includes(topic)) return;
    if (opts.clubId && conn.clubs_off.includes(opts.clubId)) return;
    if (type === "book.finished" && !conn.topics.includes("reviews")) {
      delete data.stars;
      delete data.review;
    }
    const id = randomUUID();
    const now = new Date().toISOString();
    const payload: Envelope = { id, type, version: 1, occurred_at: opts.occurredAt ?? now, backfill: Boolean(opts.backfill), member: { id: personId }, data };
    const added = await insertEvent({
      id,
      person_id: personId,
      app: app.id,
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
    if (added && !opts.backfill) later(() => deliverPending(personId));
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
async function claim(personId: string, appId: string): Promise<boolean> {
  const now = new Date();
  const until = new Date(now.getTime() + CLAIM_MS).toISOString();
  const db = serviceClient();
  if (db) {
    const rows = must(
      await db
        .from("connections")
        .update({ delivering_until: until })
        .eq("person_id", personId)
        .eq("app", appId)
        .eq("status", "active")
        .or(`delivering_until.is.null,delivering_until.lt.${now.toISOString()}`)
        .select("person_id"),
    ) as unknown[];
    return rows.length > 0;
  }
  const r = await mutate((l) => {
    const c = l.connections?.find((x) => x.person_id === personId && x.app === appId && x.status === "active");
    if (!c || (c.delivering_until && c.delivering_until > now.toISOString())) return "busy";
    c.delivering_until = until;
  });
  return r !== "busy";
}

async function release(personId: string, appId: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("connections").update({ delivering_until: null }).eq("person_id", personId).eq("app", appId));
    return;
  }
  await mutate((l) => {
    const c = l.connections?.find((x) => x.person_id === personId && x.app === appId);
    if (c) c.delivering_until = null;
  });
}

/**
 * Sends what's due. Called after each action and by the daily cron. Each member's
 * events go one at a time, oldest first; if one has to wait for a retry, the ones
 * after it wait too, so the app sees them in order.
 */
export async function deliverPending(personId?: string, limit = 100): Promise<{ sent: number; failed: number; retrying: number }> {
  const app = appConfig();
  const out = { sent: 0, failed: 0, retrying: 0 };
  if (!app) return out;
  const due = await pendingEvents(app.id, personId, limit);
  const byPerson = new Map<string, SentEvent[]>();
  for (const ev of due) byPerson.set(ev.person_id, [...(byPerson.get(ev.person_id) ?? []), ev]);
  for (const [pid, events] of byPerson) {
    if (!(await claim(pid, app.id))) continue; // someone else is sending for this member right now
    try {
      const r = await deliverFor(app, pid, events);
      out.sent += r.sent;
      out.failed += r.failed;
      out.retrying += r.retrying;
      // More may have queued while we were sending.
      if (r.drained) {
        const more = await pendingEvents(app.id, pid, limit);
        if (more.length) {
          const r2 = await deliverFor(app, pid, more);
          out.sent += r2.sent;
          out.failed += r2.failed;
          out.retrying += r2.retrying;
        }
      }
    } finally {
      await release(pid, app.id);
    }
  }
  return out;
}

async function post(app: AppConfig, token: string, ev: SentEvent) {
  const body = JSON.stringify(ev.payload);
  const { ts, sig } = sign(app, body);
  try {
    const res = await fetch(app.eventsUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-ReadUpstream-Event": ev.type,
        "X-ReadUpstream-Delivery": ev.id,
        "X-ReadUpstream-Timestamp": String(ts),
        "X-ReadUpstream-Signature": sig,
      },
      body,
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

async function deliverFor(app: AppConfig, personId: string, events: SentEvent[]) {
  const out = { sent: 0, failed: 0, retrying: 0, drained: true };
  const conn = await getConnection(personId, app.id);
  if (!conn || conn.status !== "active") return { ...out, drained: false };
  const token = openToken(app, conn.token_enc);
  if (!token) {
    await updateConnection(personId, app.id, { status: "needs_reconnect" });
    return { ...out, drained: false };
  }
  for (const ev of events) {
    if (ev.next_attempt_at > new Date().toISOString()) return { ...out, drained: false }; // still waiting to retry
    let r = await post(app, token, ev);
    // The app is busy with this member's previous event: a short wait, then try again.
    for (let busy = 0; r.status === 429 && r.retryAfter > 0 && r.retryAfter <= 30 && busy < 3; busy++) {
      await new Promise((ok) => setTimeout(ok, r.retryAfter * 1000));
      r = await post(app, token, ev);
    }
    const { status, error, retryAfter } = r;
    const attempts = ev.attempts + 1;
    if (status >= 200 && status < 300) {
      await markEvent(ev.id, { status: "sent", attempts, sent_at: new Date().toISOString(), last_error: null });
      out.sent++;
      continue;
    }
    if (status === 401 || status === 403) {
      await markEvent(ev.id, { attempts, last_error: "The app says this link is no longer valid." });
      await updateConnection(personId, app.id, { status: "needs_reconnect" });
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
  const app = appConfig();
  if (!app) return;
  const conn = await getConnection(personId, app.id);
  if (!conn || conn.status !== "active" || !conn.topics.includes("clubs")) return;
  const today = todayISO();
  const sent = await sentDedupes(personId, app.id, "meeting.scheduled:");
  const cancelled = await sentDedupes(personId, app.id, "meeting.cancelled:");
  const live = new Set<string>();
  const sentByMeeting = new Map<string, { club: string; number: number }>();
  for (const k of sent) {
    const [, meetingId, slug, number] = k.split(":");
    if (meetingId && slug) sentByMeeting.set(meetingId, { club: slug, number: Number(number) });
  }
  for (const club of await myClubIds(personId)) {
    const c = await getChapter(club.slug);
    if (!c) continue;
    for (const m of c.meetings) live.add(m.id);
    if (conn.clubs_off.includes(c.id)) continue;
    const next = c.meetings.filter((m) => m.date >= today && !m.imported).slice(0, UPCOMING_PER_CLUB);
    for (const m of next) {
      const dedupe = `meeting.scheduled:${m.id}:${c.slug}:${m.number}:${m.date}:${createHash("sha1").update(m.book_title ?? "").digest("hex").slice(0, 8)}`;
      if (sent.has(dedupe)) continue;
      await emit(personId, "meeting.scheduled", { club: clubShape(c), meeting: meetingShape(c, m) }, { dedupe, clubId: c.id });
    }
  }
  // Meetings we told the app about that no longer exist.
  for (const [meetingId, where] of sentByMeeting) {
    if (live.has(meetingId) || cancelled.has(`meeting.cancelled:${meetingId}`)) continue;
    const c = await getChapter(where.club);
    if (!c || !(await myClubIds(personId)).some((x) => x.id === c.id)) continue;
    await emit(personId, "meeting.cancelled", { club: clubShape(c), meeting: { id: meetingId, number: where.number } }, { dedupe: `meeting.cancelled:${meetingId}`, clubId: c.id });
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
    const opts = { backfill: true, clubId: c.id };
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
  const app = appConfig();
  if (!app) return { status: "off" };
  for (const c of await activeConnections(app.id)) {
    await syncUpcoming(c.person_id).catch((e) => console.error("connections sync", e));
  }
  return deliverPending(undefined, 1000);
}

// ---------- Hooks used by the rest of the site ----------

/** For hooks that only know ids: the club and meeting shapes, if the member is connected. */
async function meetingContext(personId: string, slug: string, meetingId: string) {
  const app = appConfig();
  if (!app || !(await getConnection(personId, app.id))) return null;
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
    const app = appConfig();
    if (!app || !(await getConnection(personId, app.id))) return;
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
export async function trackMarathonReply(slug: string, dates: Record<string, "yes" | "maybe" | "no">) {
  try {
    const app = appConfig();
    if (!app) return;
    const { currentPerson } = await import("./members");
    const me = await currentPerson();
    if (!me || !(await getConnection(me.id, app.id))) return;
    const { getEvent } = await import("./marathon-events");
    const { getMarathon } = await import("./marathons");
    const e = await getEvent(slug);
    if (!e) return;
    const vals = e.finalDate ? [dates[e.finalDate]].filter(Boolean) : Object.values(dates);
    const answer = vals.includes("yes") ? "yes" : vals.includes("maybe") ? "maybe" : "no";
    const book = getMarathon(e.details.marathonId);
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
    });
  } catch (err) {
    console.error("connections marathon", err);
  }
}

export function topicsFrom(list: string[]): Topic[] {
  return Array.from(new Set(list.filter(isTopic)));
}
