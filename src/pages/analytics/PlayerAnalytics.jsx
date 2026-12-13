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
  number,
  signed,
  pct,
} from "./shared";

const rate = (value) => number(value, 2);
const currentColumns = [
  ["gp", "GP", "games played"],
  ["goals", "G", "goals"],
  ["assists", "A", "assists"],
  ["points", "Pts", "points"],
  ["pointsPerGame", "Pts/GP", "points per game", rate],
  ["shots", "Shots", "shots on goal"],
  ["shotsPerGame", "SOG/GP", "shots per game", rate],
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
  const [position, setPosition] = useState("All");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState({
    key: defaultSort,
    descending: true,
  });
  const filtered = players
    .filter(
      (p) =>
        (!minimum || p.gp >= minimum) &&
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

const comparisons = [
  ["pointsPerGame", "Points / game", rate],
  ["goalsPerGame", "Goals / game", rate],
  ["assistsPerGame", "Assists / game", rate],
  ["shotsPerGame", "Shots / game", rate],
  ["shooting", "Shooting %", pct],
];

function PlayerComparison({ skaters }) {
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
            <th scope="col">Rate</th>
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
        Each row scales to the higher rate. Shooting percentage is goals divided
        by shots on goal. A dash means the rate is unavailable.
      </p>
    </section>
  );
}

export function CurrentPlayers() {
  const query = useStats();
  const skaters = currentSkaters(query.data, SEASON_SHORT);

  if (!skaters.length)
    return (
      <QueryMessage query={query} label="player statistics">
        No verified {SEASON_SHORT} skater totals are available yet.{" "}
        <Link to="/stats">View player stats</Link>
      </QueryMessage>
    );

  return (
    <>
      {skaters.length >= 2 && (
        <>
          <div className="analytics-section-heading">
            <div>
              <h2>Compare skaters</h2>
              <p>
                Season rates use each skater’s games played. Ice time and
                special teams can affect the comparison.
              </p>
            </div>
          </div>
          <PlayerComparison skaters={skaters} />
        </>
      )}
      <SourceNote dataset="stats" failedRefresh={query.isError}>
        College Hockey News via <Link to="/stats">ASU player stats</Link>
      </SourceNote>
      <div className="analytics-section-heading analytics-leaderboard">
        <h2>Skater scoring and shooting</h2>
      </div>
      <PlayerTable
        players={skaters}
        columns={currentColumns}
        defaultSort="points"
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
