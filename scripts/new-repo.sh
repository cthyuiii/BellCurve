#!/usr/bin/env bash
# Create a public repo from this template, clone it into the current
# directory, and apply the settings GitHub doesn't copy from templates.
# Usage: scripts/new-repo.sh <name> ["description"]
set -euo pipefail

name=${1:?usage: new-repo.sh <name> [description]}
description=${2:-}
template=cthyuiii/personal_dev_template
repo="$(gh api user --jq .login)/$name"
readme=$(<"$(dirname "$0")/README.template.md")
readme=${readme//'{{name}}'/"$name"}
readme=${readme//'{{repo}}'/"$repo"}
readme=${readme//'{{description}}'/"$description"}

gh repo create "$repo" --public --template "$template" --description "$description"
# Template generation is async; wait for the first commit before cloning.
until gh api "repos/$repo/commits?per_page=1" >/dev/null 2>&1; do sleep 2; done
gh repo clone "$repo" "$name"
cd "$name"

# Drop template-only files and the template's release history.
git rm -rq .devcontainer/image .github/workflows/build-image.yml scripts
git rm -q --ignore-unmatch CHANGELOG.md version.txt
echo '{ ".": "0.1.0" }' > .release-please-manifest.json
printf '%s\n' "$readme" > README.md
git add README.md .release-please-manifest.json
git commit -qm "chore: initialize from template"
git push -q

# Squash-only with the PR title as the commit (release-please reads it),
# plus secret scanning and push protection.
gh api -X PATCH "repos/$repo" --input - >/dev/null <<'EOF'
{
  "allow_squash_merge": true,
  "allow_merge_commit": false,
  "allow_rebase_merge": false,
  "delete_branch_on_merge": true,
  "squash_merge_commit_title": "PR_TITLE",
  "squash_merge_commit_message": "PR_BODY",
  "security_and_analysis": {
    "secret_scanning": { "status": "enabled" },
    "secret_scanning_push_protection": { "status": "enabled" }
  }
}
EOF

# Dependabot alerts + security fix PRs.
gh api -X PUT "repos/$repo/vulnerability-alerts"
gh api -X PUT "repos/$repo/automated-security-fixes"

# Read-only default token; let release-please open PRs.
gh api -X PUT "repos/$repo/actions/permissions/workflow" \
  -f default_workflow_permissions=read -F can_approve_pull_request_reviews=true

# CodeQL default setup: detects the repo's languages itself.
gh api -X PATCH "repos/$repo/code-scanning/default-setup" -f state=configured >/dev/null

# Protect main: PRs only, CI green, no force-push or deletion. Admins can
# bypass on a PR, needed for release-please PRs (GITHUB_TOKEN PRs don't run CI).
gh api -X POST "repos/$repo/rulesets" --input - >/dev/null <<'EOF'
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["~DEFAULT_BRANCH"], "exclude": [] } },
  "bypass_actors": [{ "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    {
      "type": "pull_request",
      "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["squash"]
      }
    },
    {
      "type": "required_status_checks",
      "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [{ "context": "lint" }, { "context": "test" }, { "context": "pr-title" }]
      }
    }
  ]
}
EOF

echo "Created https://github.com/$repo"
