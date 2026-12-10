"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { createHash } from "crypto";
import { bookBySlug } from "@/lib/books";
import { currentPerson } from "@/lib/members";
import { addSuggestion, editorEmails } from "@/lib/suggestions";
import { emailOn, sendEmail, simpleHtml } from "@/lib/email";
import { SITE } from "@/lib/site";
import { SUGGEST_SECTIONS } from "@/lib/suggest-sections";

export type SuggestState = { status: "idle" | "ok" | "error"; message: string };


const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/[ \t]+/g, " ").slice(0, len);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** A reader's suggested change to a book page. No account needed; signed-in readers are linked to their account. */
export async function suggestChange(_prev: SuggestState, form: FormData): Promise<SuggestState> {
  if (clean(form.get("website"), 200)) return { status: "ok", message: "Thanks. We'll take a look." };
  const slug = clean(form.get("slug"), 200);
  const book = bookBySlug(slug);
  const title = book?.t ?? clean(form.get("title"), 300);
  if (!slug || !title) return { status: "error", message: "Something went wrong. Please reload the page and try again." };
  const section = clean(form.get("section"), 60);
  if (!(SUGGEST_SECTIONS as readonly string[]).includes(section)) return { status: "error", message: "Choose which part of the page to change." };
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  if (body.length < 5) return { status: "error", message: "Tell us what should change." };
  const name = clean(form.get("name"), 80) || null;
  const email = clean(form.get("email"), 254).toLowerCase() || null;
  if (email && !EMAIL.test(email)) return { status: "error", message: "Please check your email address, or leave it blank." };

  const me = await currentPerson().catch(() => null);
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const ip_hash = createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);

  try {
    const r = await addSuggestion({ book_slug: slug, book_title: title, section, body, name: name ?? me?.name ?? null, email: email ?? me?.email ?? null, person_id: me?.id ?? null, ip_hash });
    if (r === "rate_limited") return { status: "error", message: "That's a lot of suggestions from here. Please try again in an hour." };
  } catch (e) {
    console.error("suggestion", e);
    return { status: "error", message: "We couldn't save that just now. Please try again." };
  }

  const from = name ?? me?.name ?? "A reader";
  const reply = email ?? me?.email ?? null;
  after(async () => {
    if (!emailOn()) return;
    const to = await editorEmails().catch(() => []);
    const url = `${SITE.url}/books/${slug}`;
    const lines = [`${from} suggested a change to ${title} (${section}):`, body, reply ? `Reply to: ${reply}` : "No email left."];
    for (const addr of to)
      await sendEmail({ to: addr, subject: `Suggestion for ${title}`, text: `${lines.join("\n\n")}\n\n${url}`, html: simpleHtml(lines, { label: "Open the book page", url }) });
  });

  return { status: "ok", message: "Thanks. An editor will read it, and if the fix goes in, the page's changelog will credit you by name if you gave one." };
}
