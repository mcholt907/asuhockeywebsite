import React, { useState } from "react";
import { Link } from "react-router-dom";
import { SEASON_SHORT } from "../../config/season";
import { useStats } from "../../hooks/queries/useStats";
import { currentSkaters, classBreakdown } from "../../utils/analytics";
import { iceTime, pct, QueryMessage, SourceLink, SourceNote } from "./shared";

export const asuStudy =
  "https://collegehockeydata.com/teams/arizona-state/?year=2026&years=10&built=goals&styleStrength=total";
const metrics = {
  goals: "Goals",
  points: "Points",
  shots: "Shots on goal",
  estimatedSeconds: "Ice time",
};

function ClassProduction() {
  const query = useStats();
  const skaters = currentSkaters(query.data, SEASON_SHORT);
  const [metric, setMetric] = useState("goals");
  if (!skaters.length)
    return (
      <QueryMessage query={query} label="player statistics">
        Class totals will appear when {SEASON_SHORT} skater stats are available.
      </QueryMessage>
    );
  const { rows, total, reported, timed } = classBreakdown(skaters, metric);
  const isTime = metric === "estimatedSeconds";
  const compareTime = !isTime && timed > 0;
  const format = (value) => (isTime ? iceTime(value) : (value ?? "—"));
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>Production by class</h2>
          <p>Who gets the minutes, and who puts the puck in the net?</p>
        </div>
        <div
          role="group"
          aria-label="Production by class"
          className="analytics-periods analytics-options"
        >
          {Object.entries(metrics).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={metric === key}
              onClick={() => setMetric(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <section
        className="analytics-panel analytics-classes"
        aria-label="Skater shares by class"
      >
        <div className="analytics-panel-heading">
          <h3 aria-live="polite">
            {format(total)}{" "}
            {isTime
              ? "estimated minutes (min:sec)"
              : metrics[metric].toLowerCase()}
          </h3>
          <div className="analytics-legend">
            <span>
              <i />
              Share of {metrics[metric].toLowerCase()}
            </span>
            {compareTime && (
              <span>
                <i />
                Ice time share
              </span>
            )}
          </div>
        </div>
        {rows.map((row) => (
          <details key={row.label}>
            <summary>
              <span className="analytics-class-name">
                {row.label}
                <small>
                  {row.players.length}{" "}
                  {row.players.length === 1 ? "skater" : "skaters"}
                </small>
              </span>
              <span className="analytics-class-bars" aria-hidden="true">
                <i style={{ width: `${row.share ?? 0}%` }} />
                {compareTime && (
                  <i style={{ width: `${row.timeShare ?? 0}%` }} />
                )}
              </span>
              <span className="analytics-class-value">
                <strong>{pct(row.share)}</strong>
                {compareTime && <small>{pct(row.timeShare)} TOI</small>}
              </span>
              <span className="analytics-class-total">
                {format(row.value)}
                <small>
                  {isTime ? "est. TOI" : metrics[metric].toLowerCase()}
                </small>
              </span>
            </summary>
            <ul aria-label={row.label}>
              {[...row.players]
                .sort((a, b) => (b[metric] ?? -1) - (a[metric] ?? -1))
                .map((player) => (
                  <li key={player.name}>
                    <span>{player.name}</span>
                    <strong>{format(player[metric])}</strong>
                  </li>
                ))}
            </ul>
          </details>
        ))}
        <p className="analytics-footnote">
          Open a class to see its skaters. Shares use reported skater totals
          across all situations. We estimate time on ice (TOI) from average ice
          time × games played. {timed} of {skaters.length} skaters have positive
          ice time.
          {reported < skaters.length &&
            ` ${reported} of ${skaters.length} have a reported value for this metric.`}
        </p>
      </section>
      <SourceNote dataset="stats" failedRefresh={query.isError}>
        College Hockey News via <Link to="/stats">ASU player stats</Link>
      </SourceNote>
    </>
  );
}

// Keep both embedded credits visible and pair each unchanged export with
// the study and filters used to create it.
const teamStats = (metric) =>
  `https://collegehockeydata.com/explorers/team-stats/?season=2026&conference=NCHC&conferenceOnly=1&teams=31&metric=${metric}&minGames=1&team=31&marks=dots`;
const studies = [
  {
    id: "game-control",
    label: "Game control",
    height: 1510,
    url: "https://collegehockeydata.com/explorers/game-control/?competition=men&season=2026",
    title: "How often did ASU play with a lead?",
    insight:
      "Over 18 games through Dec. 12, the Sun Devils led for 23.7% of game time, played tied for 44.6% and trailed for 31.7%.",
    alt: "Time leading, tied and trailing in all games. Arizona State ranked eighth of ten NCHC teams in time leading.",
  },
  {
    id: "shots",
    label: "Shots",
    height: 1020,
    url: teamStats("shots"),
    title: "Which teams traded the most shots?",
    insight:
      "ASU put more shots on goal per game than the median NCHC team and allowed the most. Farther right means fewer shots allowed.",
    alt: "Shots on goal for and against per regular-season game through Dec. 13. Arizona State sits above and left of the median lines.",
  },
  {
    id: "special-teams",
    label: "Special teams",
    height: 1020,
    url: teamStats("special"),
    title: "How did the power play and penalty kill compare?",
    insight:
      "ASU converted power plays more often than the median NCHC team, but its penalty kill fell below the conference median.",
    alt: "Power play versus penalty kill percentages in regular-season games through Dec. 13. Arizona State sits in the lower right quadrant.",
  },
  {
    id: "transfers",
    label: "Transfers",
    height: 1440,
    url: "https://collegehockeydata.com/explorers/roster-origins/?season=2026&conference=NCHC&sort=11&team=24&focus=11",
    title: "How much of the roster came from transfers?",
    insight:
      "Transfers made up 37.9% of ASU’s 29-player roster, the largest share in the NCHC. The roster count includes goalies.",
    alt: "Previous leagues of all rostered players across the NCHC. Arizona State leads in transfer share, followed by St. Thomas and St. Cloud State.",
  },
];

function ConferenceStudies() {
  const [study, setStudy] = useState(studies[0]);
  const image = `/assets/analytics/chd-2026-12-14/${study.id}.png`;
  return (
    <section className="analytics-conference">
      <div className="analytics-section-heading">
        <div>
          <h2>ASU in the NCHC</h2>
          <p>2026–27 · Ten NCHC programs · Snapshots from Dec. 14, 2026</p>
        </div>
        <div
          className="analytics-periods analytics-options"
          role="group"
          aria-label="NCHC studies"
        >
          {studies.map((item) => (
            <button
              key={item.id}
              aria-pressed={item === study}
              onClick={() => setStudy(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
      <figure className="analytics-study">
        <figcaption>
          <div aria-live="polite">
            <h3>{study.title}</h3>
            <p>{study.insight}</p>
          </div>
          <div className="analytics-study-links">
            <span>
              Chart by{" "}
              <SourceLink href={study.url}>College Hockey Data</SourceLink>
            </span>
            <SourceLink href={image}>Open full-size chart</SourceLink>
          </div>
        </figcaption>
        <p className="analytics-scroll-hint">
          Scroll sideways to see the whole chart ↔
        </p>
        <div
          key={study.id}
          className="analytics-study-chart"
          tabIndex="0"
          role="region"
          aria-label={`Scrollable ${study.label.toLowerCase()} chart`}
        >
          <img src={image} width="1600" height={study.height} alt={study.alt} />
        </div>
      </figure>
      <p className="analytics-source-line">
        Game comparisons include nonconference opponents. Explore the{" "}
        <SourceLink href={asuStudy}>Arizona State team profile</SourceLink> or{" "}
        <SourceLink href={asuStudy + "#history"}>ten-year history</SourceLink>{" "}
        at College Hockey Data.
      </p>
    </section>
  );
}

export default function TeamProfile() {
  return (
    <>
      <ClassProduction />
      {SEASON_SHORT === "2026-27" && <ConferenceStudies />}
    </>
  );
}
