# BellCurve

> [!NOTE]
> WIP, remove this note when project is ready.

Pixel-style GPA calculator: any scale, modules by semester, pass/fail, target and graduation planner.

---

## Project Scope

<!-- What this project covers (and doesn't); link docs/ here once it exists. -->

## Usage

```sh
pre-commit run --all-files   # lint and format every file
```

<!-- Add the project's build, test and run commands here; keep them in sync with AGENTS.md. -->

## Getting Started

### Prerequisites

- [Git](https://github.com/git-guides/install-git) (fully set-up)
- [Docker/Podman](https://docs.docker.com/engine/install/)
- [VS Code](https://code.visualstudio.com/download)
  - [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension

> [!WARNING]
> Do not use GitHub Desktop! All interactions (files, git, runtime, etc.) should be done through the Dev Container within VS Code.

### Installation

1. Clone the repo

   ```sh
   git clone git@github.com:cthyuiii/BellCurve.git
   ```

2. Open the repository in VS Code

   ```sh
   code BellCurve/
   ```

3. Click on the "Re-open in Dev Container" prompt (this also installs the pre-commit hooks)
4. Start working!

## Developer Tooling

- Dev Containers
  - Standardised developer environment
- Pre-Commit
  - Run linting and formatting for all files during git commit
- GitHub Actions
  - CI (lint and tests), release-please, stale issues, CodeQL
  - PR titles must be [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `chore:`)
