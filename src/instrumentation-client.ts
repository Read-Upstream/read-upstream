import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry-options";

/** Browser errors go to Sentry (src/lib/sentry-options.ts). Errors only: no tracing, no Session Replay. */
Sentry.init({ ...sentryOptions, integrations: (defaults) => defaults.filter((i) => i.name !== "BrowserTracing") });
