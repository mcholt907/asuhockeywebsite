import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { SEASON_FULL } from "../../config/season";
import { useSchedule } from "../../hooks/queries/useSchedule";
import lineCharts from "../../data/lineCharts.json";
import { gameSituations, matchBox } from "../../utils/boxScores";
import ExternalLink from "../../components/ExternalLink";
import TableScroll from "../../components/TableScroll";
import BoxBreakdown from "./BoxBreakdown";
import {
  perGame,
  share,
  seasonResults,
  summarizeResults,
  scoringWindow,
} from "../../utils/analytics";
import {
  Metric,
  QueryMessage,
  SourceNote,
  number,
  signed,
  pct,
} from "./shared";

const dateLabel = (date) =>
  new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const outcomes = { W: "Win", L: "Loss", T: "Tie" };
const marginLabel = (n) => signed(n, 0);
const rate = (total, count) => number(perGame(total, count), 2);

function GameInsight({ game }) {
  if (!game.box) return null;
  const [asu, opponent] = game.box.goals;
  const [shots, faced] = game.box.shots.map((periods) =>
    periods.reduce((a, b) => a + b, 0),
  );
  const afterTwo = asu[0] + asu[1] - opponent[0] - opponent[1];
  const afterRegulation = afterTwo + asu[2] - opponent[2];
  const enteringThird =
    afterTwo === 0
      ? "was tied"
      : afterTwo > 0
        ? `led by ${afterTwo}`
        : `trailed by ${-afterTwo}`;
  const third =
    asu[2] === opponent[2]
      ? asu[2]
        ? `Both teams scored ${asu[2]} in the third.`
        : "Neither team scored in the third."
      : afterRegulation === 0
        ? `${afterTwo < 0 ? "ASU" : game.box.opponent} forced overtime.`
        : `${asu[2] > opponent[2] ? "ASU" : game.box.opponent} won the third period ${Math.max(asu[2], opponent[2])}–${Math.min(asu[2], opponent[2])}.`;
  return (
    <p className="analytics-game-insight" aria-live="polite">
      <strong>
        {dateLabel(game.date)} · {game.box.opponent}
      </strong>{" "}
      ASU {enteringThird} after two periods. {third}{" "}
      {shots + faced > 0 &&
        `ASU took ${pct(share(shots, faced))} of the game’s shots on goal.`}
    </p>
  );
}

function MarginChart({ games, selected, onSelect }) {
  const scroller = useRef(null);
  const active = useRef(null);
  const scale = Math.max(1, ...games.map((game) => Math.abs(game.margin)));

  // Reveal the latest game on narrow screens without moving the page.
  useEffect(() => {
    const track = scroller.current;
    const column = active.current;
    function reveal() {
      if (
        column.offsetLeft < track.scrollLeft ||
        column.offsetLeft + column.offsetWidth >
          track.scrollLeft + track.clientWidth
      ) {
        track.scrollLeft =
          column.offsetLeft - (track.clientWidth - column.offsetWidth) / 2;
      }
    }
    reveal();
    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [selected.date, games.length]);

  return (
    <section className="card span-16">
      <div className="card-header">
        <h3>Goal differential by game</h3>
        <div className="legend">
          <span>
            <i />
            Win
          </span>
          <span>
            <i />
            Loss
          </span>
          <span className="analytics-tie-key">
            <i />
            Tie
          </span>
        </div>
      </div>
      <div
        className="analytics-margin-track"
        ref={scroller}
        role="group"
        aria-label="Select a game"
      >
        {games.map((game) => (
          <button
            key={game.date}
            ref={game.date === selected.date ? active : null}
            aria-pressed={game.date === selected.date}
            aria-label={`${dateLabel(game.date)}, ${game.opponent}, ${game.venue}, ${outcomes[game.outcome]} ${game.goals}–${game.against}, goal differential ${marginLabel(game.margin)}`}
            onClick={() => onSelect(game.date)}
          >
            <span className="analytics-margin-plot" aria-hidden="true">
              <span
                className={`analytics-margin-bar margin-${game.outcome}`}
                style={{ height: `${(Math.abs(game.margin) / scale) * 38}%` }}
              >
                <strong>{marginLabel(game.margin)}</strong>
              </span>
            </span>
            <span>{dateLabel(game.date)}</span>
          </button>
        ))}
      </div>
      <p className="footnote">Select a date to explore a game.</p>
      <GameInsight game={selected} />
    </section>
  );
}

function GameResult({ games, index, onSelect }) {
  const game = games[index];
  const box =
    game.box?.source ||
    game.box_link ||
    game.links?.find((link) => link.text === "Box Score (PDF)")?.url;
  const shots = game.box?.shots.map((periods) =>
    periods.reduce((a, b) => a + b, 0),
  );
  return (
    <section
      className="card card--brand appearance-dark analytics-final span-8"
      aria-label="Selected game"
    >
      <div className="analytics-game-stepper">
        <button
          className="button"
          aria-label="Previous game"
          disabled={!index}
          onClick={() => onSelect(games[index - 1].date)}
        >
          ‹
        </button>
        <span>
          {dateLabel(game.date)} ·{" "}
          {game.venue === "Unlisted" ? "Venue TBD" : game.venue}
        </span>
        <button
          className="button"
          aria-label="Next game"
          disabled={index === games.length - 1}
          onClick={() => onSelect(games[index + 1].date)}
        >
          ›
        </button>
      </div>
      <div
        className="analytics-final-score"
        aria-live="polite"
        aria-atomic="true"
      >
        <h3>
          ASU {game.venue === "Away" ? "at" : "vs."} {game.opponent}
        </h3>
        <strong>
          {game.goals} <span>–</span> {game.against}
        </strong>
        <p>
          {outcomes[game.outcome]} · Final
          {game.box?.goals[0].length > 3 && " (OT)"}
        </p>
      </div>
      {shots && (
        <div className="analytics-game-shots">
          Shots on goal <strong>{shots.join(" – ")}</strong>
        </div>
      )}
      <div className="analytics-final-links">
        {box && (
          <ExternalLink className="button button--plain" href={box}>
            Box score
          </ExternalLink>
        )}
        {game.metrics_link && (
          <ExternalLink
            className="button button--plain"
            href={game.metrics_link}
          >
            Metrics
          </ExternalLink>
        )}
        {lineCharts[game.date] && (
          <ExternalLink
            className="button button--plain"
            href={lineCharts[game.date]}
          >
            Lines
          </ExternalLink>
        )}
      </div>
    </section>
  );
}

function SeasonSplits({ results, venues }) {
  const [situations, setSituations] = useState(true);
  const covered = results.filter((g) => g.box).length;
  const showSituations = situations && covered > 0;
  const splits = [
    ["Overall", results],
    ...venues.map((venue) => [
      venue === "Unlisted" ? "Venue unlisted" : venue,
      scoringWindow(results, venue, 0),
    ]),
    ["One-goal games", results.filter((g) => Math.abs(g.margin) === 1)],
    ["Decided by 2+", results.filter((g) => Math.abs(g.margin) >= 2)],
    ...[5, 10]
      .filter((n) => results.length >= n)
      .map((n) => [`Last ${n} games`, results.slice(-n)]),
  ];
  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <h2>Full-season splits</h2>
          <p>
            {showSituations
              ? `Verified box scores cover ${covered} of ${results.length} games.`
              : `All finals through ${dateLabel(results.at(-1).date)}.`}{" "}
            Venue and game filters don’t apply here.
          </p>
        </div>
        {covered > 0 && (
          <label className="field">
            Break down by
            <select
              value={situations ? "situation" : "standard"}
              onChange={(e) => setSituations(e.target.value === "situation")}
            >
              <option value="standard">Venue and margin</option>
              <option value="situation">Game situation</option>
            </select>
          </label>
        )}
      </div>
      <TableScroll label="Scrollable team splits">
        <table className="data-table" aria-label="Full-season splits">
          <thead>
            <tr>
              <th scope="col" className="row-header">
                Split
              </th>
              <th scope="col" className="numeric">
                GP
              </th>
              <th scope="col" className="numeric">
                W–L–T
              </th>
              <th scope="col" className="numeric">
                Goals / game
              </th>
              <th scope="col" className="numeric">
                Allowed / game
              </th>
              <th scope="col" className="numeric">
                Goal diff.
              </th>
              <th scope="col" className="numeric">
                Goal share
              </th>
            </tr>
          </thead>
          <tbody>
            {(showSituations ? gameSituations(results) : splits).map(
              ([label, games]) => {
                if (!games.length) return null;
                const { record, goals, against, margin } =
                  summarizeResults(games);
                return (
                  <tr key={label}>
                    <th scope="row" className="row-header">
                      {label}
                    </th>
                    <td className="numeric">{games.length}</td>
                    <td className="numeric">{record}</td>
                    <td className="numeric">{rate(goals, games.length)}</td>
                    <td className="numeric">{rate(against, games.length)}</td>
                    <td className="numeric">{marginLabel(margin)}</td>
                    <td className="numeric">{pct(share(goals, against))}</td>
                  </tr>
                );
              },
            )}
          </tbody>
        </table>
      </TableScroll>
    </section>
  );
}

export default function SeasonTrends() {
  const query = useSchedule();
  const [venue, setVenue] = useState("All");
  const [count, setCount] = useState(0);
  const [selectedDate, setSelectedDate] = useState(null);
  const schedule = query.data?.data;
  const { results: finals, skipped } = seasonResults(
    Array.isArray(schedule) ? schedule : [],
    SEASON_FULL,
  );
  const results = finals.map((game) => ({ ...game, box: matchBox(game) }));
  if (!results.length)
    return (
      <QueryMessage query={query} label="game results">
        {skipped
          ? "No complete scores could be verified for this season."
          : "Scoring trends will appear after the first final score."}{" "}
        <Link to="/schedule">View schedule</Link>
      </QueryMessage>
    );

  const venues = [...new Set(results.map((g) => g.venue))].sort();
  const currentVenue = venues.includes(venue) ? venue : "All";
  const games = scoringWindow(results, currentVenue, count);
  const { record, goals, against, margin } = summarizeResults(games);
  const selected = games.find((g) => g.date === selectedDate) || games.at(-1);
  const overall = query.data.team_record?.overall;
  const mismatch =
    overall &&
    [overall.wins, overall.losses, overall.ties].join("–") !==
      summarizeResults(results).record;

  return (
    <>
      <div className="section-header">
        <div>
          <h2>Scoring trends</h2>
          <p aria-live="polite">
            {games.length} {games.length === 1 ? "game" : "games"} ·{" "}
            {dateLabel(games[0].date)}
            {games.length > 1 && ` – ${dateLabel(games.at(-1).date)}`}
          </p>
        </div>
        <div className="analytics-trend-controls">
          <label className="field">
            Venue
            <select
              value={currentVenue}
              onChange={(e) => {
                setVenue(e.target.value);
                setSelectedDate(null);
              }}
            >
              <option value="All">All venues</option>
              {venues.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Games
            <select
              value={count}
              onChange={(e) => {
                setCount(Number(e.target.value));
                setSelectedDate(null);
              }}
            >
              <option value="0">All games</option>
              <option value="10">Last 10</option>
              <option value="5">Last 5</option>
            </select>
          </label>
        </div>
      </div>
      {(skipped > 0 || mismatch) && (
        <p className="notice analytics-notice" role="status">
          {skipped > 0 &&
            `${skipped} ${skipped === 1 ? "result was" : "results were"} excluded because the game details could not be verified. `}
          {mismatch &&
            "The published record differs from the completed scores shown here. "}
          <Link to="/schedule">Check schedule</Link>
        </p>
      )}
      <dl className="card analytics-metrics">
        <Metric label="Record" value={record} note="Wins · Losses · Ties" />
        <Metric
          label="Goals per game"
          value={rate(goals, games.length)}
          note={`${goals} goals scored`}
        />
        <Metric
          label="Allowed per game"
          value={rate(against, games.length)}
          note={`${against} goals against`}
        />
        <Metric
          label="Goal differential"
          value={marginLabel(margin)}
          note={`${pct(share(goals, against))} goal share`}
        />
      </dl>
      <div className="grid">
        <MarginChart
          games={games}
          selected={selected}
          onSelect={setSelectedDate}
        />
        <GameResult
          games={games}
          index={games.indexOf(selected)}
          onSelect={setSelectedDate}
        />
      </div>
      <SourceNote dataset="schedule" failedRefresh={query.isError}>
        Scores from the <Link to="/schedule">ASU schedule</Link>
      </SourceNote>
      <BoxBreakdown games={games} selected={selected} dateLabel={dateLabel} />
      <SeasonSplits results={results} venues={venues} />
    </>
  );
}
