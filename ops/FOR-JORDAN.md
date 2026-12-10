# For Jordan

Only things Claude can't do. Each has click-by-click steps. Claude removes an item once it's done.

## 1. Protect the main branch (2 minutes)
1. Open github.com/Read-Upstream/read-upstream → **Settings** → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
2. Name: `main`. Enforcement status: **Active**.
3. Target branches → **Add target** → **Include default branch**.
4. Tick **Require a pull request before merging** and set required approvals to **0**.
5. Tick **Require status checks to pass** → **Add checks** → type `checks` → pick it.
6. Click **Create**.

## Turn on the Patrol Family connection (5 minutes, after the Patrol Family side ships)
The client ID and secret are in the project files at read-upstream-rebuild/private/patrolfamily-read-upstream-link-keys.md. Paste them only into Vercel.
1. Open vercel.com → the **read-upstream** project → **Settings** → **Environment Variables**.
2. Add each of these for **Production** (name on the left, value on the right):
   - `CONNECTED_APP_ID` = `patrolfamily`
   - `CONNECTED_APP_NAME` = `Patrol Family`
   - `CONNECTED_APP_AUTHORIZE_URL` = `https://app.patrolfamily.com/connect/read-upstream`
   - `CONNECTED_APP_TOKEN_URL` = `https://app.patrolfamily.com/api/read-upstream/token`
   - `CONNECTED_APP_EVENTS_URL` = `https://app.patrolfamily.com/api/read-upstream/events`
   - `CONNECTED_APP_REVOKE_URL` = `https://app.patrolfamily.com/api/read-upstream/revoke`
   - `CONNECTED_APP_CLIENT_ID` = the client ID from that file
   - `CONNECTED_APP_CLIENT_SECRET` = the client secret from that file
3. Click **Save**, then **Deployments** → the top one → **⋯** → **Redeploy**.
Until these exist, nobody sees the Connected apps section.
