# Deployment

The public site, https://kikkirej-ai.github.io/web-calculator/, always serves the latest `main`.

## How it works
1. A commit lands on `main`; the **CI** workflow (`.github/workflows/ci.yml`) runs lint, typecheck, unit tests, build and e2e tests.
2. If CI succeeds, the **Deploy to GitHub Pages** workflow (`.github/workflows/deploy-pages.yml`) starts. It checks out that exact commit, runs `npm ci && npm run build` and publishes `dist/` to GitHub Pages.
3. If CI fails, nothing is deployed and the site keeps the previous version.

Only a successful CI run on a push to `main` can trigger a deploy. Pull requests never deploy.

## Permissions
The workflow defaults to `contents: read`. Only the `deploy` job gets `pages: write` and `id-token: write`, which GitHub Pages requires. It uses no secrets and no stored tokens. Actions are pinned to full commit SHAs.

## Operations
- **Check the live version:** open the latest run of "Deploy to GitHub Pages" in the Actions tab; it shows the deployed commit and URL.
- **Roll back:** revert the bad commit on `main`; the revert deploys through the same path.
- **Re-deploy without a change:** re-run the failed or latest "Deploy to GitHub Pages" run from the Actions tab.
- Pages must be set to *Source: GitHub Actions* in the repository settings.
