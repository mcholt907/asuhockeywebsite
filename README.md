# ASU Hockey Website

React frontend built with Vite 8 and an Express backend, running on Node.js 24.22.1.

## Render deployment

Use `npm ci && npm run build` as the Render build command and `node server.js`
as the start command. The committed lockfile makes dependency installation
repeatable. The `postinstall` script installs Puppeteer's matching Chrome once;
the build then prerenders all seven routes into `build/` for Express to serve.
If Render's dashboard overrides the Blueprint, set the same build command there.

Vite keeps route bundles separate and caches Sentry in its own bundle while
initializing error tracking at startup. `npm audit --audit-level=moderate` runs
in CI. The `qs` override keeps Express's pinned query parser on a patched
6.x release until Express updates its own dependency.

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

## Daily data refresh

Four production fallback datasets are refreshed from a dedicated Windows clone every day at 06:00 local time. Install or replace the scheduled runner once from the primary repository, passing an existing readable environment file:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts\install-refresh-runner.ps1 -EnvironmentFile C:\Users\farkh\asuhockeywebsite\.env
```

The installer requires Git, Node/npm, an authenticated GitHub CLI (`gh auth status`), and permission to register a Scheduled Task. It clones or updates an isolated runner, runs `npm ci`, copies the environment file without displaying its contents, writes the `.refresh-runner` safety marker, and registers `ASU Hockey Data Refresh` with wake, network, and missed-start handling. Never point the runner at the working repository, inside it, or at one of its parent directories.

The launcher uses the pinned portable Node installation, or the system installation at `%ProgramFiles%\nodejs` when the portable copy is absent. Both must pass the exact runtime verifier. `ASU_REFRESH_NODE_DIR` explicitly overrides this selection. After changing the Node pin, update the runner checkout and ensure a matching runtime is installed; launcher failures can occur before `.refresh-log.txt` is opened, so also check `LastTaskResult`.

Each run executes `npm run refresh-data` and permits commits containing exactly these four generated files:

- `data/asu_alumni_fallback.json`
- `data/asu_transfers_fallback.json`
- `data/asu_recruiting_fallback.json`
- `data/nchc_standings_fallback.json`

Each refresh validates its complete snapshot before atomically replacing the previous fallback. Recruiting uses a direct all-season scrape that cannot recover from cache or fallback data, so any failed season makes the run fail without publishing a partial snapshot. When validated data is unchanged, the run exits successfully without a commit or pull request.

Inspect the latest task result with:

```powershell
Get-ScheduledTaskInfo -TaskName 'ASU Hockey Data Refresh'
```

Detailed runner output is appended to `.refresh-log.txt`. `scripts/ping-refresh-monitor.js` uses `SENTRY_DSN` (or the existing `REACT_APP_SENTRY_DSN`) to send verified check-ins and automatically configure Sentry's `hockey-daily-refresh` monitor: daily 06:00 America/Phoenix with a 12-hour missed-run grace period. This detects a PC that never runs the task, including launcher failures before logging starts. Unconfigured or rejected check-ins are logged as monitoring failures. A legacy `SENTRY_CRON_MONITOR_URL` is supported when no DSN is set.

### Production freshness monitoring

The separate `Production data freshness` GitHub Actions workflow checks the deployed `/api/status` every hour at minute 17 and can be run manually. It has no scraper or npm dependency installation and continues while the Windows PC is offline. Configure the repository Actions secret `SENTRY_DSN` using the same site's DSN. The check independently validates all eight dataset timestamps, rejects missing/unknown/stale data and old policies permitting more than 48 hours, and reports to Sentry's `hockey-production-freshness` monitor. Network, response, or monitoring failures also fail the GitHub job. An hourly monitor check-in has a 60-minute missed-run grace period to accommodate GitHub scheduling delays.

In Sentry, verify that both monitor incidents are connected to an enabled alert with your preferred notification recipient. Accepted ingest check-ins do not prove email delivery. Monitor administration and recipient settings require an authenticated Sentry session or a token with the appropriate permissions; the ingest DSN cannot read or change them.

Daily roster/alumni/transfers/recruiting datasets become stale after 48 hours; news/schedule/stats/standings retain their stricter 24-hour limit. `/api/status` disables HTTP caching, follows the source actually served, and treats unverified timestamps as unknown. Recruiting fallback files persist `{lastUpdated, recruiting}`; the API still returns the original season map. Checkout/deployment file times never count as proof of a scrape. Transfer and alumni publishing require direct live scrapes, preserving previous snapshots on failure.

Affected pages display a warning with the actual last-checked time while retaining the last good data. A failed freshness request shows that verification is unavailable. Healthy routes and the static analytics prototype have no warning.

At season rollover, update `config.FUTURE_SEASONS` in `config/scraper-config.js` so recruiting refreshes query the intended future classes.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)

## Data Refresh

Elite Prospects data for alumni, transfers, and projected future teams is bundled in the repository as fallback JSON. Production and prerendering read these bundled files instead of making Elite Prospects requests. The projected Arizona State future-team seasons currently tracked are `2027-28` and `2028-29`.

Run the following from a local machine to refresh the bundled data:

```bash
npm run refresh-data        # all bundled fallbacks
npm run refresh-alumni      # alumni only
npm run refresh-transfers   # transfers only
npm run refresh-recruiting  # projected future team rosters only
npm run refresh-standings   # latest played-season NCHC table only
```

`/api/recruits` reads `data/asu_recruiting_fallback.json`. The roster also uses that snapshot, after `asu_hockey_data.json`, to fill in players' EliteProspects links and shoots. At season rollover, run `npm run carry-over-recruiting-class -- <arriving season>` before changing `FUTURE_SEASONS`, so the arriving class keeps its links once the snapshot drops it.

Production serves `data/nchc_standings_fallback.json` when USCHO has no current NCHC table or every overall record is `0-0-0`, and switches after the first completed game by any NCHC member.

`npm run refresh-alumni` and `npm run refresh-recruiting` perform direct, uncached scrapes and enable Puppeteer request fallback by default, allowing a residential machine to retry Elite Prospects 403 responses through headless Chrome. They never treat cached or bundled data as a successful live refresh. The recruiting command refuses to run when `NODE_ENV=production` or `IS_PRERENDER=true`, preserving the existing bundled snapshot in those environments.
