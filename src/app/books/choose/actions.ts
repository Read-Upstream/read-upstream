"use server";

import { createHash, randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { bookBySlug } from "@/lib/books";
import { castVote, createPoll, getPoll } from "@/lib/book-polls";

async function ipHash() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  return createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);
}

export type ChooseState = { error: string } | null;

export async function startPoll(_prev: ChooseState, form: FormData): Promise<ChooseState> {
  const slugs = [...new Set(form.getAll("slug").map(String))].filter((s) => bookBySlug(s)).slice(0, 4);
  if (slugs.length < 2) return { error: "Pick at least two books." };
  const title = String(form.get("title") ?? "").trim().slice(0, 80) || null;
  const id = await createPoll(slugs, title, await ipHash());
  if (id === "rate_limited") return { error: "That’s a lot of votes for one day. Try again tomorrow." };
  redirect(`/books/choose/${id}?new=1`);
}

const VOTER = "ru_voter";

export async function vote(form: FormData) {
  const id = String(form.get("poll") ?? "");
  const slug = String(form.get("slug") ?? "");
  const p = await getPoll(id);
  if (!p || !p.poll.slugs.includes(slug)) return;
  const jar = await cookies();
  let voter = jar.get(VOTER)?.value;
  if (!voter || !/^[A-Za-z0-9_-]{8,64}$/.test(voter)) {
    voter = randomBytes(12).toString("base64url");
    jar.set(VOTER, voter, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365, secure: process.env.NODE_ENV === "production" });
  }
  await castVote(id, voter, slug);
  redirect(`/books/choose/${id}`);
}
