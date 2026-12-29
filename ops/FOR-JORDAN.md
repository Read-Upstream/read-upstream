# For Jordan

Only things Claude can't do. Each has click-by-click steps. Claude removes an item once it's done.

## 1. Protect the main branch (2 minutes)
1. Open github.com/Read-Upstream/read-upstream → **Settings** → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
2. Name: `main`. Enforcement status: **Active**.
3. Target branches → **Add target** → **Include default branch**.
4. Tick **Require a pull request before merging** and set required approvals to **0**.
5. Tick **Require status checks to pass** → **Add checks** → type `checks` → pick it.
6. Click **Create**.

## Replaced: "Turn on the Patrol Family connection"
Nothing to do here (Jordan, 22 Dec 2026). **Do not add the `CONNECTED_APP_` settings to Vercel.** Those steps switched on a link made for one named app, and pointed to an old address. Kapow will connect through the public door at readupstream.org/developers/apps, like any other app, when it is ready to test. Its secret goes only into Kapow's own hosting settings, never in a chat, a repo or an issue.
