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
export function simpleHtml(paragraphs: string[], button?: { label: string; url: string }, footer?: string) {
  const p = paragraphs.map((t) => `<p style="margin:0 0 14px;font:16px/1.5 Georgia,serif;color:${BRAND.ink}">${esc(t)}</p>`).join("");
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
