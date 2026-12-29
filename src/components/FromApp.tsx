import Link from "next/link";
import type { FromApp, WayBack } from "@/lib/app-return";

/** On a page an app sent someone to: who sent them, and that they'll get back (docs/api.md). */
export function FromAppNote({ from, made, signInFirst }: { from: FromApp | "unregistered" | null; made: string; signInFirst?: string }) {
  if (!from) return null;
  if (from === "unregistered")
    return (
      <p className="inset mb-8">
        The app that sent you here gave a return address it hasn&rsquo;t registered, so we can&rsquo;t send you back to it. You can
        still carry on here.
      </p>
    );
  return (
    <div className="inset mb-8 space-y-2">
      <p>
        <span className="font-semibold">{from.name}</span> sent you here. Once your {made} is ready, you can go back to {from.host}.{" "}
        <a href={from.cancelHref} className="link" rel="noreferrer">Go back now</a>
      </p>
      {signInFirst && (
        <p className="text-sm text-fg-muted">
          <Link href={signInFirst} className="link">Sign in first</Link> if you connected {from.name}, so it hears about the date.
        </p>
      )}
    </div>
  );
}

/** The way back to the app, once the club or read-a-thon exists. */
export function BackToApp({ back, text }: { back: WayBack; text: string }) {
  return (
    <section className="card flex flex-wrap items-center justify-between gap-4 p-5" aria-label={`Back to ${back.name}`}>
      <p>
        {text}
        <span className="block text-sm text-fg-muted">Takes you to {back.host}</span>
      </p>
      <a href={back.href} className="btn-primary" rel="noreferrer">Go back to {back.name}</a>
    </section>
  );
}
