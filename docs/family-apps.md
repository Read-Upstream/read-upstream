# Family apps

Read Upstream can send a parent to an app that handles kids' reading at home.
The parent picks an app at https://readupstream.org/family and sets up there.
Read Upstream accounts are for adults, and it never holds a kid's name, age or
reading. The app does, and answers for it.

`/family`, its button on the homepage and its menu entry show only while at
least one app is listed.

## The standard

The five points are at https://readupstream.org/developers/family-apps. Their
source is `FAMILY_APP_STANDARD` in [`src/lib/family-apps.ts`](../src/lib/family-apps.ts).
They are the same for every app, whoever makes it.

## Apply

Open an issue titled "Family app: (name)" with:

1. **The listing:** the fields in the table below.
2. **An answer to each of the five points,** with a public link where there is
   one: the privacy policy, how a parent gives consent, how to delete data, and
   how to download a reading history.
3. **How to try it:** steps to set up a family with made-up details.

Issues are public. Don't post keys, passwords or anything about a real family.

| Field | What it is |
|---|---|
| `id` | Lowercase letters, digits and dashes |
| `name` | The app's name |
| `maker` | The company or person accountable for it |
| `blurb` | One or two plain sentences |
| `cost` | What a family pays |
| `setupUrl` | The `https://` page where a new family sets up |
| `privacyUrl` | The public privacy policy |
| `ties` | Any money, ownership or people shared with Read Upstream or its foundation, or "None" |

Once a maintainer agrees that the answers hold up, the app is added to `LISTED`
in `src/lib/family-apps.ts` by pull request. Apps are shown in the order they
were listed.

## The setup link

Read Upstream opens `setupUrl` as a plain link. It adds nothing about the
parent: no name, no id, no token. If you want to know that a family came from
here, put your own marker in the address, such as `?from=readupstream`.

## Linking a parent's account (optional)

An app that wants the parent's own clubs, meetings and finished books uses the
same public sign-in as any other app: register at
https://readupstream.org/developers/apps and follow [api.md](api.md). A parent
can link several apps at once, and disconnect each one separately. Only the
parent's own activity is sent, never anything about a kid beyond the number a
parent says are coming to a read-a-thon.

An app may also add to the parent's own read-aloud log, if the parent approves
`readalouds:write`. An entry is the parent's reading: a book, a day and the
minutes. It must hold nothing about kids: no names, no ages, no note of who
listened or how many, in any field or in the entry's key. See
[Read-alouds](api.md#read-alouds).

## Coming off the list

An app that stops meeting the standard is removed by pull request, with the
reason. Families who already use the app keep it; only the listing goes.

## Seeing the page before an app is listed

Run `FAMILY_APP_SAMPLES=1 npm run dev`. `/family` then shows two made-up apps.
Vercel preview deployments do the same. The live site never does.
