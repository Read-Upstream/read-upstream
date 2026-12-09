import "server-only";
import { BRAND } from "@/design/brand";

/**
 * Sends email through Resend (https://resend.com). Off until RESEND_API_KEY is set
 * in Vercel; until then sendEmail returns "off" and callers carry on without it.
 */

export const EMAIL_FROM = "Read Upstream <reminders@mail.readupstream.org>";

export function emailOn() {
  return Boolean(process.env.RESEND_API_KEY);
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Plain paragraphs and one button, in the site's colours. Text version is sent alongside. */
export function simpleHtml(paragraphs: string[], button?: { label: string; url: string }, footer?: string, safeHtml: string[] = []) {
  const style = `margin:0 0 14px;font:16px/1.5 Georgia,serif;color:${BRAND.ink}`;
  const p = paragraphs.map((t) => `<p style="${style}">${esc(t)}</p>`).join("") + safeHtml.map((h) => `<p style="${style}">${h}</p>`).join("");
  const b = button
    ? `<p style="margin:20px 0"><a href="${esc(button.url)}" style="display:inline-block;background:${BRAND.salmon};color:${BRAND.ink};font:600 16px/1 Arial,sans-serif;padding:14px 20px;border-radius:8px;text-decoration:none">${esc(button.label)}</a></p>`
    : "";
  const f = footer ? `<p style="margin:24px 0 0;font:13px/1.5 Arial,sans-serif;color:${BRAND.stream}">${esc(footer)}</p>` : "";
  return `<div style="background:${BRAND.paper};padding:24px"><div style="max-width:520px;margin:0 auto">${p}${b}${f}</div></div>`;
}

export async function sendEmail(m: { to: string; subject: string; text: string; html: string }): Promise<"sent" | "off" | "failed"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "off";
  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, html: m.html }),
    });
    if (!r.ok) {
      console.error("resend", r.status, (await r.text()).slice(0, 300));
      return "failed";
    }
    return "sent";
  } catch (e) {
    console.error("resend", e);
    return "failed";
  }
}

/** Many emails in one call (Resend batch, up to 100). Returns how many were accepted. */
export async function sendBatch(
  emails: { to: string; subject: string; text: string; html: string; from?: string; replyTo?: string; headers?: Record<string, string> }[],
): Promise<number | "off"> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return "off";
  let ok = 0;
  for (let i = 0; i < emails.length; i += 100) {
    const chunk = emails.slice(i, i + 100).map((m) => ({
      from: m.from ?? EMAIL_FROM,
      to: [m.to],
      subject: m.subject,
      text: m.text,
      html: m.html,
      ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      ...(m.headers ? { headers: m.headers } : {}),
    }));
    try {
      const r = await fetch(`${process.env.RESEND_API_URL ?? "https://api.resend.com"}/emails/batch`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify(chunk),
      });
      if (r.ok) ok += chunk.length;
      else console.error("resend batch", r.status, (await r.text()).slice(0, 300));
    } catch (e) {
      console.error("resend batch", e);
    }
  }
  return ok;
}

/** Plain text a person typed, as escaped HTML paragraph bodies (pass as simpleHtml safeHtml). */
export function textToHtml(text: string) {
  return text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => esc(p).replace(/\n/g, "<br>"));
}
