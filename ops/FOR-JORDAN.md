# For Jordan

Only things Claude can't do. Each has click-by-click steps. Claude removes an item once it's done.

## 1. Protect the main branch (2 minutes)
1. Open github.com/Read-Upstream/read-upstream → **Settings** → **Rules** → **Rulesets** → **New ruleset** → **New branch ruleset**.
2. Name: `main`. Enforcement status: **Active**.
3. Target branches → **Add target** → **Include default branch**.
4. Tick **Require a pull request before merging** and set required approvals to **0**.
5. Tick **Require status checks to pass** → **Add checks** → type `checks` → pick it.
6. Click **Create**.
