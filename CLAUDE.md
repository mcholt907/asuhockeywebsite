# CLAUDE.md

ASU Hockey fan site (forksuppucks.com): a React frontend (Vite) and an Express backend in one Node.js project, deployed on Render.

## Working Preferences

- Default to action on clear, scoped requests; ask only when something is truly ambiguous.
- Don't ask permission for routine operations (reading project files, file edits, git commits). Batch related operations rather than prompting for each step.

### Checking your work

- Run the tests for what you changed, once. Run both Jest suites once at the end. CI repeats them on every PR and adds the build, the server suite on Windows and the Chromium E2E tests. Its `audit` job (`scripts/check-audit.js`, which runs `npm audit`) isn't required for merging; if it fails, tell me which advisory and whether a safe fix exists. The script lists temporary exceptions with end dates: don't add or extend one without asking me, and remove it once the fix is in.
- Don't benchmark, compare old and new, or re-run passing tests unless I ask. Visual fixes are the exception: they need the before and after screenshots described under Frontend.
- For content-only changes (articles, line charts, docs), skip the build and full suites; the skill's own check is enough.
- For a bug that's hard to reproduce, or a risky change (scrapers, caching, data refresh, deployment), check as much as you need to.

## Git & PR Workflow

- Group related changes into logical commits with clear messages.
- After implementation: build, commit, push, then open a PR with `gh`.
- Auto-merge PRs (squash) when CI passes.
- Prefer clean cherry-picks, verify branch state before merging to avoid duplicate commits, and confirm no fix is orphaned before auto-merging a PR.
- Before implementing a larger feature, add a plan to `docs/plans/`.
- After a major architectural change, update this file, the design docs in `docs/plans/`, and MEMORY.md if this machine has one (it isn't in the repository).

## Environments

Local development is on Windows/PowerShell. Render, most CI jobs and cloud Claude Code sessions run Linux.

On the Windows machine:

- Account for path translation in bash commands.
- After installing a CLI tool (e.g. gh), a new shell may be needed for the PATH refresh.
- Batch and pre-approve routine PowerShell commands where possible to minimize permission prompts.

In a cloud session:

- `npm ci` refuses any Node version other than the one in `.node-version`. If the container's differs, use `npm ci --ignore-scripts`; both Jest suites and the build still work.
- That skips Puppeteer's Chrome download, so point the build at the preinstalled browser: `PUPPETEER_EXECUTABLE_PATH=/opt/pw-browsers/chromium npm run build`.
- The repository's Playwright version doesn't find that browser by default. In your own scripts, launch with `executablePath: '/opt/pw-browsers/chromium'`; leave the E2E browser tests to CI.
- The network may block the scraped sites. Pages that then load or prerender without live data are not a bug in your change.

## Commands

```bash
npm start          # Vite dev server on :3000 (proxies /api/* to :5000)
node server.js     # Express backend on :5000; run in a second terminal

npm run build      # Outputs to build/ (gitignored); postbuild prerenders via Puppeteer
npm run typecheck

npm test                                              # React unit tests (src/**/__tests__/)
npm test -- --testPathPatterns="UpcomingGames"        # One file
npx jest --config jest.server.config.js               # Server tests (__tests__/)

npm run test:e2e:chromium              # E2E (tests/), Chromium only
npm run test:e2e                       # E2E, all browsers
npx playwright test tests/api.spec.ts  # One E2E file
```

- The two Jest configs are separate: `npm test` does not run the server tests.
- Playwright starts both servers itself, with `IS_PRERENDER=true` on the backend. If you reuse a running `node server.js`, set that variable on it too, or the tests scrape EliteProspects live.
- `npm install` does not download Playwright's browsers. On the Windows machine, run `npx playwright install chromium firefox` after cloning or after a `@playwright/test` upgrade; otherwise E2E tests fail with "Executable doesn't exist".

## Architecture

1. `server/scrapers/` — one module per dataset (`news`, `schedule`, `stats`, `standings`, `roster`, `transfers`, `alumni`, `recruiting`), using axios + cheerio against thesundevils.com's website-api, collegehockeynews.com (CHN), uscho.com and eliteprospects.com. All are built on `create-cached-scraper.js`, which owns cache checks, stale-while-revalidate, request coalescing, validation and stale/fallback recovery. Individual scrapers do not add their own coalescing.
2. `server/cache/` — file cache at `server/cache/data/`, plus `data-status.js` (per-dataset freshness) and `cache-maintenance.js` (prunes abandoned files, warns Sentry about stale datasets).
3. `server/scheduler.js` — node-cron jobs that pre-warm the cache at startup, twice daily (news, schedule, stats, standings), daily (roster, alumni, transfers) and after weekend games.
4. `server.js` — thin entry point (dotenv, Sentry, scheduler, listen). Middleware and static `build/` serving live in `server/app.js`; the `/api/*` handlers are a thin router in `server/routes/api.js`. `/api/status` reports each dataset's age, source and state.
5. `src/services/api.ts` → React Query hooks in `src/hooks/queries/` → `src/pages/`. Routes are in `src/App.jsx`.

`config/scraper-config.js` holds the season constants, retry settings, source URLs and cache durations. The EliteProspects scrapers (`alumni`, `transfers`, `recruiting`) are the exception: their URLs and 24-hour cache durations are in their own modules.

**Where page data comes from, when it isn't simply a scrape:**

- `/roster` — `server/services/roster-service.js` merges the live CHN roster with EliteProspects links and shoots, matched by player name from `asu_hockey_data.json` (`roster`, then `recruiting`), then `data/asu_recruiting_fallback.json`. Its `determineNationality()` infers country from the hometown string; the flag shown is `public/assets/flags/<code>.svg`.
- `/recruiting` — in production and prerender builds, the validated `data/asu_recruiting_fallback.json` snapshot only. A local `node server.js` scrapes EliteProspects and falls back to the snapshot.
- `/news` — scraped articles plus `manual_news` from `asu_hockey_data.json`.
- `/schedule` — **Lines** links come from `src/data/lineCharts.json`, which maps a game date to an image under `public/assets/line-charts/`.
- `/schedule` — `config/schedule-corrections.js` patches known mistakes in ASU's own schedule listing (times, venues, a missing game) for the current season; its header explains the rules.
- `/analytics` — the schedule and stats queries plus hand-checked files: `src/data/boxScores.js` (current season; its header explains how to add a game) and `src/data/analyticsSnapshot.js` (2025–26 archive).

### Static data file

`asu_hockey_data.json` holds `manual_news`, `roster` (curated past and current players) and `recruiting` (players who arrived since `roster` was curated, by class year). The site reads only `name`, `player_link` and `shoots` from the player entries.

Use the skills to edit this content: `/add-article`, `/manage-recruit`, `/add-line-chart`.

## Data Refresh

EliteProspects returns 403 to cloud-hosted IPs, so production serves committed snapshots instead of scraping it. A dedicated residential Windows clone refreshes four committed files every day at 06:00 and opens an auto-merging PR from `auto/data-refresh`:

- `data/asu_alumni_fallback.json`
- `data/asu_transfers_fallback.json`
- `data/asu_recruiting_fallback.json`
- `data/nchc_standings_fallback.json`

These are generated, so a hand edit is lost at the next refresh. To refresh manually from the Windows machine:

```bash
npm run refresh-data        # All four
npm run refresh-recruiting  # Or -alumni, -transfers, -standings
```

- The scripts validate the result before atomically replacing a file. An empty, malformed or partial scrape exits non-zero and leaves the existing JSON untouched.
- One failing dataset doesn't hold back the others: the runner publishes those that worked, then reports the run as failed to Sentry. The PR body lists the files it didn't update.
- EliteProspects also blocks plain axios from residential IPs, so its three refresh scripts enable `SCRAPER_PUPPETEER_FALLBACK` by default to retry through headless Chrome.
- Production scrapes USCHO live and serves the standings fallback until the new season has a played game. Prerender builds and E2E runs (`IS_PRERENDER=true`) skip it and use the standings fallback; `USCHO_SCRAPE_LIVE=true` forces it (`server/lib/uscho-mode.js`).
- Never point the refresh runner at the working repository, inside it, or at one of its parent directories.

README.md ("Daily data refresh") covers installing the runner, its logs, and the two Sentry monitors that alert when a refresh or production data goes stale.

## Season Rollover

1. Run `npm run carry-over-recruiting-class -- <arriving season>` (for example `2027-2028`). It copies that class from the recruiting snapshot into `asu_hockey_data.json`, so `/roster` keeps their EliteProspects links after the snapshot drops them.
2. In `config/scraper-config.js`, update `CURRENT_SEASON` (standings), `seasons.current` (schedule), `seasons.stats` (stats) and `FUTURE_SEASONS` (recruiting).
3. In `src/config/season.js`, update `SEASON_FULL` and `SEASON_SHORT`.
4. Run `npm run refresh-recruiting` on the Windows machine and ship its output in the same PR. The snapshot must contain exactly the seasons in `FUTURE_SEASONS`; until it does, `/api/recruits` returns 500.

To try another season locally, set `CURRENT_SEASON`, `CURRENT_SEASON_YEAR` and `STATS_SEASON` in `.env`; each overrides one of the first three constants in step 2.

## Environment Variables

Copy `.env.example` to `.env`; it covers the common settings. The optional season, cache-duration and request-timing overrides are not in it; they are read in `config/scraper-config.js`. Local dev needs `PORT=5000` and `CORS_ORIGINS=http://localhost:3000`.

- Browser-side Sentry reads `VITE_SENTRY_DSN`. The backend reads `REACT_APP_SENTRY_DSN`. The refresh runner's check-in reads `SENTRY_DSN`, then `REACT_APP_SENTRY_DSN`.
- `SITE_BASE_URL` overrides the production origin used by the sitemap (`server/app.js`) and prerender (`scripts/prerender.js`).

## Deployment

`render.yaml` defines the Render service: `npm ci && npm run build`, then `node server.js`. Express serves `build/` directly, with no separate static hosting. The health check hits `/healthz`. Merging to `main` deploys.

## Frontend

- For visual and layout fixes, use Playwright to take before and after screenshots, and diagnose the actual computed heights and dimensions before applying a fix rather than guessing at properties like `align-items`. The `/visualfix` skill has the workflow.
- `docs/plans/2026-12-26-design-system.md` is the design spec (Apple HIG as the base). Read the spec before adding a page or component, and update it in the same PR when a rule, token or shared piece changes. It overrides the colors, sizes and CSS in older plans. Colors, spacing, text styles, corner radii and motion are tokens in `src/styles/tokens.css`; `src/styles/__tests__/design-system.test.js` fails on values outside them.
- Build pages from the shared pieces first: classes in `src/styles/components.css` (`.page`, `.card`, `.list`, `.grid`, `.data-table`, `.button`, `.notice`) and `PageHeader`, `SegmentedControl`, `SortableTable`, `TableScroll` and `ExternalLink` in `src/components/`. Page CSS only holds what is unique to that page. The spec lists every shared piece and the steps for a new page.
- The header is the jersey stripe with its knit texture, the site's signature. Keep it, use it only there, and draw it from the `--jersey-*` tokens, not an image.
- Use Barlow Condensed through the `--type-*` text styles; don't set font sizes directly.
- Every page follows the system's light or dark appearance. Check both.
- Layout changes only at 600, 840 and 1200px. Below 840px the header nav gives way to `MobileBottomNav`; both read `src/config/navigation.js`.
- Reference `public/` files with root-absolute paths (e.g. `/assets/flags/usa.svg`). Hero images are optimized WebP.
