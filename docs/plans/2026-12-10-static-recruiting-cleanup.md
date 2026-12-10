# Static recruiting section: keep only what nothing else supplies

Resolves the open follow-up in `2026-12-09-agent-instruction-cleanup.md`: whether the
`recruiting` section of `asu_hockey_data.json` and the root recruit scripts are still
worth maintaining.

## What the section does today

- `server/services/roster-service.js` is its only reader. It indexes `name`,
  `player_link` and `shoots` from the static `roster` array and from every class in
  `recruiting`. Then it uses them to fill in the EliteProspects link and the shoots
  fallback for players on the live CHN roster. No other field (`player_photo`,
  `current_team`, `age`, ...) is read by anything.
- Without a match, a player's link falls back to EliteProspects' search URL. EP
  stopped running that query automatically, so the link lands on an empty search page.
- The static `roster` array (last updated February 2026) has no 2026-27 freshmen, so
  the `recruiting` section is the only source of real links for them.

## What is wrong with it

- **It duplicates the automated snapshot and drifts from it.** All 7 entries under
  `2027-2028` and `2028-2029` appear in `data/asu_recruiting_fallback.json`, which the
  daily refresh regenerates, with the same links and shoots. 7 of the 14 players
  listed under `2026-2027` are in the snapshot's `2027-2028` class. They play junior
  hockey this season, so they deferred a year. The snapshot also has 4 future
  commits the static file lacks (Peter Green, Luke Vlooswyk, Henry Lechner and Cade
  Nystrom), and several static `current_team` values are out of date.
- **The root scripts are dead or harmful:**
  - `clean-recruiting.js` is a one-off fix. It hard-codes Booker Toninato's data and
    overwrites the whole `2028-2029` class with one player.
  - `add-new-recruits.js` hard-codes Henry Chmiel, who is already in the file, so
    running it again adds a duplicate.
  - `add-photos.js` and `add-current-team.js` refresh `player_photo` and
    `current_team`, which nothing reads, and they need EliteProspects, which returns
    403 to plain requests.

## Decision

Keep the section, but only for what nothing else supplies: players who have
arrived on the roster. Read future classes from the snapshot instead of copying
them by hand.

1. `roster-service.js` also indexes `data/asu_recruiting_fallback.json`, after both
   static sources. The curated static entries keep precedence. The snapshot covers
   early enrollees (a future commit who joins mid-season) and a class that arrives
   before `FUTURE_SEASONS` moves past it.
2. Remove the 14 static entries the snapshot already carries identically. Keep the
   7 remaining `2026-2027` entries. Every name keeps the same link and shoots value.
3. Add `npm run carry-over-recruiting-class -- <season>`. At season rollover, the
   snapshot drops the arriving class as soon as `FUTURE_SEASONS` moves past it, so
   the script copies that class into the `recruiting` section first. It skips
   players already in the file, so re-running it is safe. Note the step next to
   `FUTURE_SEASONS` and in CLAUDE.md's rollover instructions.
4. Delete the four root scripts, their test (`__tests__/recruiting-utilities.test.js`;
   the fixture stays because `recruiting-scraper.test.js` uses it) and
   `scrapePlayerPhoto`, whose only caller was `add-photos.js`.
5. Update CLAUDE.md, README.md, the `manage-recruit` skill and the comments that
   name the deleted scripts. The skill asks only for the fields the site reads.

## Verification

- An index built from the old file matches the new one for all 21 original names:
  same link, same shoots. The new index adds the 4 snapshot-only commits.
- New unit tests: snapshot precedence and gap-filling in `roster-service`, and the
  carry-over script (adds a class, skips known names, refuses a bad or missing
  season, leaves the file untouched on error).
- Server and unit test suites, build, and CI.
