import Link from "next/link";
import { editionPath, type Edition } from "@/lib/editions";

/** The whole book as a row of sessions, sized by length: the ones before this one filled, this one marked. */
export function ProgressMap({ e, current }: { e: Edition; current?: number }) {
  const done = e.sessions.filter((s) => current && s.n < current).reduce((a, s) => a + s.words, 0);
  return (
    <nav aria-label="Sessions" className="print:hidden">
      <ol className="flex h-4 w-full gap-0.5">
        {e.sessions.map((s) => (
          <li key={s.n} style={{ flexGrow: s.words }} className="min-w-1">
            <Link
              href={editionPath(e, s.n)}
              title={`${s.n}. ${s.label} · ${s.minutes} min`}
              aria-current={s.n === current ? "page" : undefined}
              className={`block h-full rounded-sm transition-colors hover:bg-fg ${s.n === current ? "bg-fg" : current && s.n < current ? "bg-accent" : "bg-line-strong/50"}`}
            >
              <span className="sr-only">
                Session {s.n}: {s.label}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      {current && (
        <p className="mt-2 text-sm text-fg-muted">
          Session {current} of {e.sessions.length} · {Math.round((done / e.words) * 100)}% of the book read before this one
        </p>
      )}
    </nav>
  );
}
