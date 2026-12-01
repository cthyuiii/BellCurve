# BellCurve

A pixel-style GPA calculator that works with your school's own grading scale.

**[Open BellCurve →](https://cthyuiii.github.io/BellCurve/)**

![BellCurve in dark mode, showing the scale setup, a semester of modules, the cumulative GPA readout and the planner](docs/images/hero-dark.png)

## Features

- **Any GPA scale:** 4.0, 5.0, or a custom maximum.
- **Your school's grade table:** start from a preset and edit the grades, grade points and minimum percentages to match your school.
- **Modules by semester:** enter each module's credits and grade to get a GPA for every semester and a cumulative GPA.
- **Pass/fail modules:** S (pass) and U (fail) modules count toward credits but never toward GPA.
- **Earlier results:** add a GPA you already have and the credits it covers, instead of entering every past module.
- **Assessment breakdowns:** list a module's quizzes, CA and exams to see your running %, the score you need on the rest for each grade, and an automatic grade once everything is in.
- **Planner:** see the average you need this term, or over the rest of your degree, to reach a target GPA.
- **Private:** everything is saved in your browser. There are no accounts and no server.
- **Dark by default,** with a light mode.

### Assessment breakdown

Open a module's breakdown with the bars button next to its grade. Enter each assessment's weight and your score, and leave scores blank for assessments you haven't taken yet. BellCurve shows:

- the % you've banked so far,
- the average you need on the remaining assessments for each grade, plus which grades are out of reach and which are already secured,
- the module's grade once every score is in, using the Min % cutoffs in your grade table.

You can still pick the grade by hand. Doing so overrides the breakdown.

![An open assessment breakdown: Quiz 20% scored 90, CA 30% scored 80, Final exam 50% not yet taken, with the average needed on the final for each grade](docs/images/breakdown.png)

### Planner

<img src="docs/images/planner.png" alt="Cumulative GPA readout with a block meter, per-semester GPAs, and the planner showing the average needed this term and to graduate" width="360" align="right">

Set a target GPA to find out:

- **This term:** the average you need across the modules you're still taking. Those are the modules whose grade is still `--`.
- **To graduate:** the average you need across the credits you have left, given the total credits your degree requires.

If a target can no longer be reached, BellCurve says so plainly instead of showing a number above the scale. If you'll reach it even with zero grade points from here, it says that too.

<br clear="right">

### Grade table

The presets are typical examples, not any particular school's policy. Change any label, point value or Min % to match your school's table.

![The scale panel with the grade table open, showing each grade's points and minimum percentage](docs/images/grade-table.png)

### Light mode and mobile

<p>
  <img src="docs/images/hero-light.png" alt="BellCurve in light mode" width="68%">
  <img src="docs/images/mobile.png" alt="BellCurve on a phone, with a fixed GPA bar at the bottom" width="28%">
</p>

## How it calculates

| Value | Formula |
| --- | --- |
| GPA | Σ(credits × grade points) ÷ Σ(credits), counting graded modules only. Pass/fail and ungraded modules are excluded. |
| Credits earned | Credits from modules with a grade above 0 points, plus S modules. |
| Average needed | (target × (credits counted + remaining credits) − points so far) ÷ remaining credits |
| Module % | Σ(weight × score) across assessments, with weights adding to 100% |
| Needed on remaining assessments | (grade's Min % − % banked) ÷ remaining weight |

The graduation planner assumes every remaining credit will be graded, not pass/fail.

## Tech stack

- [Svelte 5](https://svelte.dev/) and [TypeScript](https://www.typescriptlang.org/), built with [Vite](https://vite.dev/).
- Plain CSS with design tokens. No UI or CSS framework.
- The [VT323](https://fonts.google.com/specimen/VT323) pixel font, self-hosted through `@fontsource/vt323`.
- `localStorage` for saving data.
- GitHub Actions and GitHub Pages for hosting.

## Development

### Prerequisites

Use either:

- **The Dev Container (recommended):** [Docker/Podman](https://docs.docker.com/engine/install/), [VS Code](https://code.visualstudio.com/download) and the [Dev Containers](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers) extension. It includes Node and pre-commit.
- **A local setup:** Node 22 or later (`.nvmrc` pins 22, so `nvm use` works) and [pre-commit](https://pre-commit.com/).

### Getting started

```sh
git clone git@github.com:cthyuiii/BellCurve.git
cd BellCurve
npm ci
npm run dev
```

The dev server runs at <http://localhost:5173> and reloads as you edit.

### Commands

```sh
npm run dev       # dev server with hot reload
npm test          # GPA and breakdown math tests (node --test)
npm run check     # Svelte + TypeScript type check
npm run build     # production build into dist/
npm run preview   # serve dist/ at http://localhost:4173
pre-commit run --all-files   # lint and format every file, as CI does
```

### Project layout

```text
src/
  App.svelte        page: scale, semesters, readout, planner
  Breakdown.svelte  per-module assessment breakdown
  Icon.svelte       pixel icons drawn from 7×7 grids
  app.css           design tokens and styles (dark + light)
  lib/gpa.ts        all GPA, planner and breakdown math
  lib/gpa.test.ts   tests for that math
.github/workflows/deploy.yml   build and deploy to GitHub Pages
```

## Deployment

Every push to `main` runs [`deploy.yml`](.github/workflows/deploy.yml), which tests and builds the site, then publishes `dist/` to GitHub Pages. If the tests fail, nothing is published. The Vite base is relative (`./`), so the build works at the `/BellCurve/` path.

The repo's one-time setup: Settings → Pages → Source → **GitHub Actions**.

## Contributing

- PR titles follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `ci:`, `chore:`). PRs are squash-merged, so the title becomes the commit message, and release-please builds the changelog and releases from it.
- CI runs pre-commit (lint) and `npm test` on every PR.

## Credits

The visual style is inspired by [krillion.io](https://krillion.io). BellCurve shares none of its branding or assets. The VT323 font is by Peter Hull and licensed under the SIL Open Font License.
