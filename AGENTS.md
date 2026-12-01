# AGENTS.md

Context for AI coding agents (Claude Code, Codex, Copilot, CodeRabbit). Keep it
short and current; update it in the same PR that changes a command or convention.

## Project

<!-- What this repo is, who uses it, and the main entry points. -->

## Environment

- Dev container: `.devcontainer/devcontainer.json` uses `ghcr.io/cthyuiii/universal`
  (Python 3.14 + uv, Node LTS, Go, Rust, Java 21, C/C++, gh, Claude Code).
- Use `uv` for Python (`uv add`, `uv run`), never bare `pip install`.

## Commands

- Lint everything: `pre-commit run --all-files`
- Tests: see the `test` job in `.github/workflows/ci.yml`; run the step for the
  language you touched (e.g. `uv run pytest`, `npm test`, `go test ./...`, `cargo test`).

## Conventions

- PR titles are Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`,
  `feat!:` for breaking). PRs are squash-merged, so the title is the commit.
- release-please owns `CHANGELOG.md`, `version.txt` and `.release-please-manifest.json`;
  don't edit them by hand.
- Ruff rules live in `ruff.toml`.
- Keep changes small and focused; add or update tests with behavior changes.

## Boundaries

- Never commit secrets, `.env` files, or credentials (gitleaks and push protection will block them).
- Don't edit `.github/workflows/` or repo settings unless the task is about CI.
