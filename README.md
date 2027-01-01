# ASU Hockey Website

Fan site for ASU Sun Devils men's hockey, live at [forksuppucks.com](https://forksuppucks.com). It is a React frontend built with Vite and an Express backend in one Node.js project, deployed on Render.

## Getting started

You need Node.js 24.22.1, the version pinned in `.node-version`; `npm install` stops on any other version.

```bash
git clone https://github.com/mcholt907/asuhockeywebsite.git
cd asuhockeywebsite
npm install
cp .env.example .env
```

`npm install` also downloads the Chrome build that Puppeteer uses to prerender pages. The defaults in `.env.example` work for local development; [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) describes every variable.

Then start both servers, each in its own terminal:

```bash
node server.js   # Express backend on http://localhost:5000
npm start        # Vite dev server on http://localhost:3000
```

Open <http://localhost:3000>. The dev server forwards `/api/*` requests to the backend, so if you see `ECONNREFUSED` proxy errors, check that `node server.js` is running. To test the backend on its own, open <http://localhost:5000/api/news>, which returns JSON.

If port 5000 is already in use, set a different `PORT` in `.env` and change the `/api` proxy target in `vite.config.mjs` to match.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm start` | Vite dev server with hot reload |
| `npm run build` | Production build in `build/`, then prerenders every page |
| `npm run typecheck` | TypeScript check |
| `npm test` | React unit tests, run once (`npm run test:watch` to keep watching) |
| `npx jest --config jest.server.config.js` | Server unit tests, which `npm test` does not include |
| `npm run test:e2e:chromium` | Playwright end-to-end tests in Chromium (`npm run test:e2e` for all browsers) |
| `npm run refresh-data` | Refreshes the committed data files; see [Daily data refresh](#daily-data-refresh) |
| `npm run add-line-chart -- <image> <YYYY-MM-DD> "<Opponent>"` | Adds a game-day line chart to the Schedule page |
| `npm run carry-over-recruiting-class -- <season>` | Season rollover step; see [Season rollover](#season-rollover) |

Before the first end-to-end run, and after upgrading `@playwright/test`, install its browsers with `npx playwright install chromium firefox`. Playwright starts both servers itself.

GitHub Actions runs the build, both unit test suites and the Chromium end-to-end tests on every pull request to `main`. A separate `audit` job fails on `npm audit` advisories of moderate severity or higher; it isn't required for merging, so check it when it fails. Temporary exceptions, each with an end date, are listed in `scripts/check-audit.js`. It also runs the server tests on Windows, because the data refresh runner depends on them there.

## Render deployment

Use `npm ci && npm run build` as the Render build command and `node server.js`
as the start command. The committed lockfile makes dependency installation
repeatable. The `postinstall` script installs Puppeteer's matching Chrome once;
the build then prerenders all eight pages into `build/` for Express to serve.
If Render's dashboard overrides the Blueprint (`render.yaml`), set the same build command there.

Merging to `main` deploys. [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) covers creating the service and setting up the custom domain.

Vite keeps route bundles separate and caches Sentry in its own bundle while
initializing error tracking at startup. The `overrides` in `package.json` keep
transitive dependencies on patched releases until the packages that use them
update their own ranges.

## Daily data refresh

Elite Prospects blocks cloud-hosted servers, so alumni, transfer and recruiting data is committed to the repository as JSON, and production and prerendering read those files instead of requesting Elite Prospects. NCHC standings have a committed file too, as a fallback.

A dedicated Windows clone refreshes these four files every day at 06:00 local time and opens a pull request that merges automatically once CI passes:

- `data/asu_alumni_fallback.json`
- `data/asu_transfers_fallback.json`
- `data/asu_recruiting_fallback.json`
- `data/nchc_standings_fallback.json`

Each run executes `npm run refresh-data` and permits commits containing exactly those files. When validated data is unchanged, the run exits successfully without a commit or pull request.

Every dataset is tried even if an earlier one fails. The run publishes the ones that worked, lists the files it didn't update in the pull request and `.refresh-log.txt`, then reports an error to Sentry and exits with code 1. When nothing was refreshed, it opens no pull request.

### Refreshing manually

Run these from a machine on a residential connection:

```bash
npm run refresh-data        # all four files
npm run refresh-alumni      # alumni only
npm run refresh-transfers   # transfers only
npm run refresh-recruiting  # future team rosters only
npm run refresh-standings   # latest played-season NCHC table only
```

Each refresh validates its complete result before atomically replacing the previous file. The scrapes are direct and uncached, and never count cached or bundled data as a successful refresh, so any failure exits with an error and leaves the existing file in place. The three Elite Prospects refreshes retry 403 responses through headless Chrome by default. Recruiting and standings refuse to run when `NODE_ENV=production` or `IS_PRERENDER=true`.

### How the files are used

- `/api/recruits` reads the recruiting file. The roster also uses it, after `asu_hockey_data.json`, to fill in players' Elite Prospects links and shoots.
- Production scrapes standings from USCHO. It serves the standings file when USCHO has no current NCHC table or every overall record is `0-0-0`, and switches after the first completed game by any NCHC member.

### Installing the Windows runner

Install or replace the scheduled runner once from the primary repository, passing an existing readable environment file:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\install-refresh-runner.ps1 -EnvironmentFile C:\Users\farkh\asuhockeywebsite\.env
```

The installer requires Git, Node/npm, an authenticated GitHub CLI (`gh auth status`), and permission to register a Scheduled Task. It clones or updates an isolated runner, runs `npm ci`, copies the environment file without displaying its contents, writes the `.refresh-runner` safety marker, and registers `ASU Hockey Data Refresh` with wake, network, and missed-start handling. Never point the runner at the working repository, inside it, or at one of its parent directories.

The launcher uses the pinned portable Node installation, or the system installation at `%ProgramFiles%\nodejs` when the portable copy is absent. Both must pass the exact runtime verifier. `ASU_REFRESH_NODE_DIR` explicitly overrides this selection. After changing the Node pin, update the runner checkout and ensure a matching runtime is installed.

### Checking the runner

```powershell
Get-ScheduledTaskInfo -TaskName 'ASU Hockey Data Refresh'
```

Detailed runner output is appended to `.refresh-log.txt`. Launcher failures can occur before that log is opened, so also check `LastTaskResult`.

`scripts/ping-refresh-monitor.js` uses `SENTRY_DSN` (or the existing `REACT_APP_SENTRY_DSN`) to send verified check-ins and automatically configure Sentry's `hockey-daily-refresh` monitor: daily 06:00 America/Phoenix with a 12-hour missed-run grace period. This detects a PC that never runs the task, including launcher failures before logging starts. Unconfigured or rejected check-ins are logged as monitoring failures. A legacy `SENTRY_CRON_MONITOR_URL` is supported when no DSN is set.

### Production freshness monitoring

The separate `Production data freshness` GitHub Actions workflow checks the deployed `/api/status` every hour at minute 17 and can be run manually. It has no scraper or npm dependency installation and continues while the Windows PC is offline. Configure the repository Actions secret `SENTRY_DSN` using the same site's DSN. The check independently validates all eight dataset timestamps, rejects missing/unknown/stale data and old policies permitting more than 48 hours, and reports to Sentry's `hockey-production-freshness` monitor. Network, response, or monitoring failures also fail the GitHub job. An hourly monitor check-in has a 60-minute missed-run grace period to accommodate GitHub scheduling delays.

In Sentry, verify that both monitor incidents are connected to an enabled alert with your preferred notification recipient. Accepted ingest check-ins do not prove email delivery. Monitor administration and recipient settings require an authenticated Sentry session or a token with the appropriate permissions; the ingest DSN cannot read or change them.

Daily roster/alumni/transfers/recruiting datasets become stale after 48 hours; news/schedule/stats/standings retain their stricter 24-hour limit. `/api/status` disables HTTP caching, follows the source actually served, and treats unverified timestamps as unknown. Recruiting fallback files persist `{lastUpdated, recruiting}`; the API still returns the original season map. Checkout/deployment file times never count as proof of a scrape.

Visitors never see a stale-data warning: pages keep showing the last good data. To find out which dataset is behind, open the failed workflow run, which names it, or `/api/status`. The server also sends Sentry a warning naming each stale dataset at its daily 04:30 UTC cache maintenance (`server/cache/cache-maintenance.js`).

## Season rollover

Several season constants change together, and the recruiting data has to be refreshed in the same pull request. Follow the steps under "Season Rollover" in [CLAUDE.md](CLAUDE.md#season-rollover).

## More documentation

- [CLAUDE.md](CLAUDE.md) — architecture, data sources and working conventions
- [ENVIRONMENT_SETUP.md](ENVIRONMENT_SETUP.md) — environment variables
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md) — Render service and custom domain
- [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md)
- [Design system](docs/plans/2026-12-26-design-system.md) — spacing, type, color, shared components and how to add a page
- `docs/plans/` — design documents for past features
