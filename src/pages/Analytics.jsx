import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { SEASON_SHORT } from "../config/season";
import { snapshot, sources, games } from "../data/analyticsSnapshot";
import { share, filterGames } from "../utils/analytics";
import SeasonTrends from "./analytics/SeasonTrends";
import TeamProfile, { asuStudy } from "./analytics/TeamProfile";
import Goalies from "./analytics/Goalies";
import { CurrentPlayers, ArchivePlayers } from "./analytics/PlayerAnalytics";
import { number, signed, pct, Metric, SourceLink } from "./analytics/shared";
import "./Analytics.css";

function ShareBar({ label, value, detail }) {
  return (
    <div className="analytics-share-row">
      <div>
        <span>{label}</span>
        <strong>{pct(value)}</strong>
      </div>
      <div className="analytics-share-track" aria-hidden="true">
        <span style={{ width: `${value ?? 0}%` }} />
        <i />
      </div>
      <small>{detail}</small>
    </div>
  );
}

function TeamView() {
  const [situation, setSituation] = useState("even");
  const split = snapshot.situations[situation];
  const corsi = share(split.attempts, split.attemptsAgainst);
  const fenwick = share(split.unblocked, split.unblockedAgainst);
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>The territorial picture</h2>
          <p>Look past the final score. Who is generating the attempts?</p>
        </div>
        <label className="analytics-field">
          Game situation
          <select
            value={situation}
            onChange={(e) => setSituation(e.target.value)}
          >
            {Object.entries(snapshot.situations).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="analytics-metrics">
        <Metric
          label="Corsi • attempt share"
          value={pct(corsi)}
          testId="corsi-value"
          note={`${split.attempts.toLocaleString("en-US")} for / ${split.attemptsAgainst.toLocaleString("en-US")} against`}
        />
        <Metric
          label="Fenwick • unblocked share"
          value={pct(fenwick)}
          note="Removes blocked attempts"
        />
        <Metric
          label="Attempt differential"
          value={String(split.attempts - split.attemptsAgainst)}
          note={`${split.label} • season total`}
        />
        <Metric
          label="Games in season"
          value={String(snapshot.gamesPlayed)}
          note="2025–26 completed season"
        />
      </div>
      <div className="analytics-team-grid">
        <section className="analytics-panel">
          <div className="analytics-panel-heading">
            <h3>ASU’s share of the play</h3>
            <span>{split.label}</span>
          </div>
          <div className="analytics-chart-key">
            <span>ASU share</span>
            <span>50% = equal share</span>
          </div>
          <ShareBar
            label="All attempts (CF%)"
            value={corsi}
            detail="On target + missed + blocked"
          />
          <ShareBar
            label="Unblocked attempts (FF%)"
            value={fenwick}
            detail="On target + missed"
          />
          <div className="analytics-axis" aria-hidden="true">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <p className="analytics-footnote">
            The center line is an equal split of events. These measures describe
            volume, not shot quality or time with the puck.
          </p>
        </section>
        <aside className="analytics-reading">
          <span className="analytics-reading-label">Reading the numbers</span>
          <h3>
            More defending.
            <br />
            Less attacking.
          </h3>
          <p>
            ASU generated {number(corsi)} of every 100 attempts in this
            situation. Opponents had the larger share of the shot volume.
          </p>
          <p>
            Compare this with game-level expected goals to see whether the
            quality of chances tells a different story.
          </p>
          <div className="analytics-reading-rule" />
          <p className="analytics-footnote">
            {situation === "close"
              ? "Close: within one goal in periods 1–2, or tied in period 3, at even strength."
              : situation === "even"
                ? "Even strength is the provider’s category; it is not an isolated 5-on-5 sample."
                : "All situations includes special teams. Use even strength for a more comparable territorial view."}
          </p>
        </aside>
      </div>
      <section className="analytics-panel analytics-context">
        <div>
          <h3>The scoreboard context</h3>
          <p>
            Full season • all situations • unaffected by the situation filter
          </p>
        </div>
        <div>
          <strong>
            {snapshot.goals}–{snapshot.goalsAgainst}
          </strong>
          <span>Goals for / against</span>
        </div>
        <div>
          <strong>{pct(share(snapshot.shots, snapshot.shotsAgainst))}</strong>
          <span>Shots on goal share</span>
        </div>
        <div>
          <strong>{pct(snapshot.powerPlay)}</strong>
          <span>Power play</span>
        </div>
        <div>
          <strong>{pct(snapshot.penaltyKill)}</strong>
          <span>Penalty kill</span>
        </div>
      </section>
      <p className="analytics-source-line">
        Snapshot source:{" "}
        <SourceLink href={sources.team}>CHN team statistics</SourceLink>
      </p>
    </>
  );
}

function GameView() {
  const [venue, setVenue] = useState("All");
  const [selectedId, setSelectedId] = useState(games[0].id);
  const filtered = filterGames(games, venue);
  const selected =
    filtered.find((game) => game.id === selectedId) || filtered[0];
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>The result and the chances</h2>
          <p>
            Final eight games of 2025–26. All situations, including special
            teams.
          </p>
        </div>
        <label className="analytics-field">
          Venue
          <select value={venue} onChange={(e) => setVenue(e.target.value)}>
            <option>All</option>
            <option>Home</option>
            <option>Away</option>
          </select>
        </label>
      </div>
      <div className="analytics-game-layout">
        <section className="analytics-panel analytics-game-chart">
          <div className="analytics-panel-heading">
            <h3>Expected goals by game</h3>
            <div className="analytics-legend">
              <span>
                <i />
                ASU
              </span>
              <span>
                <i />
                Opponent
              </span>
            </div>
          </div>
          <p className="analytics-footnote">
            Select a game to compare its chances with its result. Bar heights
            share a 0–5 xG scale.
          </p>
          <div className="analytics-game-bars">
            {[...filtered].reverse().map((game) => (
              <button
                key={game.id}
                className={`analytics-game-column ${selected.id === game.id ? "is-selected" : ""}`}
                aria-pressed={selected.id === game.id}
                onClick={() => setSelectedId(game.id)}
                aria-label={`${game.date}, ${game.opponent}, ${game.venue}, ASU xG ${number(game.xg, 2)}, opponent xG ${number(game.xga, 2)}`}
              >
                <span className="analytics-bar-pair" aria-hidden="true">
                  <i style={{ height: `${(game.xg / 5) * 100}%` }} />
                  <i style={{ height: `${(game.xga / 5) * 100}%` }} />
                </span>
                <span>{game.date}</span>
                <small>
                  {game.opponent === "Western Michigan"
                    ? "WMU"
                    : game.opponent === "St. Cloud State"
                      ? "SCSU"
                      : game.opponent}
                </small>
              </button>
            ))}
          </div>
          <p className="analytics-footnote">
            Provider xG estimates the quality of chances. It is not a predicted
            final score.
          </p>
        </section>
        <section
          className="analytics-game-detail"
          aria-label="Selected game"
          aria-live="polite"
        >
          <p>
            {selected.date}, 2026 • {selected.venue}
          </p>
          <h3>
            ASU <span>vs.</span> {selected.opponent}
          </h3>
          <div className="analytics-score">
            <strong>
              {selected.goals}
              <span>–</span>
              {selected.against}
            </strong>
            <span>
              {selected.goals > selected.against ? "Win" : "Loss"} • Final
            </span>
          </div>
          <dl>
            <div>
              <dt>Expected goals</dt>
              <dd>
                {number(selected.xg, 2)} / {number(selected.xga, 2)}
              </dd>
            </div>
            <div>
              <dt>xG differential</dt>
              <dd>{signed(selected.xg - selected.xga)}</dd>
            </div>
            <div>
              <dt>Shots on goal</dt>
              <dd>
                {selected.shots} / {selected.shotsAgainst}
              </dd>
            </div>
            <div>
              <dt>ASU shot share</dt>
              <dd>{pct(share(selected.shots, selected.shotsAgainst))}</dd>
            </div>
          </dl>
          <small>Paired values are ASU / opponent.</small>
        </section>
      </div>
      <div className="analytics-callout">
        <strong>One game is a small sample.</strong>
        <p>
          A team can win while trailing in expected goals. Finishing,
          goaltending and game state all matter; this eight-game window is not a
          season trend.
        </p>
      </div>
      <p className="analytics-source-line">
        8 games in snapshot / {filtered.length} shown •{" "}
        <SourceLink href={sources.games}>CHN game log & box scores</SourceLink>
      </p>
    </>
  );
}

function MethodsView() {
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>Useful numbers. Visible limits.</h2>
          <p>Where the data comes from, what it means, and what comes next.</p>
        </div>
      </div>
      <div className="analytics-methods-grid">
        <section className="analytics-panel">
          <span className="analytics-status">Historical coverage</span>
          <h3>2025–26 season snapshot</h3>
          <p>
            2025–26 season totals for ASU, eight selected skaters and the final
            eight games. Manually verified {snapshot.verified}; no automatic
            refresh.
          </p>
          <ul className="analytics-source-list">
            <li>
              <SourceLink href={sources.team}>
                CHN team totals & splits
              </SourceLink>
            </li>
            <li>
              <SourceLink href={sources.players}>CHN player totals</SourceLink>
            </li>
            <li>
              <SourceLink href={sources.advanced}>
                CHN advanced player metrics
              </SourceLink>
            </li>
            <li>
              <SourceLink href={sources.games}>CHN game log</SourceLink>
            </li>
            <li>
              <SourceLink href={sources.methodology}>
                CHN glossary & coverage
              </SourceLink>
            </li>
          </ul>
        </section>
        <section className="analytics-panel">
          <span className="analytics-status analytics-status-muted">
            Provider model
          </span>
          <h3>Expected goals, with context</h3>
          <p>
            CHN weights shots using three-year national shooting rates from six
            shooting zones. Its college model has less detail than NHL models,
            and should be treated as an estimate.
          </p>
          <p>
            We display CHN’s xG directly. We have not trained a model, audited
            every shot location, or verified event completeness. Goals minus xG
            is descriptive, not a forecast.
          </p>
          <p>
            Published coverage start dates do not guarantee every game has
            complete data.
          </p>
        </section>
        <section className="analytics-panel">
          <span className="analytics-status analytics-status-muted">
            Next data priority
          </span>
          <h3>Validate before going live</h3>
          <p>
            Use{" "}
            <SourceLink href={sources.official}>
              ASU Athletics box scores & season PDFs
            </SourceLink>{" "}
            to check game totals. Confirm provider access and redistribution
            terms before adding an automated feed; a supported public API was
            not confirmed.
          </p>
          <p>
            A live version needs per-game coverage checks, freshness timestamps
            and explicit missing values. Provider totals can differ across
            views; do not silently combine them.
          </p>
        </section>
        <section className="analytics-panel">
          <span className="analytics-status analytics-status-muted">
            Needs more data
          </span>
          <h3>The next layer of analysis</h3>
          <p>
            Goalie goals saved above expected, player on-ice xG share, isolated
            5-on-5 rates, zone entries and shot maps need aligned event and
            ice-time data.
          </p>
          <p>
            These are valuable follow-ups. The archive leaves them unavailable
            until the inputs and definitions can be verified.
          </p>
        </section>
      </div>
      <section className="analytics-panel analytics-glossary">
        <h3>A quick guide to the metrics</h3>
        <dl>
          <div>
            <dt>Corsi share (CF%)</dt>
            <dd>
              100 × ASU attempts / both teams’ attempts. Includes shots on
              target, misses and blocks.
            </dd>
          </div>
          <div>
            <dt>Fenwick share (FF%)</dt>
            <dd>The same share after removing blocked attempts.</dd>
          </div>
          <div>
            <dt>Shot share</dt>
            <dd>
              100 × ASU shots on goal / both teams’ shots on goal. Distinct from
              attempt share.
            </dd>
          </div>
          <div>
            <dt>xG differential</dt>
            <dd>
              ASU expected goals minus opponent expected goals, within the same
              game.
            </dd>
          </div>
          <div>
            <dt>Attempts / GP</dt>
            <dd>
              A player’s total attempts divided by games played. This does not
              adjust for ice time.
            </dd>
          </div>
          <div>
            <dt>Goals minus xG</dt>
            <dd>
              Actual goals minus provider expected goals, using the same season
              and situation.
            </dd>
          </div>
        </dl>
      </section>
    </>
  );
}

function CurrentMethods() {
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>Sources & methods</h2>
          <p>
            The schedule and player totals update separately. We check detailed
            box scores by hand.
          </p>
        </div>
      </div>
      <div className="analytics-methods-grid">
        <section className="analytics-panel">
          <h3>Scoring trends</h3>
          <p>
            We use final scores from the{" "}
            <Link to="/schedule">ASU Athletics schedule</Link>. We exclude
            exhibitions, games without scores and results that don’t match the
            reported winner. A tied score counts as a tie.
          </p>
          <p>
            Venue filters apply first. For example, select Home and Last 5 to
            see the five most recent home games. The splits table always uses
            the full season.
          </p>
          <p>
            Goal differential is ASU goals minus goals allowed. Goal share is
            ASU’s percentage of all goals scored by both teams. The chart shows
            the margin of each game.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Shots and attempts</h3>
          <p>
            We match each{" "}
            <SourceLink href={sources.official}>ASU Athletics</SourceLink> box
            score to the date, opponent and final score. Open the list under the
            period chart for the original reports. Coverage depends on which
            tables each report includes.
          </p>
          <p>
            Corsi counts all attempts, including shots on goal, misses and
            blocks. Fenwick removes blocked attempts. Percentages show ASU’s
            share of both teams’ combined events, across all strengths. The
            center line marks an even split.
          </p>
          <p>
            The period buttons change only the share chart. Overtime includes
            only games that went past regulation. Shootout attempts are
            excluded.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Special teams and faceoffs</h3>
          <p>
            Power play measures goals per opportunity. Penalty kill measures the
            percentage of opposing opportunities that ended without a goal.
            Faceoff percentage is ASU wins divided by total draws.
          </p>
          <p>
            Each figure uses combined counts across games with the relevant
            data. A game missing a stat contributes nothing to either side of
            that calculation.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Skater rates</h3>
          <p>
            Our <Link to="/stats">player stats</Link> come from College Hockey
            News. The skater comparison includes forwards and defensemen from
            the selected season.
          </p>
          <p>
            Per-game rates use that skater’s games played. Shots include only
            shots on goal. Shooting percentage is goals divided by shots,
            expressed as a percentage.
          </p>
          <p>
            Short appearances can inflate rates. Filter by games played or
            estimated ice time to compare larger samples. A dash marks missing
            data or a zero denominator.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Ice time and per-60 rates</h3>
          <p>
            We multiply time on ice per game (TOI/G) by appearances to estimate
            season ice time. The average is rounded to seconds. We divide each
            skater’s goals, assists, points, shots on goal or penalty minutes by
            estimated minutes and multiply by 60.
          </p>
          <p>
            These are individual totals across all situations, including special
            teams. A reported 0:00 stays visible and produces no per-60 rate.
            Players may have different roles even with equal ice time.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Team profile</h3>
          <p>
            Class shares use the sum of reported skater totals. Goalie points
            and uncredited team events are outside this breakdown. Time shares
            use combined skater minutes, so several players earn time during the
            same shift.
          </p>
          <p>
            See{" "}
            <SourceLink href={asuStudy}>
              College Hockey Data’s ASU profile
            </SourceLink>{" "}
            for roster origins and season history. The NCHC charts are dated
            snapshots. Visit the linked studies for updates.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Goalies</h3>
          <p>
            Shots faced are saves plus goals charged to that goalie. Save
            percentage is the fraction of those shots stopped. Empty-net goals
            are excluded.
          </p>
          <p>
            For approximate rates per 60 minutes, we multiply totals by 60 and
            divide by the goalie’s reported whole minutes. Average ice time
            divides those minutes by appearances, including relief work.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Further reading</h3>
          <ul className="analytics-source-list">
            <li>
              <SourceLink href="https://collegehockeydata.com/explorers/team-stats/">
                College Hockey Data on team comparisons and coverage
              </SourceLink>
            </li>
            <li>
              <SourceLink href="https://evolving-hockey.com/glossary/general-terms/">
                Evolving-Hockey on rates and shot shares
              </SourceLink>
            </li>
            <li>
              <SourceLink href={sources.methodology}>
                College Hockey News glossary
              </SourceLink>
            </li>
          </ul>
        </section>
      </div>
      <div className="analytics-callout">
        <strong>Looking for expected goals?</strong>
        <p>
          Select the {snapshot.season} archive to explore game xG, individual
          attempts and even-strength splits from that season.
        </p>
      </div>
    </>
  );
}

const currentViews = {
  team: ["Team & games", SeasonTrends],
  profile: ["Profile", TeamProfile],
  players: ["Skaters", CurrentPlayers],
  goalies: ["Goalies", Goalies],
  methods: ["Sources", CurrentMethods],
};
const archiveViews = {
  team: ["Team", TeamView],
  games: ["Games", GameView],
  players: ["Players", ArchivePlayers],
  methods: ["Sources & methods", MethodsView],
};

export default function Analytics() {
  const [view, setView] = useState("team");
  const [archive, setArchive] = useState(false);
  const views = archive ? archiveViews : currentViews;
  const [, View] = views[view];
  return (
    <div className="analytics-page">
      <Helmet>
        <title>ASU Hockey Advanced Analytics | Forks Up Pucks</title>
        <meta
          name="description"
          content="Compare ASU hockey ice time, scoring per 60 minutes, class production and NCHC trends. Explore historical shot share and expected goals."
        />
        <meta name="robots" content="noindex, follow" />
        <link rel="canonical" href="https://forksuppucks.com/analytics/" />
      </Helmet>
      <section className="analytics-hero">
        <div className="analytics-rink" aria-hidden="true">
          <i />
          <i />
          <i />
        </div>
        <div className="analytics-hero-copy">
          <h1>Advanced Analytics</h1>
          <p>
            {archive
              ? "Shot share, expected goals and individual attempts"
              : "Sun Devil scoring trends, ice time and NCHC comparisons"}
          </p>
        </div>
        <label className="analytics-season">
          Season
          <select
            value={archive ? "archive" : "current"}
            onChange={(e) => {
              const showArchive = e.target.value === "archive";
              setArchive(showArchive);
              if (!(view in (showArchive ? archiveViews : currentViews)))
                setView("team");
            }}
          >
            <option value="current">
              {SEASON_SHORT.replace("-", "–")} season
            </option>
            <option value="archive">{snapshot.season} archive</option>
          </select>
        </label>
      </section>
      {archive && (
        <div className="analytics-snapshot-note">
          <p>
            <strong>Historical snapshot.</strong> Verified {snapshot.verified}.{" "}
            {snapshot.season} season totals, 8 selected skaters and 8 games.{" "}
            <button onClick={() => setView("methods")}>
              See sources & coverage
            </button>
          </p>
        </div>
      )}
      <div
        className="analytics-view-nav"
        role="group"
        aria-label="Analytics views"
      >
        {Object.entries(views).map(([id, [label]]) => (
          <button
            key={id}
            aria-pressed={view === id}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        className={`analytics-view ${archive ? "analytics-archive" : "analytics-current"}`}
      >
        <View />
      </div>
    </div>
  );
}
