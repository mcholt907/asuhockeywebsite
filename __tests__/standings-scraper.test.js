jest.mock("@sentry/node", () => ({
  metrics: { distribution: jest.fn() },
}));
jest.mock("../server/lib/request-helper", () => ({
  requestWithRetry: jest.fn(),
}));
jest.mock("../server/cache/caching-system", () => ({
  getFromCache: jest.fn(),
  saveToCache: jest.fn(),
}));
jest.mock("../server/services/standings-snapshot", () => {
  const actual = jest.requireActual("../server/services/standings-snapshot");
  return { ...actual, readStandingsFallback: jest.fn() };
});

function uschoPage(rows) {
  return JSON.stringify({ props: { content: { data: { nt: rows } } } });
}

// USCHO's layout since December 30, 2026: the JSON has its own script tag.
function uschoHtml(rows) {
  return `<script data-page="app" type="application/json">${uschoPage(rows)}</script><div id="app"></div>`;
}

// The layout before that: the JSON was an attribute of #app.
function uschoAttributeHtml(rows) {
  const encoded = uschoPage(rows)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;");
  return `<div id="app" data-page="${encoded}"></div>`;
}

const fallbackSnapshot = require("./fixtures/nchc-standings-2025-2026.json");
const config = require("../config/scraper-config");
const { requestWithRetry } = require("../server/lib/request-helper");
const { getFromCache, saveToCache } = require("../server/cache/caching-system");
const {
  readStandingsFallback,
} = require("../server/services/standings-snapshot");
const {
  StandingsNotPublishedError,
  parseUSCHOStandings,
  scrapeNCHCStandings,
} = require("../server/scrapers/standings");

// This fixed historical fixture is the 9-team 2025-26 table; St. Thomas joined the
// NCHC for 2026-27, so current-season fixtures carry a 10th team.
const currentSeasonTeamNames = [
  ...fallbackSnapshot.teams.map((team) => team.team),
  "St. Thomas",
];

function validRows(overallRecord = "1-0-0") {
  return currentSeasonTeamNames.map((team) => ({
    team,
    pts: 3,
    "conf-w-l-t": "1-0-0",
    "w-l-t": overallRecord,
  }));
}

function currentSeasonSnapshot(overallRecord = "1-0-0") {
  return {
    season: config.CURRENT_SEASON,
    lastUpdated: "2026-10-01T00:00:00.000Z",
    teams: currentSeasonTeamNames.map((team, index) => ({
      rank: String(index + 1),
      team,
      pts: "3",
      confRecord: overallRecord,
      overallRecord,
      isASU: team === "Arizona State",
    })),
  };
}

function invalidLiveRows(kind) {
  const rows = validRows();
  if (kind === "truncated table") rows.pop();
  if (kind === "duplicate normalized team") {
    rows[1].team = "  NORTH   DAKOTA ";
  }
  if (kind === "missing ASU row") rows[8].team = "Bemidji State";
  if (kind === "duplicate ASU row") rows[0].team = "Arizona State University";
  return rows;
}

function invalidCacheSnapshot(kind) {
  if (kind === "malformed") return { season: config.CURRENT_SEASON, teams: [] };
  if (kind === "season-mismatched") {
    // Valid historical data must still be rejected by the current-season guard.
    return fallbackSnapshot;
  }
  throw new Error(`Unknown cache fixture: ${kind}`);
}

beforeEach(() => {
  jest.clearAllMocks();
  getFromCache.mockReturnValue(null);
  saveToCache.mockResolvedValue(undefined);
  readStandingsFallback.mockReturnValue(fallbackSnapshot);
});

test.each([
  ["script tag", uschoHtml],
  ["#app attribute", uschoAttributeHtml],
])("parses a complete NCHC table from the %s layout", (_layout, toHtml) => {
  const teams = parseUSCHOStandings(toHtml(validRows("0-0-0")));
  expect(teams).toHaveLength(10);
  expect(teams[8]).toEqual(
    expect.objectContaining({
      team: "Arizona State",
      overallRecord: "0-0-0",
      isASU: true,
    }),
  );
});

test("names the problem when the page data is not where USCHO puts it", () => {
  expect(() => parseUSCHOStandings('<div id="app"></div>')).toThrow(
    "No page data found in USCHO response",
  );
});

test("throws a typed error when the NCHC dataset is missing", () => {
  expect(() => parseUSCHOStandings(uschoHtml(undefined))).toThrow(
    "No NCHC data found in USCHO response",
  );
  try {
    parseUSCHOStandings(uschoHtml(undefined));
  } catch (error) {
    expect(error).toBeInstanceOf(StandingsNotPublishedError);
    expect(error.code).toBe("STANDINGS_NOT_PUBLISHED");
  }
});

test("returns the prior-season fallback without caching unpublished all-zero standings", async () => {
  requestWithRetry.mockResolvedValue({ data: uschoHtml(validRows("0-0-0")) });

  await expect(scrapeNCHCStandings()).resolves.toEqual(fallbackSnapshot);
  expect(saveToCache).not.toHaveBeenCalled();
});

test.each([
  "truncated table",
  "duplicate normalized team",
  "missing ASU row",
  "duplicate ASU row",
])(
  "does not cache an incomplete live %s and recovers the fallback",
  async (kind) => {
    requestWithRetry.mockResolvedValue({
      data: uschoHtml(invalidLiveRows(kind)),
    });

    await expect(scrapeNCHCStandings()).resolves.toEqual(fallbackSnapshot);
    expect(saveToCache).not.toHaveBeenCalled();
    expect(readStandingsFallback).toHaveBeenCalledTimes(1);
  },
);

test("caches a season-tagged snapshot after the first current-season game", async () => {
  requestWithRetry.mockResolvedValue({ data: uschoHtml(validRows()) });

  await expect(scrapeNCHCStandings()).resolves.toEqual(
    expect.objectContaining({ season: config.CURRENT_SEASON }),
  );
  expect(saveToCache).toHaveBeenCalledWith(
    expect.objectContaining({ teams: expect.any(Array) }),
    `nchc_standings_${config.CURRENT_SEASON}`,
    expect.any(Number),
  );
});

test.each(["malformed", "season-mismatched"])(
  "ignores a %s fresh cache candidate and recovers the fallback after live failure",
  async (kind) => {
    getFromCache
      .mockReturnValueOnce(invalidCacheSnapshot(kind))
      .mockReturnValue(null);
    requestWithRetry.mockRejectedValue(new Error("network down"));

    await expect(scrapeNCHCStandings()).resolves.toEqual(fallbackSnapshot);
    expect(requestWithRetry).toHaveBeenCalledTimes(1);
    expect(readStandingsFallback).toHaveBeenCalledTimes(1);
  },
);

test.each(["season-mismatched"])(
  "ignores a %s stale cache candidate and recovers the fallback after live failure",
  async (kind) => {
    const invalid = invalidCacheSnapshot(kind);
    getFromCache
      .mockReturnValueOnce(null)
      .mockReturnValueOnce(invalid)
      .mockReturnValueOnce(invalid);
    requestWithRetry.mockRejectedValue(new Error("network down"));

    await expect(scrapeNCHCStandings()).resolves.toEqual(fallbackSnapshot);
    expect(readStandingsFallback).toHaveBeenCalledTimes(1);
  },
);

test("returns a valid current-season fresh cache without scraping", async () => {
  const cached = currentSeasonSnapshot();
  getFromCache.mockReturnValueOnce(cached);

  await expect(scrapeNCHCStandings()).resolves.toEqual(cached);
  expect(requestWithRetry).not.toHaveBeenCalled();
  expect(readStandingsFallback).not.toHaveBeenCalled();
});

test("preserves valid stale current-season cache priority over fallback", async () => {
  const stale = currentSeasonSnapshot();
  getFromCache.mockReturnValueOnce(null).mockReturnValueOnce(stale);
  requestWithRetry.mockResolvedValue({ data: uschoHtml(validRows("2-0-0")) });

  await expect(scrapeNCHCStandings()).resolves.toEqual(stale);
  expect(readStandingsFallback).not.toHaveBeenCalled();
});

test("recovers from a network failure with a valid stale current-season snapshot", async () => {
  const staleSnapshot = currentSeasonSnapshot();
  requestWithRetry.mockRejectedValue(new Error("network down"));
  getFromCache.mockReturnValue(staleSnapshot);

  await expect(
    scrapeNCHCStandings(false, { bypassCache: true }),
  ).resolves.toEqual(staleSnapshot);
  expect(readStandingsFallback).not.toHaveBeenCalled();
});

test("recovers from a cold-cache network failure with the bundled fallback", async () => {
  requestWithRetry.mockRejectedValue(new Error("network down"));

  await expect(
    scrapeNCHCStandings(false, { bypassCache: true }),
  ).resolves.toEqual(fallbackSnapshot);
  expect(readStandingsFallback).toHaveBeenCalledTimes(1);
});

describe("prerender/e2e mode (IS_PRERENDER=true)", () => {
  afterEach(() => {
    delete process.env.IS_PRERENDER;
    delete process.env.USCHO_SCRAPE_LIVE;
  });

  test("serves the bundled fallback without requesting USCHO", async () => {
    process.env.IS_PRERENDER = "true";

    await expect(scrapeNCHCStandings()).resolves.toEqual(fallbackSnapshot);
    expect(requestWithRetry).not.toHaveBeenCalled();
    expect(saveToCache).not.toHaveBeenCalled();
  });

  test("still scrapes USCHO live when USCHO_SCRAPE_LIVE=true", async () => {
    process.env.IS_PRERENDER = "true";
    process.env.USCHO_SCRAPE_LIVE = "true";
    requestWithRetry.mockResolvedValue({ data: uschoHtml(validRows()) });

    const result = await scrapeNCHCStandings();

    expect(requestWithRetry).toHaveBeenCalledWith(config.urls.nchcStandings);
    expect(result.season).toBe(config.CURRENT_SEASON);
  });
});
