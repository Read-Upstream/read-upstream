import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { BRAND } from "@/design/brand";
import { SITE } from "@/lib/site";

/**
 * Share images: the picture that shows when someone pastes a readupstream.org link into iMessage, WhatsApp,
 * Facebook, X, LinkedIn, Slack or Discord. One design for every page (ink background, paper type, the salmon
 * mark), 1200 × 630, the size every one of those apps crops well. Each page's `opengraph-image.tsx` passes
 * its own words and, where it has one, a book cover.
 *
 * Privacy: these pictures are public, like the page's title. They never carry a meeting's address or venue. A club
 * shows at most its city and the month of its next meeting (as on its public page); the day and time appear only on
 * the picture for a meeting link a member shared (src/lib/meeting-share.ts).
 */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_TYPE = "image/png";

const FONT_DIR = join(process.cwd(), "src/assets/og-fonts");
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 600; style: "normal" }[]> | null = null;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(join(FONT_DIR, "Newsreader-Medium.ttf")).then((data) => ({ name: "Newsreader", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(FONT_DIR, "Inter-Medium.ttf")).then((data) => ({ name: "Inter", data, weight: 500 as const, style: "normal" as const })),
    readFile(join(FONT_DIR, "Inter-SemiBold.ttf")).then((data) => ({ name: "Inter", data, weight: 600 as const, style: "normal" as const })),
  ]);
  return fonts;
}

/**
 * A cover, fetched ahead so a slow or missing picture can't break the share image: a data URL, or null
 * (the card then lays out without it). Relative paths are the site's own files under public/.
 */
export async function coverData(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    if (!/^https?:\/\//.test(url)) {
      const path = join(process.cwd(), "public", url.split("?")[0]);
      const buf = await readFile(path);
      const type = /\.png$/i.test(path) ? "image/png" : /\.jpe?g$/i.test(path) ? "image/jpeg" : null;
      return type ? `data:${type};base64,${buf.toString("base64")}` : null;
    }
    const res = await fetch(url, { signal: AbortSignal.timeout(4000), redirect: "follow" });
    if (!res.ok) return null;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    // Satori draws JPEG and PNG; Open Library answers a missing cover with a tiny placeholder.
    if (type !== "image/jpeg" && type !== "image/png") return null;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2000) return null;
    return `data:${type};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/** The Read Upstream mark, as on the site header (src/components/Mark.tsx). */
function MarkSvg({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size}>
      <path d="M32 20 C24 15 15 14.5 7 17 V44 C15 41.5 24 42 32 47 C40 42 49 41.5 57 44 V17 C49 14.5 40 15 32 20 Z" fill={BRAND.paper} />
      <path d="M32 20 V46" stroke={BRAND.ink} strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(4 12)">
        <path d="M9 13 C11 9.5 15.5 7.6 21.5 7.2 C28.5 6.8 36 8.3 41.5 11.5 L50 6.5 L48 13 L50 19 L41.5 15.5 C36 18.5 28.5 19.6 21.5 19.1 C15.5 18.7 11 16.6 9 13 Z" fill={BRAND.salmon} />
        <circle cx="14.6" cy="12.3" r="1.5" fill={BRAND.paper} />
      </g>
      <g fill="none" stroke={BRAND.stream} strokeWidth="2.4" strokeLinecap="round">
        <path d="M11 35 C16 32.5 21 37.5 27 35" />
        <path d="M37 35 C42 32.5 47 37.5 53 35" />
      </g>
      <path d="M8 53 C15 50 22 56 32 53 S49 50 56 53" fill="none" stroke={BRAND.paper} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** The engraved current behind every card, with one salmon swimming against it (as in the homepage hero). */
function CurrentSvg() {
  const rows = Array.from({ length: 13 }, (_, i) => i);
  return (
    <svg viewBox="0 0 1200 630" width={1200} height={630} style={{ position: "absolute", left: 0, top: 0 }}>
      <g fill="none" stroke={BRAND.stream} strokeWidth="1.6" strokeLinecap="round">
        {rows.map((i) => {
          const y = 40 + i * 48;
          const a = 7 + (i % 3) * 3;
          const off = (i * 53) % 160;
          return (
            <path
              key={i}
              d={`M${-off} ${y} c 80 ${-a} 160 ${a} 240 0 s 160 ${-a} 240 0 s 160 ${a} 240 0 s 160 ${-a} 240 0 s 160 ${a} 240 0 s 160 ${-a} 240 0`}
              opacity={0.1 + (i % 4) * 0.05}
            />
          );
        })}
      </g>
    </svg>
  );
}

export type OgCard = {
  /** Small salmon line above the title: "Book club", "Read-a-thon", "For book clubs". */
  eyebrow?: string | null;
  title: string;
  /** A line under the title: the author, the city, what the page is for. */
  subtitle?: string | null;
  /** When it is, large enough to read in a chat's small preview. Only for a link a member shared. */
  when?: string | null;
  /** One more quiet line (e.g. "On 7 of 30 best-book lists"). */
  detail?: string | null;
  /** Covers (data URLs from coverData), shown on the right: one large, or a fanned stack of up to three. */
  covers?: (string | null)[];
};

function titleSize(t: string, wide: boolean) {
  const n = t.length;
  if (wide) return n > 70 ? 56 : n > 45 ? 66 : n > 28 ? 78 : 92;
  return n > 60 ? 48 : n > 45 ? 56 : n > 24 ? 66 : 76;
}

function clip(s: string, n: number) {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

export async function ogImage(card: OgCard) {
  const covers = (card.covers ?? []).filter((c): c is string => Boolean(c)).slice(0, 3);
  const wide = covers.length === 0;
  const title = clip(card.title, 110);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: BRAND.ink,
          color: BRAND.paper,
          fontFamily: "Inter",
        }}
      >
        <CurrentSvg />
        <div style={{ position: "absolute", left: 0, top: 0, width: 1200, height: 10, background: BRAND.salmon, display: "flex" }} />
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "64px 72px 56px",
            width: wide ? 1200 : covers.length > 1 ? 700 : 760,
            height: 630,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            {card.eyebrow ? (
              <div style={{ display: "flex", fontSize: 26, fontWeight: 600, letterSpacing: 3, textTransform: "uppercase", color: BRAND.salmon }}>
                {clip(card.eyebrow, 48)}
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                marginTop: card.eyebrow ? 22 : 0,
                fontFamily: "Newsreader",
                fontWeight: 500,
                fontSize: titleSize(title, wide),
                lineHeight: 1.05,
                letterSpacing: -1,
              }}
            >
              {title}
            </div>
            {card.subtitle ? (
              <div style={{ display: "flex", marginTop: 24, fontSize: 32, lineHeight: 1.3, opacity: 0.88 }}>{clip(card.subtitle, wide ? 110 : 70)}</div>
            ) : null}
            {card.when ? (
              <div style={{ display: "flex", marginTop: 28, fontSize: wide ? 48 : 44, fontWeight: 600, lineHeight: 1.2 }}>{card.when}</div>
            ) : null}
            {card.detail ? (
              <div style={{ display: "flex", marginTop: 14, fontSize: 26, lineHeight: 1.3, color: BRAND.stream }}>{clip(card.detail, wide ? 90 : card.when ? 40 : 56)}</div>
            ) : null}
          </div>
          <div style={{ display: "flex", alignItems: "center" }}>
            <MarkSvg size={64} />
            <div style={{ display: "flex", flexDirection: "column", marginLeft: 16 }}>
              <div style={{ display: "flex", fontFamily: "Newsreader", fontSize: 34, fontWeight: 500 }}>{SITE.name}</div>
              <div style={{ display: "flex", fontSize: 20, color: BRAND.stream, marginTop: 2 }}>readupstream.org</div>
            </div>
          </div>
        </div>
        {covers.length === 1 ? (
          <div style={{ display: "flex", position: "absolute", right: 80, top: 70, width: 326, height: 490 }}>
            <img
              src={covers[0]}
              width={326}
              height={490}
              alt=""
              style={{ objectFit: "cover", borderRadius: 6, border: `3px solid ${BRAND.paper}`, boxShadow: "0 24px 48px rgba(0,0,0,0.45)" }} // token-exempt: shadow tint for the share image
            />
          </div>
        ) : null}
        {covers.length > 1
          ? covers.map((src, i) => {
              const n = covers.length;
              const w = 236;
              const h = 354;
              const x = 1200 - 64 - w - (n - 1 - i) * 92;
              const y = 130 - i * 22 + (n === 2 ? 20 : 0);
              return (
                <div key={i} style={{ display: "flex", position: "absolute", left: x, top: y, width: w, height: h }}>
                  <img
                    src={src}
                    width={w}
                    height={h}
                    alt=""
                    style={{ objectFit: "cover", borderRadius: 6, border: `3px solid ${BRAND.paper}`, boxShadow: "0 20px 40px rgba(0,0,0,0.45)" }} // token-exempt: shadow tint for the share image
                  />
                </div>
              );
            })
          : null}
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts() },
  );
}
