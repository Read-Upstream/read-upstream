import Link from "next/link";
import type { ComponentType } from "react";
import { FishBullet } from "./ClubIcons";

export type Callout = { icon: ComponentType<{ size?: number }>; title: string; body?: string; href?: string; cta?: string };

/** The homepage's "top reasons" list: icon in a circle, a bold title, and an optional sentence or link. */
export function FeatureCallouts({ items, more, moreLabel = "Other features" }: { items: Callout[]; more?: string[]; moreLabel?: string }) {
  return (
    <div>
      <ol className="space-y-6">
        {items.map(({ icon: Icon, title, body, href, cta }) => (
          <li key={title} className={`flex gap-4 ${body || href ? "" : "items-center"}`}>
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-line bg-surface">
              <Icon size={28} />
            </span>
            <div>
              <p className="text-base font-semibold">{title}</p>
              {(body || href) && (
                <p className="mt-0.5">
                  {body}
                  {body && href && " "}
                  {href && <Link href={href} className="font-semibold underline underline-offset-2">{cta ?? "See it"}</Link>}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      {more && more.length > 0 && (
        <div className="mt-8 pt-5">
          <p className="label">{moreLabel}</p>
          <ul className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
            {more.map((m) => (
              <li key={m} className="flex gap-2 text-sm">
                <FishBullet size={16} className="h-lh shrink-0" />
                <span>{m}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
