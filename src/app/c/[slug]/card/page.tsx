import Link from "next/link";
import type { Metadata } from "next";
import QRCode from "qrcode";
import { organizerAccess } from "@/lib/organizer";
import { clubAddress, joinLink, rateLink } from "@/lib/club-links";
import { QR_COLORS } from "@/design/brand";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Club card", robots: { index: false } };

/** A printable card with the club's address and its two QR codes. Organizers only. */
export default async function ClubCard({ params, searchParams }: PageProps<"/c/[slug]/card">) {
  const { slug } = await params;
  const { k } = await searchParams;
  const v = await organizerAccess(slug, typeof k === "string" ? k : "");
  if (!v) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12">
        <h1 className="text-title">Organizers only</h1>
        <p className="mt-3">Open this from your organizer tools.</p>
        <Link href={`/c/${slug}`} className="btn-secondary mt-6">Back to the club page</Link>
      </div>
    );
  }
  const c = { slug, shortName: v.shortName };
  const address = clubAddress(c).replace(/^https?:\/\//, "");
  const svg = (url: string) => QRCode.toString(url, { type: "svg", margin: 1, color: QR_COLORS });
  const [rate, join] = await Promise.all([svg(rateLink(c, v.recordKey)), v.inviteCode ? svg(joinLink(c, v.inviteCode)) : null]);
  const codes = [
    { title: "Rate our latest book", sub: "Scan after each meeting. Stars and a word or two.", svg: rate },
    ...(join ? [{ title: "Join the club", sub: "RSVP, propose books and keep your own reading record.", svg: join }] : []),
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/c/${slug}/organize`} className="text-sm font-semibold text-fg underline">‹ Organizer tools</Link>
        <PrintButton />
      </div>
      <div className="card p-8 text-center print:border-0 print:shadow-none">
        <p className="eyebrow">Read Upstream</p>
        <h1 className="mt-1 text-title">{v.chapter.name}</h1>
        <p className="serif mt-2 text-subheading">{address}</p>
        <div className="mt-8 grid gap-8 sm:grid-cols-2 print:grid-cols-2">
          {codes.map((x) => (
            <div key={x.title}>
              <div className="mx-auto w-48" aria-label={`QR code: ${x.title}`} role="img" dangerouslySetInnerHTML={{ __html: x.svg }} />
              <p className="mt-3 font-semibold">{x.title}</p>
              <p className="mt-1 text-sm text-fg-muted">{x.sub}</p>
            </div>
          ))}
        </div>
      </div>
      <p className="mt-4 text-sm text-fg-muted print:hidden">
        These codes don&rsquo;t change from meeting to meeting, so you only print them once. If you make a new invite link, print a new card.
      </p>
    </div>
  );
}
