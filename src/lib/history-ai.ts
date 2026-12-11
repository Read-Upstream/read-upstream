import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/**
 * Reading a club's messy old list with Claude (Jordan, 11 Dec: "If it needs AI, let's build that in. It's worth
 * that to me."). An organizer pastes whatever they have, such as a spreadsheet, a Goodreads shelf or an old email
 * thread, and this returns one row per book with the month and year they read it, when the paste says.
 *
 * Off until ANTHROPIC_API_KEY is set in Vercel. Without it, or if the call fails, the caller falls back to the
 * rule-based reader in history.ts, so the paste box always works.
 */

export type AiRow = { title: string; author: string | null; month: number | null; year: number | null };

const MODEL = "claude-opus-5-5";
/** Long enough for a club's whole history in one paste; the box itself caps the text. */
const MAX_INPUT = 60000;

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const SCHEMA = {
  type: "object",
  properties: {
    books: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          author: { type: ["string", "null"] },
          month: { type: ["integer", "null"] },
          year: { type: ["integer", "null"] },
        },
        required: ["title", "author", "month", "year"],
        additionalProperties: false,
      },
    },
  },
  required: ["books"],
  additionalProperties: false,
} as const;

const SYSTEM = `You read a book club's record of the books it has read, pasted by the club's organizer. It may be a spreadsheet, a Goodreads export or shelf, a numbered list, notes, or an email thread with chatter around the titles.

Return every book the club read together, one entry each, in the order they appear in the paste.
- title: the book's usual published title, with spelling and capitalization fixed. Drop series notes, edition notes and "by ...".
- author: the author's full name as usually published, or null if you are not confident which book it is.
- month (1-12) and year: when the club read or met about it, only if the paste says so. A full date gives its month and year. A year alone gives month null. Never guess a date the paste does not give, and never use a publication year as the reading date.
- Leave out lines that are not books the club read: headings, totals, ratings on their own, chat, books only suggested or voted down.
- If one meeting covered two books, return two entries with the same month and year.`;

export async function aiReadHistory(text: string): Promise<AiRow[] | null> {
  if (!aiEnabled()) return null;
  const paste = text.slice(0, MAX_INPUT).trim();
  if (!paste) return [];
  try {
    const client = new Anthropic({ timeout: 90_000, maxRetries: 1 });
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 32000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
      system: SYSTEM,
      messages: [{ role: "user", content: `<paste>\n${paste}\n</paste>` }],
    });
    if (res.stop_reason !== "end_turn") return null;
    const block = res.content.find((b) => b.type === "text");
    if (!block || block.type !== "text") return null;
    const data = JSON.parse(block.text) as { books?: AiRow[] };
    if (!Array.isArray(data.books)) return null;
    return data.books
      .map((b) => ({
        title: String(b.title ?? "").trim().slice(0, 200),
        author: b.author ? String(b.author).trim().slice(0, 120) || null : null,
        month: Number.isInteger(b.month) && b.month! >= 1 && b.month! <= 12 ? b.month : null,
        year: Number.isInteger(b.year) && b.year! >= 1900 && b.year! <= 2100 ? b.year : null,
      }))
      .filter((b) => b.title);
  } catch (e) {
    console.error("aiReadHistory", e instanceof Anthropic.APIError ? `${e.status} ${e.message}` : e);
    return null;
  }
}
