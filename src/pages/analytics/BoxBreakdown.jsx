import React, { useState } from "react";
import { periodSummary, specialTeams } from "../../utils/boxScores";
import ExternalLink from "../../components/ExternalLink";
import SegmentedControl from "../../components/SegmentedControl";
import { pct } from "./shared";

function sampleSize(count) {
  return `${count} ${count === 1 ? "game" : "games"}`;
}

function TerritoryRow({ label, tally }) {
  const { asu, opponent, count, percent } = tally;
  return (
    <div className="analytics-territory-row">
      <div>
        <span>
          {label} <span className="footnote">· {sampleSize(count)}</span>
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
        <h4>{label}</h4>
        <span className="footnote">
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
      <p className="notice analytics-notice">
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
  const periods = [
    [null, "All"],
    [0, "1st"],
    [1, "2nd"],
    [2, "3rd"],
    ...(hasOT ? [[3, "OT"]] : []),
  ];
  return (
    <section className="page-section">
      <div className="section-header">
        <div>
          <h2>Inside the box score</h2>
          <p>
            Verified reports for {reviewed.length} of {games.length} filtered{" "}
            {games.length === 1 ? "game" : "games"}. Coverage varies by stat.
          </p>
        </div>
        <label className="field">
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
      <div className="grid">
        <section className="card span-14">
          <div className="card-header">
            <h3>ASU’s share by period</h3>
            <SegmentedControl
              label="Period"
              options={periods}
              value={activePeriod}
              onChange={setPeriod}
            />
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
        <section className="card span-10">
          <h3>Special teams and faceoffs</h3>
          <p className="footnote">Full games, including overtime</p>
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
              <ExternalLink href={g.box.source}>
                {dateLabel(g.date)} · {g.opponent}
              </ExternalLink>
              {!g.box.attempts && " · No attempt totals"}
              {!g.box.faceoffs && " · No faceoff totals"}
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
