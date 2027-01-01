// uscho-page.js — reads the JSON that USCHO (an Inertia.js site) embeds in
// each page. Since December 30, 2026 it is in <script data-page="app">; before
// that it was the data-page attribute of #app. Both are read, so a rollback on
// USCHO's side doesn't break the scrapers again.
const cheerio = require("cheerio");

function parseUSCHOPage(html) {
  const $ = cheerio.load(html);
  const raw =
    $('script[data-page="app"]').html() || $("#app").attr("data-page");
  if (!raw) throw new Error("No page data found in USCHO response");
  return JSON.parse(raw);
}

module.exports = { parseUSCHOPage };
