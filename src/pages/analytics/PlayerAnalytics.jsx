import React, { useState } from "react";
import { Link } from "react-router-dom";
import { SEASON_SHORT } from "../../config/season";
import { sources, players as sample } from "../../data/analyticsSnapshot";
import { useStats } from "../../hooks/queries/useStats";
import { currentSkaters, finishing, perGame } from "../../utils/analytics";
import {
  SourceLink,
  SourceNote,
  QueryMessage,
  iceTime,
  number,
  signed,
  pct,
} from "./shared";

const rate = (value) => number(value, 2);
const usageColumns = [
  ["averageSeconds", "TOI/G", "ice time per game", iceTime],
  ["estimatedSeconds", "Est. TOI", "estimated ice time", iceTime],
  ["gp", "GP", "games played"],
];
const currentColumns = [
  ...usageColumns,
  ["goals", "G", "goals"],
  ["assists", "A", "assists"],
  ["points", "Pts", "points"],
  ["pointsPerGame", "Pts/GP", "points per game", rate],
  ["shots", "Shots", "shots on goal"],
  ["shotsPerGame", "SOG/GP", "shots per game", rate],
  ["shooting", "Sh%", "shooting percentage", pct],
];
const rateColumns = [
  ["pointsPer60", "Pts/60", "points per 60 minutes", rate],
  ...usageColumns,
  ["goalsPer60", "G/60", "goals per 60 minutes", rate],
  ["assistsPer60", "A/60", "assists per 60 minutes", rate],
  ["shotsPer60", "SOG/60", "shots per 60 minutes", rate],
  ["pimPer60", "PIM/60", "penalty minutes per 60 minutes", rate],
  ["shooting", "Sh%", "shooting percentage", pct],
];
const archiveColumns = [
  ["gp", "GP", "games played"],
  ["attempts", "Attempts", "attempts"],
  ["attemptsPerGame", "Att/GP", "attempts per game", rate],
  ["goals", "Goals", "goals"],
  ["xg", "xG", "expected goals", number],
  ["finish", "G − xG", "goals minus expected", signed],
];
const archivedPlayers = sample.map((p) => ({
  ...p,
  attemptsPerGame: perGame(p.attempts, p.gp),
  finish: finishing(p.goals, p.xg),
}));

function PlayerTable({ players, columns, defaultSort, archive = false }) {
  const [minimum, setMinimum] = useState(0);
  const [minutes, setMinutes] = useState(0);
  const [position, setPosition] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedSort, setSort] = useState(null);
  const sort = columns.some(([key]) => key === selectedSort?.key)
    ? selectedSort
    : { key: defaultSort, descending: true };
  const filtered = players
    .filter(
      (p) =>
        (!minimum || p.gp >= minimum) &&
        (!minutes || p.estimatedSeconds >= minutes * 60) &&
        (position === "All" || p.position === position) &&
        p.name.toLowerCase().includes(search.toLowerCase().trim()),
    )
    .sort((a, b) => {
      const left = a[sort.key],
        right = b[sort.key];
      const byName = a.name.localeCompare(b.name);
      if (left == null || right == null)
        return left == right ? byName : left == null ? 1 : -1;
      return (left - right) * (sort.descending ? -1 : 1) || byName;
    });
  const setColumn = (key) =>
    setSort({ key, descending: sort.key === key ? !sort.descending : true });
  return (
    <>
      <div className="analytics-player-controls">
        <label className="analytics-field">
          Search players
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Find a player…"
          />
        </label>
        <label className="analytics-field">
          Position
          <select
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          >
            <option value="All">All skaters</option>
            <option value="F">Forwards</option>
            <option value="D">Defensemen</option>
          </select>
        </label>
        {!archive && (
          <>
            <label className="analytics-field">
              Minimum games
              <select
                value={minimum}
                onChange={(e) => setMinimum(Number(e.target.value))}
              >
                <option value="0">Any</option>
                <option value="5">5+</option>
                <option value="10">10+</option>
                <option value="15">15+</option>
              </select>
            </label>
            <label className="analytics-field">
              Minimum ice time
              <select
                value={minutes}
                onChange={(e) => setMinutes(Number(e.target.value))}
              >
                <option value="0">Any</option>
                {[60, 120, 180, 240, 300].map((n) => (
                  <option key={n} value={n}>
                    {n}+ min
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
        <span aria-live="polite">
          {filtered.length} of {players.length}{" "}
          {archive ? "selected skaters" : "skaters"}
        </span>
      </div>
      <section className="analytics-panel analytics-player-panel">
        <div
          className="analytics-table-scroll"
          tabIndex="0"
          role="region"
          aria-label="Scrollable player statistics"
        >
          <table className="analytics-table" aria-label="Player analytics">
            <thead>
              <tr>
                <th scope="col">Player</th>
                {columns.map(([key, title, label]) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={
                      sort.key === key
                        ? sort.descending
                          ? "descending"
                          : "ascending"
                        : "none"
                    }
                  >
                    <button
                      onClick={() => setColumn(key)}
                      aria-label={`Sort by ${label}`}
                    >
                      {title}
                      <span aria-hidden="true">
                        {sort.key === key
                          ? sort.descending
                            ? " ↓"
                            : " ↑"
                          : " ↕"}
                      </span>
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr key={p.name}>
                  <th scope="row">
                    {p.name}
                    <span>{p.position === "F" ? "Forward" : "Defense"}</span>
                  </th>
                  {columns.map(([key, , , format]) => (
                    <td
                      key={key}
                      className={
                        key === "finish" && p.finish >= 0
                          ? "analytics-positive"
                          : undefined
                      }
                    >
                      {p[key] == null ? "—" : format ? format(p[key]) : p[key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <p className="analytics-empty" role="status">
            No players match these filters.
          </p>
        )}
      </section>
    </>
  );
}

const gameComparisons = [
  ["pointsPerGame", "Points / game", rate],
  ["goalsPerGame", "Goals / game", rate],
  ["assistsPerGame", "Assists / game", rate],
  ["shotsPerGame", "Shots / game", rate],
];

const iceComparisons = [
  ["pointsPer60", "Points / 60", rate],
  ["goalsPer60", "Goals / 60", rate],
  ["assistsPer60", "Assists / 60", rate],
  ["shotsPer60", "Shots / 60", rate],
  ["pimPer60", "PIM / 60", rate],
];

function PlayerComparison({ skaters, per60 }) {
  const comparisons = [
    ["averageSeconds", "TOI / game", iceTime],
    ["estimatedSeconds", "Est. TOI", iceTime],
    ...(per60 ? iceComparisons : gameComparisons),
    ["shooting", "Shooting %", pct],
  ];
  const [first, setFirst] = useState(skaters[0].name);
  const [second, setSecond] = useState(skaters[1].name);
  const left = skaters.find((p) => p.name === first) || skaters[0];
  const others = skaters.filter((p) => p !== left);
  const right = others.find((p) => p.name === second) || others[0];
  const options = [...skaters].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <section
      aria-label="Compare skaters"
      className="analytics-panel analytics-compare"
    >
      <div className="analytics-compare-controls">
        {[left, right].map((player, i) => (
          <label key={i} className="analytics-field">
            <select
              aria-label={i ? "Second skater" : "First skater"}
              title={player.name}
              value={player.name}
              onChange={(e) => (i ? setSecond : setFirst)(e.target.value)}
            >
              {options.map((p) => (
                <option key={p.name} disabled={p === (i ? left : right)}>
                  {p.name}
                </option>
              ))}
            </select>
            <span>
              {player.position === "F" ? "Forward" : "Defense"} ·{" "}
              {player.gp ?? "—"} GP · {player.points ?? "—"} pts
            </span>
          </label>
        ))}
      </div>
      <table aria-label={`${left.name} and ${right.name} season rates`}>
        <thead>
          <tr>
            <th scope="col">{left.name}</th>
            <th scope="col">Stat</th>
            <th scope="col">{right.name}</th>
          </tr>
        </thead>
        <tbody>
          {comparisons.map(([key, label, format]) => {
            const max = Math.max(left[key] ?? 0, right[key] ?? 0);
            const value = (player) => (
              <td>
                <div>
                  <strong>{format(player[key])}</strong>
                  <span aria-hidden="true">
                    <i
                      style={{
                        width:
                          max && player[key] != null
                            ? `${(100 * player[key]) / max}%`
                            : "0%",
                      }}
                    />
                  </span>
                </div>
              </td>
            );
            return (
              <tr key={key}>
                {value(left)}
                <th scope="row">{label}</th>
                {value(right)}
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="analytics-footnote">
        Bars scale to the higher value in each row. Shots are on goal.
        {per60 && " PIM means penalty minutes."} A dash marks unavailable
        values.
      </p>
    </section>
  );
}

export function CurrentPlayers() {
  const query = useStats();
  const skaters = currentSkaters(query.data, SEASON_SHORT);
  const [per60, setPer60] = useState(false);

  if (!skaters.length)
    return (
      <QueryMessage query={query} label="player statistics">
        No verified {SEASON_SHORT} skater totals are available yet.{" "}
        <Link to="/stats">View player stats</Link>
      </QueryMessage>
    );

  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>{skaters.length >= 2 ? "Compare skaters" : "Skater rates"}</h2>
          <p>
            {per60
              ? "Compare production over 60 minutes on the ice. Short appearances can inflate rates."
              : "Compare production per appearance or switch to per 60 minutes to account for playing time."}
          </p>
        </div>
        <div
          role="group"
          aria-label="Skater rates"
          className="analytics-periods analytics-options"
        >
          <button aria-pressed={!per60} onClick={() => setPer60(false)}>
            Per game
          </button>
          <button aria-pressed={per60} onClick={() => setPer60(true)}>
            Per 60 min
          </button>
        </div>
      </div>
      {skaters.length >= 2 && (
        <PlayerComparison skaters={skaters} per60={per60} />
      )}
      <p className="analytics-footnote">
        Time on ice (TOI) uses minutes and seconds across all situations. We
        estimate season TOI from the reported average × games played. Per-60
        rates require positive ice time.
      </p>
      <SourceNote dataset="stats" failedRefresh={query.isError}>
        College Hockey News via <Link to="/stats">ASU player stats</Link>
      </SourceNote>
      <div className="analytics-section-heading analytics-leaderboard">
        <h2>
          {per60
            ? "Skater production per 60 minutes"
            : "Skater scoring and shooting"}
        </h2>
      </div>
      <PlayerTable
        players={skaters}
        columns={per60 ? rateColumns : currentColumns}
        defaultSort={per60 ? "pointsPer60" : "points"}
      />
    </>
  );
}

export function ArchivePlayers() {
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>Who is creating offense?</h2>
          <p>Eight selected skaters • season totals • all situations</p>
        </div>
      </div>
      <PlayerTable
        players={archivedPlayers}
        columns={archiveColumns}
        defaultSort="attemptsPerGame"
        archive
      />
      <div className="analytics-player-explain">
        <section className="analytics-panel">
          <h3>Volume and finishing</h3>
          <p>
            Attempts per game shows how often a player shoots, including misses
            and blocks. G − xG compares goals with the provider’s expected goals
            estimate.
          </p>
          <p>
            A positive number means more goals than expected. It can reflect
            finishing skill or variation; it is not proof of sustainable
            performance.
          </p>
        </section>
        <section className="analytics-panel">
          <h3>Individual attempts ≠ on-ice Corsi</h3>
          <p>
            These attempts belong to the shooter. They do not include all events
            while that player is on the ice. Ice time, role and linemates affect
            the comparison.
          </p>
          <p>
            Eight skaters are a research sample, not a complete roster or a team
            leaderboard. Player on-ice shares and per-60 rates need additional
            validated data.
          </p>
        </section>
      </div>
      <p className="analytics-source-line">
        Sources:{" "}
        <SourceLink href={sources.players}>CHN player totals</SourceLink> ·{" "}
        <SourceLink href={sources.advanced}>
          CHN individual attempts & xG
        </SourceLink>
      </p>
    </>
  );
}
