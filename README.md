# Tally — web calculator

Tally is a small calculator that runs entirely in your browser. It has light and dark themes and full keyboard support. There is no backend, no network access and no configuration. It is built with TypeScript and Vite, with no framework.

See [docs/usage.md](docs/usage.md) for how to use it and [CHANGELOG.md](CHANGELOG.md) for release notes.

## Prerequisites

- Node.js 24 (see `.nvmrc`; `package.json` requires `>=24.0.0 <25`)
- npm (bundled with Node)

## Install

```sh
npm ci
```

## Configure

Nothing to configure. The only thing stored in the browser is your theme choice (`localStorage` key `tally-theme`).

## Run

```sh
npm run dev
```

Open the URL Vite prints (by default http://localhost:5173).

To serve the production build locally, run `npm run build` and then `npm run preview` (http://localhost:4173).

## Test

| Command | What it does |
|---|---|
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end and accessibility tests (Playwright + axe). It builds and serves the app itself. On first use, run `npx playwright install chromium`. |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript type check |

## Build and release

From the release tag (for example `v1.0.0`):

```sh
git checkout v1.0.0
npm ci && npm run build
```

The output is a static site in `dist/`. Serve it from any static web host. The public site (https://kikkirej-ai.github.io/web-calculator/) is deployed automatically from `main`; see [docs/deployment.md](docs/deployment.md).

## Project layout

- `src/calc/evaluator.ts`: tokenizer and evaluator (no `eval`), standard operator precedence
- `src/calc/format.ts`: display formatting
- `src/calc/state.ts`: input handling and display state
- `src/keys.ts`, `src/main.ts`, `src/theme.ts`: keyboard map, page wiring, theme toggle
- `public/theme-init.js`: applies the saved theme before first paint

## Security notes

The page sets a Content-Security-Policy of `default-src 'self'`. It makes no network calls and loads no third-party scripts or fonts.
