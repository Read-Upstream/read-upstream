# For Jordan

Only things Claude can't do. Each has click-by-click steps. Claude removes an item once it's done.

## 1. Connect Supabase to Vercel (5 minutes, no keys to copy)
1. Go to supabase.com and open your **Read Upstream** project.
2. Bottom-left gear, **Project Settings** → **Integrations** → **Vercel** → **Install integration** (or **Connect**).
3. Sign in to Vercel if asked, choose your Vercel account, then the **read-upstream** project, then **Connect**.
4. Tell Claude "connected". Claude redeploys and checks the site.

## 2. Protect the main branch (2 minutes)
1. Open github.com/Read-Upstream/read-upstream → **Settings** → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
2. Name: `main`. Enforcement status: **Active**.
3. Target branches → **Add target** → **Include default branch**.
4. Tick **Require a pull request before merging** and set required approvals to **0**.
5. Tick **Require status checks to pass** → **Add checks** → type `checks` → pick it.
6. Click **Create**.
