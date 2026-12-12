import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "crypto";
import { freshAuthClient, loadLocal, mutate, serviceClient, type LocalDB } from "./db";
import { trackMembership } from "./connections";
import { claimGuestSpots } from "./meetings";
import { shownName } from "./names";

/**
 * Member accounts. Passwords are checked by Supabase Auth in production (a local
 * scrypt hash in development). After that, the site keeps its own session: a random
 * token in an HttpOnly cookie, stored only as a SHA-256 hash.
 */

export type Person = { id: string; email: string; name: string };
export type Role = "organizer" | "member";
export type Member = { id: string; name: string; role: Role; joined_at: string };
export type Proposal = {
  id: string;
  title: string;
  author: string | null;
  cover_url: string | null;
  note: string | null;
  by: string | null; // proposer's name
  by_id: string | null;
  created_at: string;
  /** Members who voted for it (clubs that vote). */
  voter_ids: string[];
};

const COOKIE = "ru_session";
const SESSION_DAYS = 90;
const sha = (s: string) => createHash("sha256").update(s).digest("hex");

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

// ---------- Credentials ----------

function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 64).toString("hex")}`;
}
function checkPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 64);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function createAccount(name: string, email: string, password: string): Promise<Person | "exists"> {
  const db = serviceClient();
  if (db) {
    const auth = freshAuthClient()!;
    const { data, error } = await auth.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name } });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) return "exists";
      throw new Error(error.message);
    }
    const id = data.user!.id;
    must(await db.from("people").upsert({ id, email, name }, { onConflict: "id" }));
    return { id, email, name };
  }
  const r = await mutate((l) => {
    l.people ??= [];
    if (l.people.some((p) => p.email === email)) return "exists";
    const id = randomUUID();
    l.people.push({ id, email, name, password_hash: hashPassword(password), created_at: new Date().toISOString() });
    return id;
  });
  return r === "exists" ? "exists" : { id: r as string, email, name };
}

export async function checkCredentials(email: string, password: string): Promise<Person | null> {
  const db = serviceClient();
  if (db) {
    const auth = freshAuthClient()!;
    const { data, error } = await auth.auth.signInWithPassword({ email, password });
    if (error || !data.user) return null;
    const id = data.user.id;
    let p = must(await db.from("people").select("id, email, name").eq("id", id).maybeSingle()) as Person | null;
    if (!p) {
      const name = String(data.user.user_metadata?.name ?? email.split("@")[0]).slice(0, 80);
      must(await db.from("people").upsert({ id, email, name }, { onConflict: "id" }));
      p = { id, email, name };
    }
    return p;
  }
  const l = await loadLocal();
  const p = l.people?.find((x) => x.email === email);
  return p && checkPassword(password, p.password_hash) ? { id: p.id, email: p.email, name: p.name } : null;
}

// ---------- Sessions ----------

export async function startSession(personId: string) {
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5);
  const row = { token_hash: sha(token), person_id: personId, expires_at: expires.toISOString() };
  const db = serviceClient();
  if (db) must(await db.from("sessions").insert(row));
  else
    await mutate((l) => {
      (l.sessions ??= []).push(row);
    });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
  // A harmless readable flag so static pages can show "My Events" instead of "Sign in".
  (await cookies()).set("ru_in", "1", { sameSite: "lax", path: "/", expires, secure: process.env.NODE_ENV === "production" });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  jar.delete(COOKIE);
  jar.delete("ru_in");
  jar.delete("ru_who");
  if (!token) return;
  const db = serviceClient();
  if (db) await db.from("sessions").delete().eq("token_hash", sha(token));
  else
    await mutate((l) => {
      l.sessions = (l.sessions ?? []).filter((s) => s.token_hash !== sha(token));
    });
}

/**
 * The signed-in person, or null. One query (the session with its person), and once per request however many
 * layouts and pages ask (My Account felt slow: Jordan, 11 Dec).
 */
export const currentPerson = cache(async (): Promise<Person | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const now = new Date().toISOString();
  const db = serviceClient();
  if (db) {
    const s = must(
      await db.from("sessions").select("expires_at, people(id, email, name)").eq("token_hash", sha(token)).maybeSingle(),
    ) as unknown as { expires_at: string; people: Person | null } | null;
    if (!s || s.expires_at < now) return null;
    return s.people;
  }
  const l = await loadLocal();
  const s = l.sessions?.find((x) => x.token_hash === sha(token));
  if (!s || s.expires_at < now) return null;
  const p = l.people?.find((x) => x.id === s.person_id);
  return p ? { id: p.id, email: p.email, name: p.name } : null;
});

// ---------- Memberships ----------

export async function roleIn(chapterId: string, personId: string): Promise<Role | null> {
  const db = serviceClient();
  if (db) {
    const m = must(
      await db.from("memberships").select("role").eq("chapter_id", chapterId).eq("person_id", personId).maybeSingle(),
    ) as { role: Role } | null;
    return m?.role ?? null;
  }
  return (await loadLocal()).memberships?.find((m) => m.chapter_id === chapterId && m.person_id === personId)?.role ?? null;
}

/** Adds a membership. Never demotes an organizer. */
export async function addMember(chapterId: string, personId: string, role: Role) {
  const current = await roleIn(chapterId, personId);
  if (current === "organizer" || current === role) return;
  const db = serviceClient();
  if (db) {
    must(await db.from("memberships").upsert({ chapter_id: chapterId, person_id: personId, role }, { onConflict: "chapter_id,person_id" }));
  } else {
    await mutate((l) => {
      l.memberships ??= [];
      const m = l.memberships.find((x) => x.chapter_id === chapterId && x.person_id === personId);
      if (m) m.role = role;
      else l.memberships.push({ chapter_id: chapterId, person_id: personId, role, joined_at: new Date().toISOString() });
    });
  }
  await trackMembership(personId, chapterId, { role });
  // Meetings an organizer marked them at before they joined now count as attended.
  const email = await emailOf(personId);
  if (email) await claimGuestSpots(chapterId, personId, email).catch((e) => console.error("claimGuestSpots", e));
}

async function emailOf(personId: string): Promise<string | null> {
  const db = serviceClient();
  if (db) {
    const p = must(await db.from("people").select("email").eq("id", personId).maybeSingle()) as { email: string } | null;
    return p?.email ?? null;
  }
  return (await loadLocal()).people?.find((p) => p.id === personId)?.email ?? null;
}

export async function removeMember(chapterId: string, personId: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("memberships").delete().eq("chapter_id", chapterId).eq("person_id", personId));
  } else {
    await mutate((l) => {
      l.memberships = (l.memberships ?? []).filter((m) => !(m.chapter_id === chapterId && m.person_id === personId));
    });
  }
  await trackMembership(personId, chapterId, "left");
}

/**
 * Changes a member's role in place (Make organizer, Make member). Keeps when they joined, and tells their connected
 * apps about the new role without a "left" in between.
 */
export async function setMemberRole(chapterId: string, personId: string, role: Role) {
  const db = serviceClient();
  if (db) {
    must(await db.from("memberships").update({ role }).eq("chapter_id", chapterId).eq("person_id", personId));
  } else {
    await mutate((l) => {
      const m = l.memberships?.find((x) => x.chapter_id === chapterId && x.person_id === personId);
      if (m) m.role = role;
    });
  }
  await trackMembership(personId, chapterId, { role });
}

export async function membersOf(chapterId: string): Promise<Member[]> {
  const db = serviceClient();
  let rows: { person_id: string; role: Role; joined_at: string; name: string }[];
  if (db) {
    const data = must(
      await db.from("memberships").select("person_id, role, joined_at, people(name, last_initial)").eq("chapter_id", chapterId),
    ) as unknown as { person_id: string; role: Role; joined_at: string; people: { name: string; last_initial: boolean | null } | null }[];
    rows = data.map((r) => ({ ...r, name: r.people ? shownName(r.people.name, r.people.last_initial) : "Member" }));
  } else {
    const l = await loadLocal();
    rows = (l.memberships ?? [])
      .filter((m) => m.chapter_id === chapterId)
      .map((m) => {
        const p = l.people?.find((x) => x.id === m.person_id);
        return { ...m, name: p ? shownName(p.name, p.last_initial) : "Member" };
      });
  }
  return rows
    .map((r) => ({ id: r.person_id, name: r.name, role: r.role, joined_at: r.joined_at }))
    .sort((a, b) => (a.role === b.role ? a.joined_at.localeCompare(b.joined_at) : a.role === "organizer" ? -1 : 1));
}

/** How many members a club has, for everyone to see (Jordan, 12 Dec): a count, never the names. */
export async function memberCount(chapterId: string): Promise<number> {
  const db = serviceClient();
  if (db) {
    const { count, error } = await db.from("memberships").select("person_id", { count: "exact", head: true }).eq("chapter_id", chapterId);
    if (error) throw new Error(error.message);
    return count ?? 0;
  }
  return ((await loadLocal()).memberships ?? []).filter((m) => m.chapter_id === chapterId).length;
}

function nameOf(l: LocalDB, personId: string | null) {
  const p = personId ? l.people?.find((x) => x.id === personId) : null;
  return p ? shownName(p.name, p.last_initial) : null;
}

export type MyClub = { slug: string; name: string; role: Role; audience: string };

export async function clubsOf(personId: string): Promise<MyClub[]> {
  const db = serviceClient();
  if (db) {
    const data = must(
      await db.from("memberships").select("role, chapters(slug, name, audience)").eq("person_id", personId),
    ) as unknown as { role: Role; chapters: { slug: string; name: string; audience: string } | null }[];
    return data.filter((r) => r.chapters).map((r) => ({ ...r.chapters!, role: r.role }));
  }
  const l = await loadLocal();
  return (l.memberships ?? [])
    .filter((m) => m.person_id === personId)
    .flatMap((m) => {
      const c = l.chapters.find((x) => x.id === m.chapter_id);
      return c ? [{ slug: c.slug, name: c.name, role: m.role, audience: c.audience ?? "adults" }] : [];
    });
}

// ---------- Proposals ----------

type ProposalRow = NonNullable<LocalDB["proposals"]>[number];

export async function openProposals(chapterId: string): Promise<Proposal[]> {
  const list = await openProposalsOnly(chapterId);
  const votes = await votesFor(list.map((p) => p.id));
  return list.map((p) => ({ ...p, voter_ids: votes.filter((v) => v.proposal_id === p.id).map((v) => v.person_id) }));
}

async function votesFor(ids: string[]): Promise<{ proposal_id: string; person_id: string }[]> {
  if (!ids.length) return [];
  const db = serviceClient();
  if (db) {
    const { data, error } = await db.from("proposal_votes").select("proposal_id, person_id").in("proposal_id", ids);
    if (error) {
      console.error("proposal_votes", error.message); // before migration 0008
      return [];
    }
    return data ?? [];
  }
  return ((await loadLocal()).proposal_votes ?? []).filter((v) => ids.includes(v.proposal_id));
}

/** Vote for a proposal, or take the vote back. */
export async function setVote(proposalId: string, personId: string, on: boolean) {
  const db = serviceClient();
  if (db) {
    if (on) must(await db.from("proposal_votes").upsert({ proposal_id: proposalId, person_id: personId }, { onConflict: "proposal_id,person_id" }));
    else must(await db.from("proposal_votes").delete().eq("proposal_id", proposalId).eq("person_id", personId));
    return;
  }
  await mutate((l) => {
    l.proposal_votes = (l.proposal_votes ?? []).filter((v) => !(v.proposal_id === proposalId && v.person_id === personId));
    if (on) l.proposal_votes.push({ proposal_id: proposalId, person_id: personId, created_at: new Date().toISOString() });
  });
}

async function openProposalsOnly(chapterId: string): Promise<Omit<Proposal, "voter_ids">[]> {
  const db = serviceClient();
  if (db) {
    const data = must(
      await db
        .from("proposals")
        .select("id, title, author, cover_url, note, person_id, created_at, people!proposals_person_id_fkey(name, last_initial)")
        .eq("chapter_id", chapterId)
        .eq("status", "open")
        .order("created_at", { ascending: false }),
    ) as unknown as (Omit<ProposalRow, "chapter_id" | "status"> & { people: { name: string; last_initial: boolean | null } | null })[];
    return data.map((r) => ({
      id: r.id,
      title: r.title,
      author: r.author,
      cover_url: r.cover_url,
      note: r.note,
      by: r.people ? shownName(r.people.name, r.people.last_initial) : null,
      by_id: r.person_id,
      created_at: r.created_at,
    }));
  }
  const l = await loadLocal();
  return (l.proposals ?? [])
    .filter((p) => p.chapter_id === chapterId && p.status === "open")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => ({
      id: p.id,
      title: p.title,
      author: p.author,
      cover_url: p.cover_url,
      note: p.note,
      by: nameOf(l, p.person_id),
      by_id: p.person_id,
      created_at: p.created_at,
    }));
}

/** Adds a proposal and returns its id. */
export async function addProposal(p: Omit<ProposalRow, "id" | "status" | "created_at">): Promise<string> {
  const db = serviceClient();
  if (db) return (must(await db.from("proposals").insert(p).select("id").single()) as { id: string }).id;
  const id = randomUUID();
  await mutate((l) => {
    (l.proposals ??= []).push({ ...p, id, status: "open", created_at: new Date().toISOString() });
  });
  return id;
}

/** A book a member proposed in the past: withdrawn, removed or picked, newest first. */
export type PastProposal = { title: string; author: string | null; by: string | null; by_id: string | null; created_at: string };

/**
 * Everything the club's members have proposed before and is no longer on the open list. The club page's switch-up
 * picks draw from these first (Jordan, 12 Dec), before the site's book lists.
 */
export async function pastProposals(chapterId: string): Promise<PastProposal[]> {
  const db = serviceClient();
  if (db) {
    const data = must(
      await db
        .from("proposals")
        .select("title, author, person_id, created_at, people!proposals_person_id_fkey(name, last_initial)")
        .eq("chapter_id", chapterId)
        .neq("status", "open")
        .order("created_at", { ascending: false })
        .limit(500),
    ) as unknown as { title: string; author: string | null; person_id: string | null; created_at: string; people: { name: string; last_initial: boolean | null } | null }[];
    return data.map((r) => ({
      title: r.title,
      author: r.author,
      by: r.people ? shownName(r.people.name, r.people.last_initial) : null,
      by_id: r.person_id,
      created_at: r.created_at,
    }));
  }
  const l = await loadLocal();
  return (l.proposals ?? [])
    .filter((p) => p.chapter_id === chapterId && p.status !== "open")
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((p) => ({ title: p.title, author: p.author, by: nameOf(l, p.person_id), by_id: p.person_id, created_at: p.created_at }));
}

export async function getProposal(id: string) {
  const db = serviceClient();
  if (db)
    return must(await db.from("proposals").select("*").eq("id", id).maybeSingle()) as ProposalRow | null;
  return (await loadLocal()).proposals?.find((p) => p.id === id) ?? null;
}

export async function setProposalStatus(id: string, status: "picked" | "removed") {
  const db = serviceClient();
  if (db) {
    must(await db.from("proposals").update({ status }).eq("id", id));
    return;
  }
  await mutate((l) => {
    const p = l.proposals?.find((x) => x.id === id);
    if (p) p.status = status;
  });
}

export async function countOpenProposalsBy(chapterId: string, personId: string) {
  return (await openProposals(chapterId)).filter((p) => p.by_id === personId).length;
}

// ---------- Password reset ----------

const RESET_MINUTES = 60;

export async function personByEmail(email: string): Promise<Person | null> {
  const db = serviceClient();
  if (db) return must(await db.from("people").select("id, email, name").eq("email", email).maybeSingle()) as Person | null;
  const p = (await loadLocal()).people?.find((x) => x.email === email);
  return p ? { id: p.id, email: p.email, name: p.name } : null;
}

/** Recent reset requests for a person (to stop a flood of emails). */
export async function recentResets(personId: string): Promise<number> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const db = serviceClient();
  if (db) {
    const { count } = await db.from("password_resets").select("token_hash", { count: "exact", head: true }).eq("person_id", personId).gte("created_at", since);
    return count ?? 0;
  }
  return ((await loadLocal()).password_resets ?? []).filter((r) => r.person_id === personId && r.created_at >= since).length;
}

/** A one-time reset token, valid for an hour. Only its hash is stored. */
export async function createReset(personId: string): Promise<string> {
  const token = randomBytes(24).toString("base64url");
  const row = { token_hash: sha(token), person_id: personId, expires_at: new Date(Date.now() + RESET_MINUTES * 60e3).toISOString() };
  const db = serviceClient();
  if (db) must(await db.from("password_resets").insert(row));
  else
    await mutate((l) => {
      (l.password_resets ??= []).push({ ...row, used_at: null, created_at: new Date().toISOString() });
    });
  return token;
}

/** Sets a new password if the token is valid and unused. Returns the person, or null. */
export async function redeemReset(token: string, password: string): Promise<Person | null> {
  if (!token || token.length > 100) return null;
  const h = sha(token);
  const now = new Date().toISOString();
  const db = serviceClient();
  if (db) {
    const r = must(await db.from("password_resets").select("person_id, expires_at, used_at").eq("token_hash", h).maybeSingle()) as {
      person_id: string;
      expires_at: string;
      used_at: string | null;
    } | null;
    if (!r || r.used_at || r.expires_at < now) return null;
    // Mark used first, so the same link can't be raced twice.
    const { data: claimed } = await db.from("password_resets").update({ used_at: now }).eq("token_hash", h).is("used_at", null).select("token_hash");
    if (!claimed?.length) return null;
    const { error } = await freshAuthClient()!.auth.admin.updateUserById(r.person_id, { password });
    if (error) throw new Error(error.message);
    await db.from("sessions").delete().eq("person_id", r.person_id); // sign out everywhere else
    return must(await db.from("people").select("id, email, name").eq("id", r.person_id).maybeSingle()) as Person | null;
  }
  const id = await mutate((l) => {
    const r = l.password_resets?.find((x) => x.token_hash === h);
    if (!r || r.used_at || r.expires_at < now) return;
    r.used_at = now;
    const p = l.people?.find((x) => x.id === r.person_id);
    if (!p) return;
    p.password_hash = hashPassword(password);
    l.sessions = (l.sessions ?? []).filter((s) => s.person_id !== p.id);
    return p.id;
  });
  if (!id) return null;
  const p = (await loadLocal()).people?.find((x) => x.id === id);
  return p ? { id: p.id, email: p.email, name: p.name } : null;
}

// ---------- Email preferences ----------

export async function remindersOn(personId: string): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const { data } = await db.from("people").select("email_reminders").eq("id", personId).maybeSingle();
    return (data as { email_reminders?: boolean } | null)?.email_reminders !== false;
  }
  return (await loadLocal()).people?.find((p) => p.id === personId)?.email_reminders !== false;
}

export async function setRemindersOn(personId: string, on: boolean) {
  const db = serviceClient();
  if (db) {
    must(await db.from("people").update({ email_reminders: on }).eq("id", personId));
    return;
  }
  await mutate((l) => {
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.email_reminders = on;
  });
}

/** Show only the first name and last initial to the rest of their clubs (lib/names). */
export async function lastInitialOn(personId: string): Promise<boolean> {
  const db = serviceClient();
  if (db) {
    const { data } = await db.from("people").select("last_initial").eq("id", personId).maybeSingle();
    return (data as { last_initial?: boolean } | null)?.last_initial === true;
  }
  return (await loadLocal()).people?.find((p) => p.id === personId)?.last_initial === true;
}

export async function setLastInitialOn(personId: string, on: boolean) {
  const db = serviceClient();
  if (db) {
    must(await db.from("people").update({ last_initial: on }).eq("id", personId));
    return;
  }
  await mutate((l) => {
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.last_initial = on;
  });
}

// ---------- Your account ----------

export async function setName(personId: string, name: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("people").update({ name }).eq("id", personId));
    return;
  }
  await mutate((l) => {
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.name = name;
  });
}

/** Changes the sign-in email. "exists" when another account already uses it. */
export async function setEmail(personId: string, email: string): Promise<"ok" | "exists"> {
  const other = await personByEmail(email);
  if (other && other.id !== personId) return "exists";
  const db = serviceClient();
  if (db) {
    const { error } = await freshAuthClient()!.auth.admin.updateUserById(personId, { email, email_confirm: true });
    if (error) {
      if (/already|registered|exists/i.test(error.message)) return "exists";
      throw new Error(error.message);
    }
    must(await db.from("people").update({ email }).eq("id", personId));
    return "ok";
  }
  const r = await mutate((l) => {
    if (l.people?.some((x) => x.email === email && x.id !== personId)) return "exists";
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.email = email;
    return "ok";
  });
  return r === "exists" ? "exists" : "ok";
}

/** Sets a new password and signs the person out everywhere (the caller starts a fresh session here). */
export async function setPassword(personId: string, password: string) {
  const db = serviceClient();
  if (db) {
    const { error } = await freshAuthClient()!.auth.admin.updateUserById(personId, { password });
    if (error) throw new Error(error.message);
    await db.from("sessions").delete().eq("person_id", personId);
    return;
  }
  await mutate((l) => {
    const p = l.people?.find((x) => x.id === personId);
    if (p) p.password_hash = hashPassword(password);
    l.sessions = (l.sessions ?? []).filter((s) => s.person_id !== personId);
  });
}

/**
 * Deletes the account and everything tied to it: memberships, RSVPs, reviews, attendance, votes, email settings,
 * connected apps. Things the person made for others stay without their name (the database sets those links to
 * null): questions they asked, books they proposed, emails they sent to a club, read-a-thons they organized.
 * Clubs and read-a-thons are run from their organizer links, so they keep working.
 */
export async function deleteAccount(personId: string) {
  const db = serviceClient();
  if (db) {
    must(await db.from("people").delete().eq("id", personId)); // cascades and set-nulls (see the migrations)
    const { error } = await freshAuthClient()!.auth.admin.deleteUser(personId);
    if (error && !/not.?found/i.test(error.message)) throw new Error(error.message);
    return;
  }
  // Local development store: the same cascade by hand.
  const SET_NULL = new Set(["proposals", "meeting_questions"]);
  await mutate((l) => {
    const rec = l as unknown as Record<string, unknown>;
    for (const [table, rows] of Object.entries(rec)) {
      if (!Array.isArray(rows)) continue;
      if (table === "people") {
        rec[table] = rows.filter((r) => (r as { id?: string }).id !== personId);
        continue;
      }
      const kept = [];
      for (const r of rows as Record<string, unknown>[]) {
        if (r === null || typeof r !== "object") {
          kept.push(r);
          continue;
        }
        const mine = r.person_id === personId || r.owner_id === personId || r.to_person === personId;
        if (mine && !SET_NULL.has(table)) continue;
        for (const k of ["person_id", "sender_id", "host_id", "organizer_id", "auto_sender_id", "proposer_id"]) if (r[k] === personId) r[k] = null;
        kept.push(r);
      }
      rec[table] = kept;
    }
  });
}
