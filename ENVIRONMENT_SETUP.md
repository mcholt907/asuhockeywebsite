# Environment Variables

## Local setup

```bash
cp .env.example .env
```

The values in `.env.example` work for local development as they are. Restart `node server.js` or `npm start` after changing `.env`. It is gitignored; never commit it.

**Which processes read `.env`:**

- `node server.js` reads `.env` and no other file. It ignores `.env.local`, `.env.development.local` and `.env.production.local`.
- Vite (`npm start`, `npm run build`) also reads `.env`, but only variables starting with `VITE_` reach the browser. They are built into the public JavaScript bundle, so never put a secret in one.
- The `npm run refresh-*` scripts do not read `.env`. Set variables for them in the shell.

A variable already set in the shell takes precedence over `.env`.

`.env.example` sets `NODE_ENV=development`, which also makes a local `npm run build` produce a larger development bundle. To build what production serves, set it in the shell first:

```bash
NODE_ENV=production npm run build                     # macOS, Linux, Git Bash
```

```powershell
$env:NODE_ENV = 'production'; npm run build           # PowerShell; run Remove-Item Env:NODE_ENV afterwards
```

## Production

Production does not use a `.env` file. `render.yaml` sets `NODE_VERSION`, `PUPPETEER_CACHE_DIR`, `NODE_ENV` and `PORT`. Set everything else, including `CORS_ORIGINS`, under **Environment** for the service in the Render dashboard. `VITE_` variables are read during the build, so changing one needs a new deploy.

## Reference

Every variable is optional and falls back to the default shown.

### Server

| Variable | Default | Purpose |
|----------|---------|---------|
| `NODE_ENV` | unset (development behavior) | `production` forces HTTPS, serves the committed Elite Prospects data, and lowers Sentry sampling |
| `PORT` | `5000` | Express port. The Vite proxy expects 5000, so if you change it locally, change `vite.config.mjs` too |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:3001`; none in production | Comma-separated origins allowed to call the API from another site |
| `RATE_LIMIT_WINDOW_MS` | `900000` (15 minutes) | Rate limit window for `/api/*` |
| `RATE_LIMIT_MAX` | `100` | Requests allowed per IP address in each window |
| `SITE_BASE_URL` | `https://forksuppucks.com` | Public origin used in the sitemap and prerendered pages, and by the production freshness check |

### Browser

| Variable | Default | Purpose |
|----------|---------|---------|
| `VITE_API_URL` | `/api` | API base URL. The default works locally and in production |
| `VITE_SENTRY_DSN` | unset | Turns on Sentry error tracking in the browser |

### Error tracking and monitoring

| Variable | Default | Purpose |
|----------|---------|---------|
| `REACT_APP_SENTRY_DSN` | unset | Sentry DSN for the Express server. Despite its name, the browser does not use it |
| `SENTRY_DSN` | `REACT_APP_SENTRY_DSN` | Sentry DSN for the data refresh check-ins. The hourly freshness workflow needs it as a GitHub Actions secret, with no fallback |
| `SENTRY_CRON_MONITOR_URL` | unset | Legacy check-in URL, used only when neither DSN is set |

### Scraping

| Variable | Default | Purpose |
|----------|---------|---------|
| `ALUMNI_SCRAPE_LIVE`, `TRANSFER_SCRAPE_LIVE` | unset | `true` scrapes Elite Prospects even in production or prerender mode, which normally serve the committed data |
| `USCHO_SCRAPE_LIVE` | unset | `true` scrapes USCHO during prerender and end-to-end runs, which normally skip it |
| `SCRAPER_PUPPETEER_FALLBACK` | off for the server; on for the Elite Prospects refresh scripts | `true` retries 403 responses through headless Chrome |
| `REQUEST_TIMEOUT_MS` | `30000` | Timeout for each request |
| `MAX_RETRIES` | `3` | Retries after a failed request |
| `RETRY_INITIAL_DELAY_MS`, `RETRY_MAX_DELAY_MS` | `1000`, `10000` | First and longest wait between retries |
| `REQUEST_DELAY_MS` | `1000` | Pause between consecutive requests when a scraper fetches several pages |
| `USER_AGENT` | a desktop Chrome string | User agent sent to scraped sites |

### Cache

| Variable | Default |
|----------|---------|
| `CACHE_DURATION_NEWS_MS` | `3600000` (1 hour) |
| `CACHE_DURATION_SCHEDULE_MS` | `7200000` (2 hours) |
| `CACHE_DURATION_STATS_MS` | `7200000` (2 hours) |
| `CACHE_DURATION_STANDINGS_MS` | `7200000` (2 hours) |
| `CACHE_DURATION_ROSTER_MS` | `86400000` (24 hours) |

`CACHE_DIR` moves the cache itself, which defaults to `server/cache/data`.

### Season overrides

Use these to try another season locally. For the real rollover, change the defaults in `config/scraper-config.js` by following "Season Rollover" in [CLAUDE.md](CLAUDE.md#season-rollover).

| Variable | Example | Applies to |
|----------|---------|------------|
| `CURRENT_SEASON` | `2026-2027` | Standings |
| `CURRENT_SEASON_YEAR` | `2026` | Schedule |
| `STATS_SEASON` | `20262027` | Player stats |

### Set by scripts

You don't normally set these yourself.

| Variable | Set by | Purpose |
|----------|--------|---------|
| `IS_PRERENDER` | the build's prerender step and Playwright | Serves committed data instead of live Elite Prospects and USCHO requests, and turns off the scheduler. If you run end-to-end tests against a server you started, set it to `true` on that server |
| `PUPPETEER_CACHE_DIR` | `render.yaml` | Where Puppeteer installs Chrome; defaults to `.cache/puppeteer` |

## Troubleshooting

- **CORS errors:** check that `CORS_ORIGINS` contains the frontend's exact origin, including `https://`, with no trailing slash.
- **429 Too Many Requests:** the rate limit is working. Raise `RATE_LIMIT_MAX` in `.env` if it gets in the way during development.
- **A change to `.env` has no effect:** restart the process, and check that the shell doesn't already set the variable.
