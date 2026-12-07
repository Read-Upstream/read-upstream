#!/usr/bin/env bash
# Merge a pull request the Read Upstream way: bring main into the branch,
# wait for the `checks` CI run on the new head to pass, then squash-merge.
# Usage: ops/land.sh <pr-number> [owner/repo]
set -euo pipefail
PR="${1:?usage: ops/land.sh <pr-number> [owner/repo]}"
REPO="${2:-Read-Upstream/read-upstream}"
TIMEOUT="${LAND_TIMEOUT:-900}"

pr_json=$(gh api "repos/$REPO/pulls/$PR")
state=$(jq -r .state <<<"$pr_json")
[ "$state" = open ] || { echo "PR #$PR is $state"; exit 1; }
branch=$(jq -r .head.ref <<<"$pr_json")
base=$(jq -r .base.ref <<<"$pr_json")

echo "Merging $base into $branch (no-op if already up to date)"
if ! out=$(gh api -X POST "repos/$REPO/merges" -f base="$branch" -f head="$base" 2>&1); then
  if grep -q "409\|Merge conflict" <<<"$out"; then
    echo "Merge conflict between $base and $branch: resolve it on the branch first"
  else
    echo "Could not merge $base into $branch: $out"
  fi
  exit 1
fi

sleep 5
sha=$(gh api "repos/$REPO/pulls/$PR" --jq .head.sha)
echo "Waiting for checks on $sha"
deadline=$(( $(date +%s) + TIMEOUT ))
while :; do
  run=$(gh api "repos/$REPO/commits/$sha/check-runs?check_name=checks&per_page=100" \
    --jq '.check_runs | sort_by(.started_at) | last // {} | "\(.status) \(.conclusion)"')
  case "$run" in
    "completed success") echo "checks passed"; break ;;
    completed*) echo "checks failed: $run"; exit 1 ;;
  esac
  [ "$(date +%s)" -lt "$deadline" ] || { echo "Timed out waiting for checks ($run)"; exit 1; }
  sleep 15
done

gh api -X PUT "repos/$REPO/pulls/$PR/merge" -f merge_method=squash -f sha="$sha" --jq .message
