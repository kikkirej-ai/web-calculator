# web-calculator — "Tally"

A small, client-only web calculator (TypeScript + Vite, no framework). Light and dark themes, full keyboard support.
Private repo; not published or deployed. *(Technical stub — the final docs are owned by the Technical Writer.)*

## Requirements
Node 24 (see `.nvmrc`; enforced via `engines`).

## Scripts
| Command | What it does |
|---|---|
| `npm ci` | install from the lockfile |
| `npm run dev` | dev server (CSP relaxed for HMR in dev only) |
| `npm run build` | typecheck + production build → `dist/` |
| `npm run preview` | serve `dist/` on :4173 |
| `npm test` | unit tests (Vitest) |
| `npm run test:e2e` | e2e tests (Playwright/Chromium, incl. axe); builds and serves automatically. First run: `npx playwright install chromium` |
| `npm run lint` / `npm run typecheck` | ESLint / `tsc` |

Release artifact: `npm ci && npm run build` → static bundle in `dist/`.

## Layout
- `src/calc/evaluator.ts` — tokenizer + shunting-yard evaluator (no `eval`/`Function`); standard precedence (2+3×4 = 14).
- `src/calc/format.ts` — display formatting (~12 significant digits, exponent form for long values).
- `src/calc/state.ts` — pure input reducer + view model.
- `src/keys.ts`, `src/main.ts`, `src/theme.ts` — keyboard map, DOM wiring, theme toggle.
- `public/theme-init.js` — applies the stored theme before first paint (external file because of the CSP).

## Security notes
CSP meta `default-src 'self'`; no network calls, no third-party scripts/fonts; dynamic text uses `textContent` only;
`localStorage` holds only the theme (`tally-theme`).
