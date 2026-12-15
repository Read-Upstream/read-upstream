"use server";

import { after } from "next/server";
import { autoWelcome } from "@/lib/club-email";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createHash } from "crypto";
import { getChapter, rawChapter, updateClub } from "@/lib/db";
import { historyOf, savePastClaims, setRsvp, type PastClaim } from "@/lib/meetings";
import { trackMeeting } from "@/lib/connections";
import { isPast } from "@/lib/past-claims";
import { revalidatePath } from "next/cache";
import { nextSession, rsvpable, takesNewMembers } from "@/lib/clubs";
import { todayISO } from "@/lib/dates";
import { lookupBook } from "@/lib/covers";
import {
  addMember,
  addProposal,
  clubsOf,
  checkCredentials,
  countOpenProposalsBy,
  createAccount,
  currentPerson,
  endSession,
  getProposal,
  membersOf,
  removeMember,
  roleIn,
  setProposalStatus,
  setVote,
  startSession,
  personByEmail,
  recentResets,
  createReset,
  redeemReset,
  setRemindersOn,
  setLastInitialOn,
  setName,
  setEmail,
  setPassword,
  deleteAccount,
} from "@/lib/members";
import { emailOn, sendEmail, simpleHtml } from "@/lib/email";
import { SITE } from "@/lib/site";
import booksData from "@/data/books.json";

const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/\s+/g, " ").slice(0, len);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Only allow redirects back into this site. */
function safeNext(v: unknown) {
  const s = String(v ?? "");
  return s.startsWith("/") && !s.startsWith("//") ? s : "/me";
}

// Small in-memory brake on password guessing (per server instance).
const attempts = new Map<string, { n: number; until: number }>();
async function throttled(email: string) {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim();
  const k = createHash("sha256").update(ip + email).digest("hex");
  const now = Date.now();
  const a = attempts.get(k);
  if (a && a.until > now && a.n >= 8) return { k, blocked: true };
  return { k, blocked: false };
}
function fail(k: string) {
  const a = attempts.get(k);
  const until = Date.now() + 15 * 60 * 1000;
  attempts.set(k, { n: (a && a.until > Date.now() ? a.n : 0) + 1, until });
}

export type AuthState = { status: "idle" | "error" | "ok"; message: string; field?: string; next?: string };

export async function signUp(_prev: AuthState, form: FormData): Promise<AuthState> {
  const name = clean(form.get("name"), 80);
  const email = clean(form.get("email"), 254).toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  if (clean(form.get("website"), 50)) return { status: "error", message: "Something went wrong." };
  if (name.length < 1) return { status: "error", field: "name", message: "Add your name. Members of your club will see it." };
  if (!EMAIL.test(email)) return { status: "error", field: "email", message: "Please check your email address." };
  if (password.length < 8) return { status: "error", field: "password", message: "Use at least 8 characters." };
  if (password.length > 200) return { status: "error", field: "password", message: "That password is too long." };
  if (form.get("adult") !== "yes")
    return { status: "error", field: "adult", message: "Accounts are for grown-ups. Kids join through a parent." };
  try {
    const p = await createAccount(name, email, password);
    if (p === "exists") return { status: "error", field: "email", message: "There's already an account with that email. Sign in instead." };
    await startSession(p.id);
    // A short "you're signed up" email (Jordan, 15 Dec). Nothing checks the address at sign-up, so this is how someone
    // finds out they mistyped it while they can still fix it on My Account, before they need a password reset.
    after(() => sendWelcome(p.name, p.email).catch((err) => console.error("welcome", err)));
  } catch (e) {
    console.error("signUp", e);
    return { status: "error", message: "We couldn't create your account just now. Please try again." };
  }
  return { status: "ok", message: "", next };
}

async function sendWelcome(name: string, email: string) {
  if (!emailOn()) return;
  const url = `${SITE.url}/me`;
  await sendEmail({
    to: email,
    subject: "You’re signed up for Read Upstream",
    text: `Hi ${name},\n\nYour Read Upstream account is ready. You'll find your book clubs, meetings and the books you've read here:\n${url}\n\nThis is the address we'll use if you ever need to reset your password, so it's worth keeping.\n\nIf you didn't sign up, you can ignore this email.`,
    html: simpleHtml(
      [`Hi ${name},`, "Your Read Upstream account is ready. Your book clubs, meetings and the books you've read are all in one place.", "This is the address we'll use if you ever need to reset your password, so it's worth keeping."],
      { label: "Open your clubs", url },
      "If you didn't sign up, you can ignore this email.",
    ),
  });
}

export async function signIn(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = clean(form.get("email"), 254).toLowerCase();
  const password = String(form.get("password") ?? "");
  const next = safeNext(form.get("next"));
  const t = await throttled(email);
  if (t.blocked) return { status: "error", message: "Too many tries. Please wait 15 minutes and try again." };
  try {
    const p = await checkCredentials(email, password);
    if (!p) {
      fail(t.k);
      return { status: "error", message: "That email and password don't match." };
    }
    await startSession(p.id);
  } catch (e) {
    console.error("signIn", e);
    return { status: "error", message: "We couldn't sign you in just now. Please try again." };
  }
  return { status: "ok", message: "", next };
}

export async function signOut() {
  await endSession();
}

/** For the phone menu: who is signed in, and whether they organize a club (the Dashboard tab). */
export async function accountMenu(): Promise<{ name: string; organizer: boolean } | null> {
  const me = await currentPerson();
  if (!me) return null;
  const clubs = await clubsOf(me.id);
  return { name: me.name, organizer: clubs.some((c) => c.role === "organizer") };
}

// ---------- Joining ----------

export async function joinClub(slug: string, code: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Sign in first." };
  const c = await rawChapter(slug);
  if (!c || !c.invite_code || c.invite_code !== String(code).trim())
    return { ok: false, error: "This invite link has expired. Ask for a new one." };
  const wasMember = await roleIn(c.id, me.id);
  await addMember(c.id, me.id, "member");
  if (!wasMember) after(() => autoWelcome(c.slug, me.id).catch((e) => console.error("autoWelcome", e)));
  return { ok: true };
}

/**
 * Join and RSVP (Jordan, 12 Dec): for a club taking new members, no invite link needed. Joins the club and says
 * "I'm coming" to its next session, so the visitor who followed the announcement ends up both in the club and on
 * that session's list.
 */
export async function joinAndRsvp(slug: string): Promise<{ ok: true; number: number | null } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Sign in first." };
  const c = await getChapter(slug);
  if (!c || !takesNewMembers(c)) return { ok: false, error: "This club isn't taking new members right now. Ask a member for an invite link." };
  const wasMember = await roleIn(c.id, me.id);
  if (!wasMember) await addMember(c.id, me.id, "member");
  const next = nextSession(c.meetings, todayISO());
  // A session whose day is still pending takes no RSVPs yet: they join the club, and RSVP once the day is set.
  if (next && rsvpable(next)) await setRsvp(next.id, me.id, "yes", 0);
  if (!wasMember) after(() => autoWelcome(c.slug, me.id).catch((e) => console.error("autoWelcome", e)));
  return { ok: true, number: next?.number ?? null };
}

// ---------- Proposals (member side) ----------

type BookRow = { t: string; a: string; c?: number };
const byTitle = new Map((booksData.books as BookRow[]).map((b) => [b.t.toLowerCase(), b]));

export async function proposeBook(
  slug: string,
  input: { title: string; author?: string; note?: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Sign in to propose a book." };
  const c = await rawChapter(slug);
  if (!c || !(await roleIn(c.id, me.id))) return { ok: false, error: "Only members can propose books." };
  const title = clean(input.title, 200);
  if (!title) return { ok: false, error: "Choose a book." };
  // Each member has at most the organizer's "Open proposals per member" on the list at a time (Jordan, 12 Dec):
  // to propose another, they withdraw one of theirs first. A cap lowered later holds too: no new ones until under it.
  const cap = c.proposal_cap === undefined ? 5 : c.proposal_cap;
  if (cap != null && (await countOpenProposalsBy(c.id, me.id)) >= cap) return { ok: false, error: atCapMessage(cap) };
  let author = clean(input.author, 120) || null;
  let cover_url: string | null = null;
  const known = byTitle.get(title.toLowerCase());
  if (known) {
    author = known.a || author;
    cover_url = known.c ? `https://covers.openlibrary.org/b/id/${known.c}-M.jpg` : null;
  } else {
    const found = await lookupBook(author ? `${title} ${author}` : title);
    author = author ?? found.author;
    cover_url = found.cover_url;
  }
  const id = await addProposal({ chapter_id: c.id, person_id: me.id, title, author, cover_url, note: clean(input.note, 280) || null });
  // Two proposals sent at once (two tabs, a double tap) could both pass the check above; count again and take this
  // one back if it went over, so the cap holds strictly.
  if (cap != null && (await countOpenProposalsBy(c.id, me.id)) > cap) {
    await setProposalStatus(id, "removed");
    return { ok: false, error: atCapMessage(cap) };
  }
  return { ok: true };
}

function atCapMessage(cap: number) {
  return cap === 1
    ? "You already have a book proposed, the most this club allows. Withdraw it on the club page to propose a different one."
    : `You already have ${cap} books proposed, the most this club allows. Withdraw one of yours on the club page to propose another.`;
}

/** The clubs the signed-in reader belongs to, for the "Propose this" button on book pages. Empty when signed out. */
export async function myClubsForProposing(): Promise<{ slug: string; name: string }[]> {
  const me = await currentPerson();
  if (!me) return [];
  return (await clubsOf(me.id)).map((c) => ({ slug: c.slug, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function withdrawProposal(slug: string, id: string): Promise<{ ok: boolean }> {
  const me = await currentPerson();
  const c = await rawChapter(slug);
  const p = await getProposal(id);
  if (!me || !c || !p || p.chapter_id !== c.id) return { ok: false };
  const role = await roleIn(c.id, me.id);
  if (p.person_id !== me.id && role !== "organizer") return { ok: false };
  await setProposalStatus(id, "removed");
  return { ok: true };
}

/** Vote for a proposed book (clubs that vote), or take the vote back. */
export async function voteProposal(slug: string, id: string, on: boolean): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Please sign in first." };
  const c = await rawChapter(slug);
  const p = await getProposal(id);
  if (!c || !p || p.chapter_id !== c.id || p.status !== "open") return { ok: false, error: "That book isn't on the list anymore." };
  if (c.book_picking !== "vote") return { ok: false, error: "This club's organizer picks the books." };
  if (!(await roleIn(c.id, me.id))) return { ok: false, error: "Only members can vote." };
  await setVote(id, me.id, Boolean(on));
  return { ok: true };
}

/**
 * Leave a club (Jordan, 12 Dec: handing a club to someone else). Anyone can leave, except the last organizer: a club
 * always keeps one, so they make someone else an organizer first. An organizer leaving also retires the club's old
 * organizer link, so it can't bring them back by accident.
 */
export async function leaveClub(slug: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Please sign in first." };
  const c = await rawChapter(slug);
  if (!c) return { ok: false, error: "That club isn't here anymore." };
  const role = await roleIn(c.id, me.id);
  if (!role) return { ok: true };
  if (role === "organizer") {
    const organizers = (await membersOf(c.id)).filter((m) => m.role === "organizer").length;
    if (organizers <= 1)
      return { ok: false, error: "You're the only organizer. In Edit club, make another member an organizer first, then leave." };
    await updateClub(c.id, { organizer_key_hash: null });
  }
  await removeMember(c.id, me.id);
  return { ok: true };
}

/**
 * "Your past meetings" (Jordan, 12 Dec): a member says, in one go, which of the club's past meetings they came to,
 * which books they read, and how they rated them. Only their own record changes.
 */
export async function claimPastMeetings(
  slug: string,
  rows: { number: number; came: boolean; finished: boolean; stars: number | null }[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  const me = await currentPerson();
  if (!me) return { ok: false, error: "Please sign in first." };
  const c = await getChapter(slug);
  if (!c) return { ok: false, error: "That club isn't here anymore." };
  if (!(await roleIn(c.id, me.id))) return { ok: false, error: "Join the club first." };
  const today = todayISO();
  const byNumber = new Map(c.meetings.filter((m) => isPast(m, today)).map((m) => [m.number, m]));
  const claims: PastClaim[] = [];
  for (const r of Array.isArray(rows) ? rows.slice(0, 1000) : []) {
    const m = byNumber.get(Number(r?.number));
    if (!m) continue;
    const finished = Boolean(r.finished);
    const raw = Number(r.stars);
    const stars = finished && raw >= 1 && raw <= 5 ? Math.round(raw * 2) / 2 : null;
    claims.push({ meeting_id: m.id, came: Boolean(r.came), finished, stars });
  }
  // Only what changed, so connected apps hear about each change once, not about every past meeting on every save.
  const before = await historyOf(me.id);
  const changed = claims.filter((k) => {
    const h = before[k.meeting_id];
    return Boolean(h?.attended) !== k.came || Boolean(h?.finished) !== k.finished || (k.finished && Number(h?.stars ?? 0) !== Number(k.stars ?? 0));
  });
  await savePastClaims(me.id, changed);
  after(async () => {
    for (const k of changed) {
      const h = before[k.meeting_id];
      if (Boolean(h?.attended) !== k.came) await trackMeeting(me.id, slug, k.meeting_id, "meeting.attended", { attended: k.came });
      if (Boolean(h?.finished) !== k.finished || (k.finished && Number(h?.stars ?? 0) !== Number(k.stars ?? 0)))
        await trackMeeting(me.id, slug, k.meeting_id, "book.finished", { finished: k.finished, stars: k.stars ?? undefined });
    }
  });
  revalidatePath(`/c/${slug}`);
  return { ok: true };
}

// ---------- Password reset ----------

export async function requestReset(email: string): Promise<{ ok: true; message: string } | { ok: false; error: string }> {
  const e = clean(email, 254).toLowerCase();
  if (!EMAIL.test(e)) return { ok: false, error: "Please check your email address." };
  if (!emailOn()) return { ok: false, error: "Password reset by email isn't switched on yet. Please try again soon." };
  const sent = { ok: true as const, message: "If there's an account with that email, a reset link is on its way. It works for an hour." };
  const t = await throttled("reset:" + e);
  if (t.blocked) return sent;
  fail(t.k);
  try {
    const p = await personByEmail(e);
    if (!p || (await recentResets(p.id)) >= 3) return sent; // same answer either way
    const token = await createReset(p.id);
    const url = `${SITE.url}/reset?t=${encodeURIComponent(token)}`;
    await sendEmail({
      to: p.email,
      subject: "Reset your Read Upstream password",
      text: `Hi ${p.name},\n\nUse this link to choose a new password. It works for an hour, once:\n${url}\n\nIf you didn't ask for this, you can ignore this email.`,
      html: simpleHtml(
        [`Hi ${p.name},`, "Use the button to choose a new password. It works for an hour, once."],
        { label: "Choose a new password", url },
        "If you didn't ask for this, you can ignore this email. Your password stays the same.",
      ),
    });
  } catch (err) {
    console.error("requestReset", err);
  }
  return sent;
}

export async function resetPassword(token: string, password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  if (password.length < 8) return { ok: false, error: "Use at least 8 characters." };
  if (password.length > 200) return { ok: false, error: "That password is too long." };
  try {
    const p = await redeemReset(String(token ?? ""), password);
    if (!p) return { ok: false, error: "This link has expired or was already used. Ask for a new one." };
    await startSession(p.id);
  } catch (e) {
    console.error("resetPassword", e);
    return { ok: false, error: "We couldn't change your password just now. Please try again." };
  }
  return { ok: true };
}

export async function setReminders(on: boolean): Promise<{ ok: boolean }> {
  const me = await currentPerson();
  if (!me) return { ok: false };
  await setRemindersOn(me.id, Boolean(on));
  return { ok: true };
}

/** How your name shows to your clubs: as typed, or first name and last initial. A setting, so it saves on change. */
export async function setLastInitial(on: boolean): Promise<{ ok: boolean }> {
  const me = await currentPerson();
  if (!me) return { ok: false };
  await setLastInitialOn(me.id, Boolean(on));
  // Club pages are dynamic; My Account shows the new name on its next load.
  return { ok: true };
}

// ---------- Your account (/me) ----------

export type AccountState = { status: "idle" | "error" | "ok"; message: string; field?: string };

/** Name, email and password in one Edit view. Changing the email or password needs the current password. */
export async function saveAccount(_prev: AccountState, form: FormData): Promise<AccountState> {
  const me = await currentPerson();
  if (!me) return { status: "error", message: "Please sign in again." };
  const name = clean(form.get("name"), 80);
  const email = clean(form.get("email"), 254).toLowerCase();
  const password = String(form.get("password") ?? "");
  const current = String(form.get("current") ?? "");
  if (name.length < 1) return { status: "error", field: "name", message: "Add your name. Members of your club will see it." };
  if (!EMAIL.test(email)) return { status: "error", field: "email", message: "Please check your email address." };
  if (password && password.length < 8) return { status: "error", field: "password", message: "Use at least 8 characters." };
  if (password.length > 200) return { status: "error", field: "password", message: "That password is too long." };
  const emailChanged = email !== me.email;
  if (emailChanged || password) {
    const t = await throttled(me.email);
    if (t.blocked) return { status: "error", message: "Too many tries. Please wait 15 minutes and try again." };
    if (!current || !(await checkCredentials(me.email, current))) {
      fail(t.k);
      return { status: "error", field: "current", message: "That isn't your current password." };
    }
  }
  try {
    if (name !== me.name) await setName(me.id, name);
    if (emailChanged && (await setEmail(me.id, email)) === "exists")
      return { status: "error", field: "email", message: "Another account already uses that email." };
    if (password) {
      await setPassword(me.id, password);
      await startSession(me.id); // signed out everywhere else, still signed in here
    }
  } catch (e) {
    console.error("saveAccount", e);
    return { status: "error", message: "We couldn't save that just now. Please try again." };
  }
  return { status: "ok", message: "" };
}

/** Deletes the signed-in person's account for good, after they confirm with their password. */
export async function deleteMyAccount(_prev: AccountState, form: FormData): Promise<AccountState> {
  const me = await currentPerson();
  if (!me) return { status: "error", message: "Please sign in again." };
  if (form.get("confirm") !== "yes") return { status: "error", field: "confirm", message: "Tick the box to confirm." };
  const t = await throttled(me.email);
  if (t.blocked) return { status: "error", message: "Too many tries. Please wait 15 minutes and try again." };
  if (!(await checkCredentials(me.email, String(form.get("current") ?? "")))) {
    fail(t.k);
    return { status: "error", field: "current", message: "That isn't your current password." };
  }
  try {
    await endSession();
    await deleteAccount(me.id);
  } catch (e) {
    console.error("deleteMyAccount", e);
    return { status: "error", message: "We couldn't delete your account just now. Please try again, or email us." };
  }
  redirect("/");
}
