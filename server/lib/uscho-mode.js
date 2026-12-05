// uscho-mode.js — whether to skip live USCHO requests.
//
// Prerender builds and Playwright e2e runs (IS_PRERENDER=true) start a fresh
// server with no cache, so every USCHO request is a live scrape. When USCHO is
// slow or refuses the host (it has refused GitHub runners), those requests sit
// in retries long enough to time out prerendering and e2e tests. In that mode
// standings serve the committed data/nchc_standings_fallback.json and the
// schedule omits USCHO's team record (the Schedule page then calculates the
// record from game results). Production runtime is unaffected and still
// scrapes USCHO live. Set USCHO_SCRAPE_LIVE=true to scrape USCHO anyway.

function shouldSkipLiveUSCHO(environment = process.env) {
  return (
    environment.IS_PRERENDER === "true" &&
    environment.USCHO_SCRAPE_LIVE !== "true"
  );
}

module.exports = { shouldSkipLiveUSCHO };
