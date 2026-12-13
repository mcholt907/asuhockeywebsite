import React, { useState } from "react";
import { periodSummary, specialTeams } from "../../utils/boxScores";
import { SourceLink, pct } from "./shared";

function sampleSize(count) {
  return `${count} ${count === 1 ? "game" : "games"}`;
}

function TerritoryRow({ label, tally }) {
  const { asu, opponent, count, percent } = tally;
  return (
    <div className="analytics-territory-row">
      <div>
        <span>
          {label} <small>· {sampleSize(count)}</small>
        </span>
        <strong>{pct(percent)}</strong>
      </div>
      <div>
        <span>{count ? asu : "—"}</span>
        <div className="analytics-territory-track" aria-hidden="true">
          {percent != null && <i style={{ width: `${percent}%` }} />}
        </div>
        <span>{count ? opponent : "—"}</span>
      </div>
    </div>
  );
}

function Conversion({ label, tally }) {
  const { made, total, count } = tally;
  return (
    <div className="analytics-conversion">
      <div>
        <h3>{label}</h3>
        <span>
          {count ? `${made} of ${total}` : "No data"} · {sampleSize(count)}
        </span>
      </div>
      <strong>{pct(total ? (100 * made) / total : null)}</strong>
    </div>
  );
}

export default function BoxBreakdown({ games, selected, dateLabel }) {
  const [period, setPeriod] = useState(null);
  const [single, setSingle] = useState(false);
  const reviewed = games.filter((g) => g.box);
  if (!reviewed.length)
    return (
      <p className="analytics-coverage">
        Period stats will appear once ASU’s box scores for these games have been
        checked.
      </p>
    );
  const showSelected = single && !!selected.box;
  const sample = showSelected ? [selected] : reviewed;
  const boxes = sample.map((g) => g.box);
  const hasOT = boxes.some((box) => box.goals[0].length > 3);
  const activePeriod = period === 3 && !hasOT ? null : period;
  const stats = periodSummary(boxes, activePeriod);
  const teams = specialTeams(boxes);
  const periods = ["1st", "2nd", "3rd", ...(hasOT ? ["OT"] : [])];
  return (
    <section className="analytics-box-breakdown">
      <div className="analytics-section-heading">
        <div>
          <h2>Inside the box score</h2>
          <p>
            Verified reports for {reviewed.length} of {games.length} filtered{" "}
            {games.length === 1 ? "game" : "games"}. Coverage varies by stat.
          </p>
        </div>
        <label className="analytics-field">
          Show stats for
          <select
            value={showSelected ? "game" : "window"}
            onChange={(e) => setSingle(e.target.value === "game")}
          >
            <option value="window">Filtered games</option>
            <option value="game" disabled={!selected.box}>
              {dateLabel(selected.date)} · {selected.opponent}
            </option>
          </select>
        </label>
      </div>
      <div className="analytics-team-grid">
        <section className="analytics-panel analytics-territory">
          <div className="analytics-panel-heading">
            <h3>ASU’s share by period</h3>
            <div className="analytics-periods" role="group" aria-label="Period">
              <button
                aria-pressed={activePeriod === null}
                onClick={() => setPeriod(null)}
              >
                All
              </button>
              {periods.map((label, i) => (
                <button
                  key={i}
                  aria-pressed={activePeriod === i}
                  onClick={() => setPeriod(i)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="analytics-territory-key">
            <span>ASU</span>
            <span>50%</span>
            <span>Opponent</span>
          </div>
          <div aria-live="polite">
            <TerritoryRow label="All attempts (Corsi)" tally={stats.attempts} />
            <TerritoryRow
              label="Unblocked attempts (Fenwick)"
              tally={stats.unblocked}
            />
            <TerritoryRow label="Shots on goal" tally={stats.shots} />
            <TerritoryRow label="Goals" tally={stats.goals} />
          </div>
        </section>
        <section className="analytics-panel analytics-special">
          <h3>Special teams and faceoffs</h3>
          <p>Full games, including overtime</p>
          <Conversion label="Power play" tally={teams.powerPlay} />
          <Conversion label="Penalty kill" tally={teams.penaltyKill} />
          <Conversion label="Faceoffs won" tally={teams.faceoffs} />
        </section>
      </div>
      <details className="analytics-box-sources">
        <summary>ASU Athletics box scores ({sample.length})</summary>
        <ul>
          {sample.map((g) => (
            <li key={g.date}>
              <SourceLink href={g.box.source}>
                {dateLabel(g.date)} · {g.opponent}
              </SourceLink>
              {!g.box.attempts && " · No attempt totals"}
              {!g.box.faceoffs && " · No faceoff totals"}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
