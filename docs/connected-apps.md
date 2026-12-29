# Connected apps: the Read Upstream activity format (v1)

Read Upstream can send a member's own reading activity to another app they use,
such as a family planner or a reading tracker, after the member connects it from
**My Events → Connected apps**. This document is the whole contract. Any app can
implement it; nothing in Read Upstream's code is specific to one partner.

Sync runs one way: Read Upstream → your app. Read Upstream stays the source of
truth for clubs and meetings. When something changes or is undone, Read Upstream
sends a new event that says so; your app updates its own record.

## What a member controls

- Nothing is sent until the member connects your app.
- One switch per topic (below), and one switch per club.
- Disconnecting deletes the link token on Read Upstream and tells your app (see
  Revoke). Your app can also disconnect (see Revoke).
- Only the member's **own** activity is sent. Never other members' names, emails,
  RSVPs or reviews; never organizer links or street addresses.
- Read Upstream accounts are 18+. A member of a "Kids & family" club can say
  which of their own family came; your app decides how to credit them.

## Configuration (Read Upstream side)

The site operator sets these in the hosting environment, never in the repo:

| Variable | What it is |
|---|---|
| `CONNECTED_APP_ID` | Short id, lowercase letters/digits/dashes, e.g. `acme` |
| `CONNECTED_APP_NAME` | Name shown to members |
| `CONNECTED_APP_AUTHORIZE_URL` | Your approval screen |
| `CONNECTED_APP_TOKEN_URL` | Your code-for-token endpoint |
| `CONNECTED_APP_EVENTS_URL` | Where events are POSTed |
| `CONNECTED_APP_REVOKE_URL` | Optional. Told when a member disconnects |
| `CONNECTED_APP_CLIENT_ID` | Issued by your app |
| `CONNECTED_APP_CLIENT_SECRET` | Issued by your app. Also signs every event |

If any required variable is missing, the Connected apps section is hidden.

## Linking (OAuth 2.0 authorization code with PKCE)

1. The member taps Connect. Read Upstream redirects the browser to
   `CONNECTED_APP_AUTHORIZE_URL` with:
   `response_type=code`, `client_id`, `redirect_uri`
   (`https://readupstream.org/connect/<CONNECTED_APP_ID>/callback`), `state`,
   `code_challenge` (S256), `code_challenge_method=S256`,
   `scope` (space-separated topics the member has on, see below), and
   `login_hint_name` (the member's display name, to help them pick a profile).
2. Your app signs the person in, shows what will be shared, lets them pick
   which profile in your app is them, and redirects to `redirect_uri` with
   `code` and the same `state`. On refusal, redirect with `error=access_denied`
   and `state`.
3. Read Upstream POSTs to `CONNECTED_APP_TOKEN_URL`
   (`application/x-www-form-urlencoded`):
   `grant_type=authorization_code`, `code`, `redirect_uri`, `client_id`,
   `client_secret`, `code_verifier`.
4. Your app answers `200` with JSON:

```json
{ "access_token": "opaque, at least 32 chars", "token_type": "Bearer", "account_label": "The Smith family" }
```

`account_label` is optional and shown to the member ("Connected as …").
Tokens don't expire; they end when either side revokes.

## Events

Read Upstream POSTs each event to `CONNECTED_APP_EVENTS_URL` as JSON, one per
request, with headers:

```
Authorization: Bearer <access_token>
Content-Type: application/json
X-ReadUpstream-Event: <type>
X-ReadUpstream-Delivery: <event id>
X-ReadUpstream-Timestamp: <unix seconds>
X-ReadUpstream-Signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<raw body>" keyed by client_secret>
```

Verify the signature, reject timestamps more than 5 minutes old, and treat the
event `id` as an idempotency key: the same event may arrive more than once.

Answer `2xx` to accept. `401`/`403` means the token is no longer valid:
Read Upstream marks the connection as needing reconnect and stops sending.
Any other `4xx` means your app can't use that event: it is marked failed and
not retried. `5xx`, `429` or no answer in 10 seconds is retried with backoff
(the last tries ride on Read Upstream's daily job, so for a few days), then
marked failed in the member's log.

Events about the same thing can arrive out of order after retries. Use
`occurred_at` to keep the latest state.

### Envelope

```json
{
  "id": "uuid",
  "type": "book.finished",
  "version": 1,
  "occurred_at": "2026-12-10T19:00:00.000Z",
  "backfill": false,
  "member": { "id": "uuid" },
  "data": { }
}
```

`member.id` is stable for the member on Read Upstream. `backfill: true` marks
past activity sent once, when the member asks for their history.

### Shared shapes

```jsonc
// Club
{ "id": "uuid", "slug": "provo-dads", "name": "Provo Dads Book Club",
  "url": "https://readupstream.org/c/provo-dads",
  "audience": "dads",            // adults | parents | dads | moms | kids | family
  "schedule": "First Thursday",  // free text, may be null
  "virtual": false }

// Meeting
{ "id": "uuid", "number": 12, "date": "2027-01-07",
  "start_time": "7 PM",          // may be null
  "url": "https://readupstream.org/c/provo-dads/m/12",
  "book": { "title": "The Hobbit", "author": "J.R.R. Tolkien", "cover_url": "https://..." } } // book may be null
```

Every event about a meeting carries the full Meeting shape, so any of them can
be the first one your app sees for that meeting.

```jsonc
// Read-a-thon: one book read aloud together in a day or a weekend
{ "id": "maple-grove-the-hobbit", "slug": "maple-grove-the-hobbit",
  "name": "Maple Grove Youth Group",       // the group's name
  "book": { "id": "the-hobbit", "title": "The Hobbit" }, // id is "own" for a book that isn't in GET /marathons
  "url": "https://readupstream.org/read-a-thons/e/maple-grove-the-hobbit",
  "date": "2027-01-15",                    // the first day; null while the date is still being picked
  "date_precision": "day",                 // or "month": only the month is settled
  "days": 2,                               // how many days it covers, first to last
  "date_options": [] }                     // the days families are choosing from, while date is null
```

### Types

| Type | Topic | When | `data` |
|---|---|---|---|
| `club.joined` | `clubs` | Member joins or starts a club, or their role changes | `{ club, role: "member" \| "organizer" }` |
| `club.left` | `clubs` | Member leaves or is removed | `{ club }` |
| `meeting.scheduled` | `clubs` | A club the member is in has an upcoming meeting, or its book/date changed. Also when a cancelled one gets a new date | `{ club, meeting }` |
| `meeting.cancelled` | `clubs` | A meeting that was sent is deleted, or loses its date | `{ club, meeting: { id, number } }` |
| `rsvp.set` | `meetings` | Member RSVPs or changes it | `{ club, meeting, answer: "yes" \| "maybe" \| "no" }` |
| `meeting.attended` | `meetings` | Member is marked present, or the mark is removed | `{ club, meeting, attended: boolean }` |
| `book.finished` | `books` | Member says whether they finished the book | `{ club, meeting, finished: boolean, stars?: 1-5, review?: string }` (stars and review only with the `reviews` topic) |
| `meeting.hosted` | `hosting` | Member is made host of a meeting, or no longer is | `{ club, meeting, hosting: boolean }` |
| `question.added` | `questions` | Member adds a discussion question | `{ club, meeting, question: string }` |
| `marathon.joined` | `marathons` | Member replies to a read-aloud marathon invite while signed in | `{ marathon, answer: "yes" \| "maybe" \| "no", kids: number }`. `kids` is how many kids the member said are coming, never their names. A later reply of `no` means the member isn't going |
| `marathon.scheduled` | `marathons` | The member makes a read-a-thon, or replies to one, while signed in; then again each time its date is set, changed or reopened, or its date options, length, book or name change | `{ marathon, role: "organizer" \| "guest" }`. `marathon.date` is null until the organizer sets it |
| `marathon.cancelled` | `marathons` | The organizer deletes a read-a-thon that was sent | `{ marathon: { id, slug, name, book, date } }`, with the last date sent |
| `connection.test` | always | Right after linking | `{}` |

### Read-a-thon dates

`marathon.scheduled` always carries the whole read-a-thon as it is now, so keep
the latest one per `marathon.id` and you have the right date. The organizer gets
it for their own read-a-thon without replying to their own invite. A guest gets
it whatever they answered, since a new date can change the answer; use
`marathon.joined` for the answer. Someone who made or replied to a read-a-thon
while signed out isn't linked to it, so nothing is sent for them. An organizer
can link it later by opening their private organizer link while signed in.

Right after a member connects your app, you get `marathon.scheduled` for each of
their upcoming read-a-thons and `meeting.scheduled` for their clubs' next few
meetings.

### Topics (scopes)

| Topic | Default | Covers |
|---|---|---|
| `clubs` | on | clubs joined, organizing, upcoming meetings |
| `books` | on | finished or not |
| `meetings` | on | RSVPs and attendance |
| `hosting` | on | meetings hosted |
| `marathons` | on | read-a-thons they organize or reply to, and their dates |
| `reviews` | off | adds the rating and review text to `book.finished` |
| `questions` | off | discussion questions the member wrote |

The member can change topics at any time on Read Upstream; your app doesn't
need to do anything.

## Revoke

- **Read Upstream → your app:** when a member disconnects, Read Upstream POSTs
  `CONNECTED_APP_REVOKE_URL` (if set) with `Authorization: Bearer <token>` and
  a signed body `{"type":"connection.revoked","member":{"id":"..."}}`, using the
  same signature headers as events.
- **Your app → Read Upstream:** POST
  `https://readupstream.org/api/connections/<CONNECTED_APP_ID>/revoke`, either
  with `Authorization: Bearer <token>`, or (if your app keeps only a hash of the
  token) with no Bearer and the body
  `{"type":"connection.revoked","member":{"id":"<member id>"}}` signed with the
  same `X-ReadUpstream-Timestamp` and `X-ReadUpstream-Signature` headers as
  events (HMAC-SHA256 of `"<timestamp>.<raw body>"` keyed by client_secret).
  Read Upstream deletes the link and answers `204`. A bad signature gets `401`.
  Your app learns the member id from the first event (`connection.test`).

## Trying it locally

`node scripts/mock-connected-app.mjs` runs a stand-in app on port 4455 that
approves every link and prints each event it receives. Set the variables from
the script's header in `.env.local` and run `npm run dev`.
