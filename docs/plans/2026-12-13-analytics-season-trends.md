# Current-season hockey analytics

## Scope

Open /analytics on the configured season. Keep the October 2026 research snapshot available under its own season, including its original coverage note and methodology. Expected goals and strength splits remain in the archive. Use the existing schedule, player totals and dataset status queries plus manually reviewed ASU box scores. No new feeds or dependencies.

## Design

Use Barlow Condensed for headings, controls and tabular figures. Keep the site's jersey maroon (#43141A), gold (#E8A833), ink (#321820), muted text (#665B60), white ice (#FFFFFF) and light rules (#E5DFE1). Shorten the rink header so fans can see results sooner. Keep labels left aligned and align statistics by column.

    Advanced Analytics                          [Season]
    Team & games       Skaters      Goalies      Sources
    Scoring trends                      [Venue] [Games]
    Record       Goals per game      Allowed      Margin
    Signed margin by game             | Selected final
    Period shares                    | Special teams
    Full-season splits                 [Game situation]

    Skater comparison
    [Skater A]      Per-game rates           [Skater B]
    Search, position and minimum games
    Sortable scoring and shooting table

    Goalie workload                      [Per 60 / Totals]
    Shots faced broken into saves and goals allowed

The game chart doubles as the game selector. Use a shared zero line, signed margins and an explicit tie symbol. Pair each selection with the result and links to its box score, metrics and lines where available. Keep the most recent games reachable on narrow screens. The selected window follows venue filtering. Label the independent season splits separately.

## Data checks

- Accept only current-season, non-exhibition finals with a date, opponent and consistent ASU-first score. Surface incomplete results. Keep ties, neutral sites and unclassified sites distinct. Compare the computed record to the published record when available.
- Require matching season metadata for current skaters. Exclude goalies, keep missing values distinct from zero, and divide by the player's own games or shots. No ice-time or on-ice assumptions.
- Scope source dates and warnings to the displayed dataset. Keep the archive accessible during outages.
- Check calculations and UI states with Jest, run typecheck and production prerender, and review desktop and mobile Playwright screenshots using the site's API responses.

## Adding a game report

- Open the official ASU Athletics Box Score (PDF) for a final listed on the [schedule](https://thesundevils.com/sports/mens-ice-hockey/schedule). Check the game date, opponent and team order before entering the game in `src/data/boxScores.js`. Keep the link to the original report. All pairs put ASU first, even when the PDF lists the visiting team first.
- Record who scored first, period goals and shots on goal, including overtime if played. Omit shootout results. Read goals and opportunities from the totals line of the power-play summary. Record faceoff wins from each team’s faceoff totals if available.
- For games with the advanced shot chart, record attempts and attempts blocked by the defending team in the shooter's column. Check each period against the sum of shots on target, misses, pipes and blocks. Omit both arrays if the report lacks a full breakdown.
- Run `npm test -- --runInBand --testPathPatterns="analytics|boxScores"`. Verify that the game appears among the reports in the current season. Missing or mismatched reports leave the schedule results available. The game count beside each stat reflects actual coverage.

## Research and validation

[College Hockey Data](https://collegehockeydata.com/explorers/team-stats/) informed the game-level coverage counts and paired observations. [Evolving-Hockey](https://evolving-hockey.com/glossary/general-terms/) informed the event shares and per-minute rates. The [College Hockey News glossary](https://www.collegehockeynews.com/info/?d=stats-glossary) describes model and event limitations. We did not add an automated advanced data source.

On December 13, 2026 the schedule returned 18 finals through December 12. The ASU reports for these games contain 60 goals for and 64 against, 588 shots for and 670 against. All 18 have power-play totals, 17 have faceoff totals and 14 have detailed attempts. ASU's goals, shots and 12 power-play goals agree with the existing skater feed. Goalie per-60 rates use reported whole minutes and can differ slightly from rates calculated to the second.
