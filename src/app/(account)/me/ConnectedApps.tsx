import { after } from "next/server";
import Link from "next/link";
import { clubsOf } from "@/lib/members";
import { chaptersFor } from "@/lib/db";
import { appConfig, getConnection, isScope, SCOPES, syncUpcoming, TOPICS } from "@/lib/connections";
import { grantsOf } from "@/lib/api";
import { INTEGRATED_APPS } from "@/lib/site";
import { PatrolFamilyLogo } from "@/components/PatrolFamilyLogo";
import { AppDisconnect, ClubSwitch, DisconnectButton, HistoryAsk, TopicSwitch } from "./ConnectionControls";

const ERRORS: Record<string, string> = {
  expired: "That took too long or was opened in another browser. Please try again.",
  declined: "Nothing was connected.",
  failed: "We couldn't finish connecting just now. Please try again in a minute.",
};

/**
 * Connected apps, on My Events. Everything lives here: there is no separate page (Jordan, 10 Dec: "I see no need for
 * the connected apps page"). /me/connections, where the connect flow returns, redirects here (next.config.ts).
 */
export async function ConnectedApps({ personId, error }: { personId: string; error?: string }) {
  const app = appConfig();
  const linked = app ? await getConnection(personId, app.id) : null;
  // Catch the app up after the page is sent, not before: the sync calls the other app and could hold the page for
  // seconds (Jordan, 12 Dec: every page under 3 seconds).
  if (app && linked?.status === "active") after(() => syncUpcoming(personId).catch((e) => console.error("connections sync", e)));
  const [grants, clubs] = await Promise.all([grantsOf(personId), linked ? clubsOf(personId) : Promise.resolve([])]);
  const loaded = await chaptersFor(clubs.map((c) => c.slug));
  const clubRows = clubs.map((c) => ({ c, id: loaded.get(c.slug)?.id ?? null })).filter(
    (x): x is { c: (typeof clubs)[number]; id: string } => Boolean(x.id),
  );

  return (
    <section className="mt-10 scroll-mt-6" id="connected-apps" aria-labelledby="connected-apps-h">
      <h2 id="connected-apps-h" className="text-heading">Connected apps</h2>
      {error && ERRORS[error] && <p role="alert" className="card mt-3 p-4">{ERRORS[error]}</p>}
      <ul className="mt-3 space-y-4">
        {INTEGRATED_APPS.map((x) => {
          const live = app && (app.id === x.id || app.name === x.name) ? app : null;
          const conn = live ? linked : null;
          return (
            <li key={x.id} className="card p-5">
              <div>
                {/* The logo carries the name: chevrons and the PATROL FAMILY wordmark. */}
                <a href={x.url} target="_blank" rel="noopener noreferrer" aria-label={x.name} className="inline-block text-fg">
                  <PatrolFamilyLogo size={22} />
                </a>
                <p className="mt-2 text-sm text-fg-muted">{x.blurb}</p>
              </div>

              {conn ? (
                <p className="mt-4">
                  {conn.status === "active"
                    ? `Connected${conn.account_label ? ` as ${conn.account_label}` : ""}. Your reading goes to ${x.name} as it happens.`
                    : `${x.name} isn't accepting updates from this link any more. Connect again to pick up where you left off.`}
                </p>
              ) : (
                <>
                  <p className="mt-4 font-semibold">Why connect your account</p>
                  <ul className="mt-2 list-fish space-y-1">
                    {x.benefits.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                  <p className="help mt-2">
                    {x.name} gets {x.sees}. Never other members&rsquo; names, emails or reviews, organizer links or addresses.
                  </p>
                </>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {conn?.status === "active" ? (
                  <DisconnectButton appName={x.name} />
                ) : live ? (
                  <a href={`/connect/${live.id}`} className="btn-secondary">
                    {conn ? "Connect again" : `Connect your ${x.name} account`}
                  </a>
                ) : (
                  <>
                    <button type="button" className="btn-secondary" disabled>
                      Connect your {x.name} account
                    </button>
                    <span className="text-sm text-fg-muted">Coming soon</span>
                  </>
                )}
              </div>

              {conn?.status === "active" && !conn.backfilled_at && <HistoryAsk appName={x.name} />}
              {conn?.status === "active" && (
                <details className="disclosure mt-4">
                  <summary>Choose what&rsquo;s shared</summary>
                  <div className="mt-3 space-y-3">
                    {TOPICS.map((t) => (
                      <TopicSwitch key={t.id} topic={t.id} label={t.label} initial={conn.topics.includes(t.id)} />
                    ))}
                  </div>
                  {clubRows.length > 0 && (
                    <>
                      <p className="label mt-5">Which clubs</p>
                      <div className="space-y-3">
                        {clubRows.map(({ c, id }) => (
                          <ClubSwitch key={id} chapterId={id} name={c.name} initial={!conn.clubs_off.includes(id)} />
                        ))}
                      </div>
                    </>
                  )}
                </details>
              )}
            </li>
          );
        })}
        {grants.map((g) => (
          <li key={g.id} className="card p-5">
            <p className="serif text-subheading">{g.app.name}</p>
            {g.app.homepage && <p className="text-sm text-fg-muted">{new URL(g.app.homepage).host}</p>}
            <ul className="mt-2 list-fish text-sm">
              {g.scopes.filter(isScope).map((s) => (
                <li key={s}>{SCOPES[s].label}</li>
              ))}
            </ul>
            <div className="mt-3">
              <AppDisconnect appId={g.app.id} name={g.app.name} />
            </div>
          </li>
        ))}
      </ul>
      <p className="help mt-3">
        Building something? <Link href="/developers" className="link">Read Upstream for developers</Link>.
      </p>
    </section>
  );
}
