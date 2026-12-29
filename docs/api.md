# Read Upstream API (v1)

Read Upstream is open source, and so is its data. Any app can build on it: a
family planner, a reading tracker, a church or school app, a club's own site.
This is the full reference. The friendly version is at
https://readupstream.org/developers.

Base URL: `https://readupstream.org/api/v1`. JSON in, JSON out. CORS is open.
Data is under CC BY 4.0: credit Read Upstream with a link.

## Two kinds of access

| | Public data | A member's data |
|---|---|---|
| What | Clubs on the network page, club records, the book catalog, book lists, read-aloud marathons | The member's clubs, meetings, RSVPs, reading history; RSVP, mark books finished and add read-alouds for them |
| How | Nothing. Just call it | The member approves your app on Read Upstream; you get a token |
| Limit | 30 requests a minute per visitor | 60 requests a minute per member token |

Every answer carries `X-RateLimit-Limit`, `X-RateLimit-Remaining` and
`X-RateLimit-Reset` (unix seconds). Over the limit you get `429` with
`Retry-After`.

Errors look like `{"error": "not_found", "message": "No club with that slug."}`.

## Register your app

Sign in, open https://readupstream.org/developers/apps and register. You get a
**client ID** and a **client secret** (shown once; you can make a new one any
time). You give us:

- **Redirect URIs**: exactly where members return after approving. `https://`,
  `http://localhost` for development, or a native app scheme such as
  `com.example.app:/callback`. Up to 5.
- **Webhook URL** (optional): a public `https://` address where we POST the
  member's activity as it happens.

## Connecting a member (OAuth 2.0 authorization code + PKCE)

PKCE (S256) is required for every app. Apps that can keep a secret (servers)
also send `client_secret`; apps that can't (phones, single-page apps) leave it out.

1. Send the member to

   ```
   https://readupstream.org/oauth/authorize
     ?response_type=code
     &client_id=ruc_...
     &redirect_uri=https://yourapp.example/callback
     &scope=reading:read reviews:read reading:write
     &state=<random>
     &code_challenge=<base64url(sha256(verifier))>
     &code_challenge_method=S256
   ```

   They sign in if needed and see your app's name, description, website and
   exactly what it asks for.
2. They come back to `redirect_uri` with `code` and your `state`, or with
   `error=access_denied`.
3. Within 10 minutes, trade the code (once):

   ```
   POST /api/v1/oauth/token
   Content-Type: application/x-www-form-urlencoded

   grant_type=authorization_code&code=...&redirect_uri=...&client_id=...&client_secret=...&code_verifier=...
   ```

   ```json
   { "access_token": "rut_...", "token_type": "Bearer", "scope": "reading:read", "member": { "id": "uuid", "name": "Sam" } }
   ```

4. Call the API with `Authorization: Bearer rut_...`.

Tokens don't expire. They end when the member disconnects your app (My Events →
Connected apps), when they approve it again (the new token replaces the old),
when you delete the app, or when you revoke it:

```
POST /api/v1/oauth/revoke
token=rut_...
```

### Scopes

| Scope | Lets your app |
|---|---|
| `reading:read` (default) | Read the member's clubs, meetings, RSVPs, attendance and finished books, and receive those webhooks |
| `reviews:read` | Also read their star ratings, and receive reviews and discussion questions in webhooks |
| `reading:write` | RSVP and mark books finished (with a rating and a review) for them |
| `readalouds:write` | Add read-alouds to the member's own log, and read, change or remove the ones your app added. Nothing else, so ask for it alone if that's all you need |

Your app always sees the member's id and display name. It never sees their
email, their password, other members' names or reviews, organizer links or
street addresses.

## Public endpoints

| Endpoint | Returns |
|---|---|
| `GET /` | This list |
| `GET /clubs` | Clubs on "What clubs are reading" (clubs can opt out) |
| `GET /clubs/{slug}` | A club and its whole reading record |
| `GET /books?q=&list=&limit=&offset=` | The catalog. `q` matches title or author; `list` is a list id; `limit` up to 100 |
| `GET /books/{slug}` | One book. Its `full` link has guides, text analysis and facts |
| `GET /lists` | The book lists the catalog draws from, with credits |
| `GET /marathons` | Read-aloud marathon books, with links to their reading-block data |

Club:

```jsonc
{ "id": "uuid", "slug": "provo-dads", "name": "Dad Book Club, Provo",
  "url": "https://readupstream.org/c/provo-dads", "audience": "dads",
  "schedule": null, "virtual": false,
  "town": "Provo, Utah", "about": null, "ages": null, "founded": "2025-01-01",
  "criteria": [], "format": [], "books_read": 12,
  "next_meeting": { /* Meeting */ },
  "meetings": [ /* Meeting, only on /clubs/{slug} */ ] }
```

Meeting:

```jsonc
{ "id": "uuid", "number": 12, "date": "2027-01-01", "date_precision": "month",
  "start_time": null, "url": "https://readupstream.org/c/provo-dads/m/12",
  "book": { "title": "The Hobbit", "author": "J.R.R. Tolkien", "cover_url": "..." },
  "results": { "members_rated": 6, "finished_count": 5, "avg_stars": 4.2 } }
```

Public endpoints show what a visitor sees on the site: the city and the month of
each meeting. `date` is the 1st of the month with `date_precision` `month`, so
show it as "January 2027", never as a day. `schedule` and `start_time` are always
`null`. Use `next_meeting`, not a comparison with today, to find what's coming up.
An app a member approves gets exact dates and times from `/me/meetings` and
webhooks.

`date_precision` can also be `year` or `none` (old records pasted in without
dates keep only their order). A `date` of `9999-12-31` means the date is not
decided yet, or, for a kids' or family club, that only its members see it. Those
clubs also have `town` as `null`, unless the organizer shows it.

## Member endpoints

| Endpoint | Scope | Returns |
|---|---|---|
| `GET /me` | any | `{ member: { id, name }, scopes }` |
| `GET /me/clubs` | `reading:read` | Their clubs, each with `role` (`member` or `organizer`) |
| `GET /me/meetings?when=upcoming\|past\|all` | `reading:read` | `{ club, meeting, rsvp, hosting, attended, finished, stars? }` per meeting (`stars` with `reviews:read`) |
| `GET /me/reading` | `reading:read` | The same rows, for books they finished |
| `POST /me/meetings/{id}/rsvp` | `reading:write` | Body `{ "answer": "yes" \| "maybe" \| "no", "guests": 0 }`. Upcoming meetings only |
| `POST /me/meetings/{id}/review` | `reading:write` | Body `{ "finished": true, "stars": 4, "review": "..." }`. From the meeting day on. A new review shows on Read Upstream with the member's first name, as on the site; an update keeps who the member chose to show it to |
| `PUT /me/read-alouds/{key}` | `readalouds:write` | Adds an entry to their read-aloud log, or updates the one you sent with that key. `{ read_aloud }` |
| `DELETE /me/read-alouds/{key}` | `readalouds:write` | Removes it. `{ "deleted": true }`, or `false` if there was none, so asking twice is fine |
| `GET /me/read-alouds?from=&to=` | `readalouds:write` | `{ read_alouds: [] }`: the entries your app sent, newest first. `from` and `to` are days, both included, both optional |

### Read-alouds

A member can keep a log of what they read aloud, at My Account → Read-alouds.
Only they see it. Your app can add to it once they approve `readalouds:write`.

```
PUT /api/v1/me/read-alouds/routine-42.2026-12-30
Authorization: Bearer rut_...
Content-Type: application/json

{ "date": "2026-12-30", "minutes": 60,
  "book": { "title": "The Hobbit", "author": "J.R.R. Tolkien" } }
```

```json
{ "read_aloud": { "key": "routine-42.2026-12-30", "date": "2026-12-30", "minutes": 60,
  "book": { "title": "The Hobbit", "author": "J.R.R. Tolkien", "slug": "the-hobbit",
            "url": "https://readupstream.org/books/the-hobbit" } } }
```

**An entry is the member's own reading, and holds nothing about kids:** no
names, no ages, no note of who listened or how many. Any field not shown above
is refused with `400`, and nothing is saved. Don't put anything about a kid in
the key, the title or the author either.

- **`key`** is yours: up to 100 letters, digits, `.`, `_`, `:` and `-`, starting
  with a letter or digit. Use the same key for the same entry, so a repeat
  updates it instead of adding a second. Keys belong to your app and that member.
- **`date`** is the member's own day, `YYYY-MM-DD`: up to a year back, and no
  more than one day ahead.
- **`minutes`** is a whole number from 1 to 1,440. Leave it out if you don't know.
- **`book`** needs a `title` (up to 300 characters). Send the `author` (up to
  200) when you have it: with both, a book in the catalog gets its `slug`.
- A `PUT` replaces the whole entry, so leaving out `minutes` clears it.
- You see and change only entries your app sent. The member can change or delete
  any of them; your next `PUT` with that key writes over the change, or adds the
  entry again.
- When the member disconnects your app, its entries stay in their log.

## Webhooks

If your app has a webhook URL, every member who approves it is sent to it as
they go: the same events, headers and signature as
[connected apps](connected-apps.md), filtered by the scopes they granted.

```
X-ReadUpstream-Event: book.finished
X-ReadUpstream-Delivery: <event id, use it to ignore repeats>
X-ReadUpstream-Timestamp: <unix seconds>
X-ReadUpstream-Signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<raw body>" keyed by your client secret>
```

There's no Bearer header on webhooks; check the signature and reject
timestamps more than 5 minutes old. Event types: `club.joined`, `club.left`,
`meeting.scheduled`, `meeting.cancelled`, `rsvp.set`, `meeting.attended`,
`book.finished`, `meeting.hosted`, `question.added`, `marathon.joined`,
`connection.test` (sent right after a member approves). Shapes are in
[connected-apps.md](connected-apps.md).

Answer `2xx` quickly. Each member's events come one at a time, oldest first.
`429` with a short `Retry-After` is waited out; `5xx`, `429` and timeouts are
retried with backoff for a few days; any other `4xx` is dropped. You can send a
test from /developers/apps. Making a new secret changes the signing key right away.

## Fair use

Don't store more than you need, don't contact members through data you got
here, and don't resell it. Apps that break this, or that mislead members on the
approval screen, are switched off.

## Running it yourself

The code is Apache-2.0. Run `npm run dev` with no keys and the whole API works
against a local file. See [connected-apps.md](connected-apps.md) for the
partner link that pushes to a single configured app.
