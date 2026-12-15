import type { ErrorEvent } from "@sentry/nextjs";

/**
 * Error alerts (Jordan, 15 Dec): so a broken page reaches us before a new organizer has to tell us. Sentry project
 * patrol-family/read-upstream. A DSN only lets you send errors in, so it lives here rather than in Vercel;
 * SENTRY_DSN overrides it, and an empty one turns Sentry off.
 *
 * Errors only: no tracing, no Session Replay, no personal data. Links on this site carry secrets in the query string
 * (a reset link's ?t=, an organizer link's ?k=, an invite's ?i=), so every URL Sentry would keep loses its query.
 */
const DEFAULT_DSN = "https://b6f36e569c5b26184391e96d7a0daf6d@o4511949535838209.ingest.us.sentry.io/4512607753469952";

export const sentryDsn = (process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN ?? DEFAULT_DSN) || undefined;

const bare = (u: unknown) => (typeof u === "string" ? u.split(/[?#]/)[0] : u);

export function scrub(event: ErrorEvent): ErrorEvent {
  if (event.request) {
    event.request.url = bare(event.request.url) as string | undefined;
    delete event.request.query_string;
    delete event.request.cookies;
    delete event.request.data;
    if (event.request.headers) {
      for (const h of Object.keys(event.request.headers))
        if (/^(cookie|authorization|referer)$/i.test(h)) delete event.request.headers[h];
    }
  }
  for (const b of event.breadcrumbs ?? []) {
    if (!b.data) continue;
    for (const k of ["url", "from", "to"]) if (k in b.data) b.data[k] = bare(b.data[k]);
  }
  delete event.user;
  return event;
}

export const sentryOptions = {
  dsn: sentryDsn,
  enabled: Boolean(sentryDsn) && process.env.NODE_ENV === "production",
  tracesSampleRate: 0,
  sendDefaultPii: false,
  beforeSend: scrub,
};
