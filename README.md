# personal_dev_template

Template for new GitHub repos: a universal dev container plus CI, linting,
releases, security and AI-agent context.

## Create a repo

```bash
cd ~/Desktop/project
./personal_dev_template/scripts/new-repo.sh my-app "What my-app does"
```

This creates `cthyuiii/my-app` (public) from this template, clones it, removes
the template-only files, writes a starter README from
[`scripts/README.template.md`](scripts/README.template.md), and applies the settings GitHub doesn't copy from
templates (see [Repo settings](#repo-settings)). The GitHub "Use this template"
button also works but skips those settings.

## What new repos get

| File | Purpose |
| --- | --- |
| `.devcontainer/devcontainer.json` | Uses the prebuilt `ghcr.io/cthyuiii/universal` image + shared Claude login |
| `.github/workflows/ci.yml` | `lint` (pre-commit) and `test` (per language, runs only if its manifest exists) |
| `.pre-commit-config.yaml`, `ruff.toml` | ruff check + format, shellcheck, actionlint, gitleaks, whitespace/YAML/TOML checks |
| `.github/workflows/pr-title.yml` | Fails PRs whose title isn't a Conventional Commit |
| `.github/workflows/release-please.yml`, `release-please-config.json`, `.release-please-manifest.json` | Release PRs, `CHANGELOG.md`, tags and GitHub releases (`simple` type, starting from 0.1.0) |
| `.github/workflows/stale.yml` | Marks issues/PRs stale after 60 days, closes 14 days later; `pinned`/`security` exempt |
| `.github/dependabot.yml` | Weekly updates for Actions, dev container and pre-commit hooks |
| `.coderabbit.yaml` | AI PR reviews |
| `.github/ISSUE_TEMPLATE/`, `pull_request_template.md` | Bug/feature forms, PR checklist |
| `AGENTS.md`, `CLAUDE.md` | AI agent context; `CLAUDE.md` imports `AGENTS.md` |

The `test` job covers `pyproject.toml` (uv + pytest), `package.json` (npm lint +
test), `go.mod` (gofmt, vet, test), `Cargo.toml` (fmt, clippy, test), `pom.xml`
/ `gradlew` (Java 21) and `CMakeLists.txt` (cmake + ctest).

## Repo settings

Applied by `new-repo.sh`:

- Squash merge only, PR title as the commit message, delete branch on merge
- Secret scanning + push protection
- Dependabot alerts + security update PRs
- CodeQL default setup (detects languages itself)
- Actions token read-only by default; Actions may create PRs (for release-please)
- Ruleset on `main`: PR required, `lint`/`test`/`pr-title` must pass, no force-push or deletion

## One-time setup

1. **Make the image public.** After the first `build-image` run finishes
   (Actions tab), open
   [the package settings](https://github.com/users/cthyuiii/packages/container/universal/settings),
   scroll to **Danger Zone → Change visibility**, choose **Public** and type
   `universal` to confirm. This can't be undone; the image holds no secrets.
2. **CodeRabbit.** Install the [CodeRabbit GitHub App](https://github.com/apps/coderabbitai)
   with **All repositories** access, so repos made by `new-repo.sh` are covered.
   Check it at [github.com/settings/installations](https://github.com/settings/installations).
   It's working when a new PR gets a CodeRabbit summary comment within a few minutes.
3. **Claude Code login.** Nothing to install. The first time you run `claude` in
   any dev container, log in; it's saved in the `claude-credentials` Docker
   volume, which every dev container on the machine shares. This is separate
   from your Mac's own Claude login (macOS keeps that in the Keychain). To log
   out everywhere: `docker volume rm claude-credentials` (stop the containers first).

## Notes

- **release-please PRs don't trigger CI** (PRs opened with `GITHUB_TOKEN` never
  do), so merge them with the ruleset bypass checkbox.
- **New language?** Copy the commented block in `dependabot.yml` for its package
  manager. CodeQL picks up interpreted languages automatically; for Java or
  C/C++, add them under Settings → Code security → CodeQL → Edit.
- **Template-only files** (`.devcontainer/image/`, `build-image.yml`, `scripts/`)
  are removed from new repos. The image is built natively for amd64 and arm64
  (Apple Silicon), weekly and on changes to `.devcontainer/image/`.
