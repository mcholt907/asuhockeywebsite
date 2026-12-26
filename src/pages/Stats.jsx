// src/pages/Stats.jsx
import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import SegmentedControl from "../components/SegmentedControl";
import SortableTable from "../components/SortableTable";
import { useStats } from "../hooks/queries/useStats";
import { SEASON_SHORT } from "../config/season";
import "./Stats.css";

function Stats() {
  const { data, isLoading: loading, isError } = useStats();
  const stats = {
    skaters: data?.skaters || [],
    goalies: data?.goalies || [],
  };
  const error = isError ? "Failed to load stats data." : "";
  const [activeTab, setActiveTab] = useState("skaters");

  // Helper to find leaders safely
  const getLeaders = (data, key, count = 3) => {
    if (!data || !Array.isArray(data)) return [];

    // Normalize key lookup (handle 'Pts' vs 'Pts.')
    const findKey = (row, k) => {
      if (row[k] !== undefined) return k;
      if (k === "Pts" && row["Pts."] !== undefined) return "Pts.";
      if (k === "Name" && row["Name, Yr"] !== undefined) return "Name, Yr";
      return k; // Fallback
    };

    return data
      .filter((p) => {
        const actualKey = findKey(p, key);
        return (
          p && p[actualKey] !== undefined && !isNaN(parseFloat(p[actualKey]))
        );
      })
      .sort((a, b) => {
        const kA = findKey(a, key);
        const kB = findKey(b, key);
        return parseFloat(b[kB]) - parseFloat(a[kA]);
      })
      .slice(0, count);
  };

  const TopPerformerCard = ({ title, metric, data }) => (
    <section className="card span-m-8 span-8">
      <h2>{title}</h2>
      <ol>
        {data.map((player, idx) => {
          // Name extraction logic
          let name =
            player.Player || player["Name, Yr"] || player.Name || "Unknown";
          if (name.includes(",")) {
            name = name.split(",")[0].trim();
          }

          // Value extraction logic
          let value = player[metric];
          if (value === undefined && metric === "Pts") value = player["Pts."];

          return (
            <li key={idx}>
              <span className="secondary" aria-hidden="true">
                {idx + 1}
              </span>
              <span>{name}</span>
              <strong>{value}</strong>
            </li>
          );
        })}
      </ol>
      {data.length === 0 && <p className="secondary">No data available</p>}
    </section>
  );

  if (loading)
    return (
      <div className="page">
        <p className="loading-message" role="status">
          Loading player stats…
        </p>
      </div>
    );
  if (error)
    return (
      <div className="page">
        <p className="error-message" role="alert">
          {error}
        </p>
      </div>
    );

  // Derive leaders (assuming standard headers exist, adjust if needed)
  const goalLeaders = getLeaders(stats.skaters, "G");
  const assistLeaders = getLeaders(stats.skaters, "A");
  const pointLeaders = getLeaders(stats.skaters, "Pts");

  // Dynamic headers extraction
  const skaterHeaders =
    stats.skaters.length > 0 ? Object.keys(stats.skaters[0]) : [];
  const goalieHeaders =
    stats.goalies.length > 0 ? Object.keys(stats.goalies[0]) : [];

  const hasStats = stats.skaters.length > 0 || stats.goalies.length > 0;
  const seasonLabel = data?.season;
  const isPriorSeason = Boolean(data?.isPriorSeason);

  return (
    <div className="page stats-page">
      <Helmet>
        <title>ASU Hockey Player Stats & Leaders | Forks Up Pucks</title>
        <meta
          name="description"
          content={`ASU Sun Devils Men's Hockey player statistics, goal leaders, and analytics for the ${SEASON_SHORT} season.`}
        />
        <meta
          property="og:title"
          content="ASU Hockey Player Stats & Leaders | Forks Up Pucks"
        />
        <meta
          property="og:description"
          content={`ASU Sun Devils Men's Hockey player statistics, goal leaders, and analytics for the ${SEASON_SHORT} season.`}
        />
        <meta property="og:url" content="https://forksuppucks.com/stats/" />
        <meta
          name="twitter:title"
          content="ASU Hockey Player Stats & Leaders | Forks Up Pucks"
        />
        <meta
          name="twitter:description"
          content={`ASU Sun Devils Men's Hockey player statistics, goal leaders, and analytics for the ${SEASON_SHORT} season.`}
        />
        <link rel="canonical" href="https://forksuppucks.com/stats/" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Home",
                item: "https://forksuppucks.com/",
              },
              {
                "@type": "ListItem",
                position: 2,
                name: "Stats",
                item: "https://forksuppucks.com/stats/",
              },
            ],
          })}
        </script>
      </Helmet>
      <PageHeader
        title="ASU Hockey Player Stats"
        subtitle="Player statistics and team leaders"
      >
        <Link to="/analytics" className="button">
          Compare skaters and explore scoring trends
        </Link>
      </PageHeader>

      {isPriorSeason && seasonLabel && (
        <p className="notice">
          Showing final stats from the {seasonLabel} season — current-season
          stats will appear once the puck drops
        </p>
      )}

      {/* Top Performers Section */}
      {stats.skaters.length > 0 && (
        <div className="grid stats-leaders">
          <TopPerformerCard
            title="Goal Leaders"
            metric="G"
            data={goalLeaders}
          />
          <TopPerformerCard
            title="Assist Leaders"
            metric="A"
            data={assistLeaders}
          />
          <TopPerformerCard
            title="Point Leaders"
            metric="Pts"
            data={pointLeaders}
          />
        </div>
      )}

      {!hasStats ? (
        <p className="empty-message">
          No player stats are available yet. Stats will appear here once the new
          season gets underway — Forks Up!
        </p>
      ) : (
        <section>
          <div className="section-header">
            <h2>Season Totals</h2>
            <SegmentedControl
              label="Player type"
              options={[
                ["skaters", "Skaters"],
                ["goalies", "Goalies"],
              ]}
              value={activeTab}
              onChange={setActiveTab}
            />
          </div>
          {activeTab === "skaters" ? (
            <SortableTable
              key="skaters"
              label="Skater statistics"
              data={stats.skaters}
              headers={skaterHeaders}
              defaultSortKey="Pts."
            />
          ) : (
            <SortableTable
              key="goalies"
              label="Goalie statistics"
              data={stats.goalies}
              headers={goalieHeaders}
              defaultSortKey="GP"
            />
          )}
        </section>
      )}
    </div>
  );
}

export default Stats;
