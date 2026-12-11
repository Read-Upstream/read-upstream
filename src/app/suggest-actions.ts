"use server";

import { after } from "next/server";
import { headers } from "next/headers";
import { createHash } from "crypto";
import { bookBySlug } from "@/lib/books";
import { currentPerson } from "@/lib/members";
import { addSuggestion, editorEmails } from "@/lib/suggestions";
import { emailOn, sendEmail, simpleHtml } from "@/lib/email";
import { SITE } from "@/lib/site";
import { FEEDBACK_SECTIONS, SUGGEST_SECTIONS } from "@/lib/suggest-sections";

export type SuggestState = { status: "idle" | "ok" | "error"; message: string };


const clean = (v: unknown, len: number) => String(v ?? "").trim().replace(/[ \t]+/g, " ").slice(0, len);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Feedback from the Feedback tab on any page (src/components/Feedback.tsx). On a book page it is a suggested
 * change to that book, as before; anywhere else it is about the site, with the page it came from.
 * No account needed; signed-in readers are linked to their account.
 */
export async function suggestChange(_prev: SuggestState, form: FormData): Promise<SuggestState> {
  if (clean(form.get("website"), 200)) return { status: "ok", message: "Thanks. We'll take a look." };
  const slug = clean(form.get("slug"), 200) || null;
  const book = slug ? bookBySlug(slug) : null;
  const title = slug ? book?.t ?? (clean(form.get("title"), 300) || null) : null;
  const path = clean(form.get("path"), 300).replace(/[?#].*$/, "") || null;
  if (slug ? !title : !path?.startsWith("/")) return { status: "error", message: "Something went wrong. Please reload the page and try again." };
  const section = clean(form.get("section"), 60);
  const sections: readonly string[] = slug ? SUGGEST_SECTIONS : FEEDBACK_SECTIONS;
  if (!sections.includes(section)) return { status: "error", message: slug ? "Choose which part of the page to change." : "Choose what it's about." };
  const body = String(form.get("body") ?? "").trim().slice(0, 2000);
  if (body.length < 5) return { status: "error", message: slug ? "Tell us what should change." : "Tell us a little more." };
  const name = clean(form.get("name"), 80) || null;
  const email = clean(form.get("email"), 254).toLowerCase() || null;
  if (email && !EMAIL.test(email)) return { status: "error", message: "Please check your email address, or leave it blank." };

  const me = await currentPerson().catch(() => null);
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const ip_hash = createHash("sha256").update(ip + "read-upstream").digest("hex").slice(0, 32);

  try {
    const r = await addSuggestion({ book_slug: slug, book_title: title, ...(slug ? {} : { page_path: path }), section, body, name: name ?? me?.name ?? null, email: email ?? me?.email ?? null, person_id: me?.id ?? null, ip_hash });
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
    const url = `${SITE.url}${slug ? `/books/${slug}` : path}`;
    const lines = [slug ? `${from} suggested a change to ${title} (${section}):` : `${from} sent feedback from ${path} (${section}):`, body, reply ? `Reply to: ${reply}` : "No email left."];
    const subject = slug ? `Suggestion for ${title}` : `Feedback: ${section}`;
    for (const addr of to)
      await sendEmail({ to: addr, subject, text: `${lines.join("\n\n")}\n\n${url}`, html: simpleHtml(lines, { label: "Open the page", url }) });
  });

  return {
    status: "ok",
    message: slug
      ? "Thanks. An editor will read it, and if the fix goes in, the page's changelog will credit you by name if you gave one."
      : "Thanks. We read every one, and we'll reply if you left an email.",
  };
}
