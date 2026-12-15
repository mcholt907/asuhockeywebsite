import React, { useState } from "react";
import { Link } from "react-router-dom";
import { SEASON_SHORT } from "../../config/season";
import { useStats } from "../../hooks/queries/useStats";
import { currentGoalies } from "../../utils/analytics";
import { iceTime, number, SourceNote, QueryMessage } from "./shared";

export default function Goalies() {
  const query = useStats();
  const goalies = currentGoalies(query.data, SEASON_SHORT);
  const [rates, setRates] = useState(true);
  if (!goalies.length)
    return (
      <QueryMessage query={query} label="goalie statistics">
        No verified {SEASON_SHORT} goalie totals are available yet.{" "}
        <Link to="/stats">View player stats</Link>
      </QueryMessage>
    );

  const max = Math.max(
    1,
    ...goalies.map((g) => (rates ? g.shotsPer60 : g.faced)),
  );
  return (
    <>
      <div className="analytics-section-heading">
        <div>
          <h2>Workload in net</h2>
          <p>
            How many shots does each goalie face in a full game’s worth of ice
            time?
          </p>
        </div>
        <label className="analytics-field">
          Compare
          <select
            value={rates ? "rates" : "totals"}
            onChange={(e) => setRates(e.target.value === "rates")}
          >
            <option value="rates">Per 60 minutes</option>
            <option value="totals">Season totals</option>
          </select>
        </label>
      </div>
      <section
        className="analytics-panel analytics-goalies"
        aria-label="Goalie workload"
      >
        <div className="analytics-panel-heading">
          <h3>Shots faced {rates ? "per 60 minutes" : "this season"}</h3>
          <div className="analytics-legend">
            <span>
              <i />
              Saves
            </span>
            <span>
              <i />
              Goals allowed
            </span>
          </div>
        </div>
        <div aria-live="polite">
          {goalies.map((goalie) => {
            const saves = rates ? goalie.savesPer60 : goalie.saves;
            const goals = rates ? goalie.goalsPer60 : goalie.allowed;
            const faced = rates ? goalie.shotsPer60 : goalie.faced;
            const digits = rates ? 1 : 0;
            return (
              <section
                className="analytics-goalie"
                key={goalie.name}
                aria-label={goalie.name}
              >
                <div>
                  <h3>{goalie.name}</h3>
                  <p>
                    {goalie.minutes} minutes · {goalie.faced} shots faced
                  </p>
                  {goalie.averageSeconds != null && (
                    <p>
                      {goalie.gp} GP · ~{iceTime(goalie.averageSeconds)} per
                      appearance
                    </p>
                  )}
                </div>
                <div className="analytics-workload">
                  <div>
                    <strong>{number(faced, digits)} shots</strong>
                    <span>
                      {number(saves, digits)} saves · {number(goals, digits)}{" "}
                      allowed
                    </span>
                  </div>
                  <div aria-hidden="true">
                    <i style={{ width: `${(saves / max) * 100}%` }} />
                    <i style={{ width: `${(goals / max) * 100}%` }} />
                  </div>
                </div>
                <div>
                  <strong>
                    {number(goalie.saveRate, 3).replace(/^0\./, ".")}
                  </strong>
                  <p>Save percentage</p>
                </div>
              </section>
            );
          })}
        </div>
        <p className="analytics-footnote">
          The whole bar represents shots faced. Save percentage always uses
          season totals. Average ice time and rates use reported whole minutes.
          Shot difficulty varies.
        </p>
      </section>
      <SourceNote dataset="stats" failedRefresh={query.isError}>
        College Hockey News via <Link to="/stats">ASU player stats</Link>
      </SourceNote>
    </>
  );
}
