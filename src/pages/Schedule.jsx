import React, { useMemo } from "react";
import { Helmet } from "react-helmet-async";
import ExternalLink from "../components/ExternalLink";
import PageHeader from "../components/PageHeader";
import { useSchedule } from "../hooks/queries/useSchedule";
// Game date (YYYY-MM-DD) -> public path of that game's line chart image.
// Maintained by `npm run add-line-chart`; see scripts/add-line-chart.js.
import lineCharts from "../data/lineCharts.json";
import {
  SEASON_FULL,
  SEASON_SHORT,
  PRIOR_SEASON_SHORT,
} from "../config/season";
import "./Schedule.css";

function Game({ game, date }) {
  // Line charts are posted on game day, so they can appear before a result
  // exists.
  const lineChart = lineCharts[game.date];
  const links =
    game.result || lineChart
      ? [
          ["Box", game.box_link],
          ["Metrics", game.metrics_link],
          ["Lines", lineChart],
        ].filter(([, href]) => href)
      : [];

  return (
    <li className="list-row schedule-item">
      <div className="game-date">
        <span className="row-title">{date}</span>
        <span className="row-detail">{game.status}</span>
      </div>
      <div className="list-row-main">
        <span className="row-title">
          {game.status === "Home" ? "vs." : "at"} {game.opponent}
        </span>
        <span className="row-detail">{game.location}</span>
        {game.notes && <span className="row-detail">{game.notes}</span>}
      </div>
      {links.length > 0 && (
        <div className="game-links">
          {links.map(([label, href]) => (
            <ExternalLink
              key={label}
              href={href}
              className="button button--plain"
              aria-label={`${label}, ${game.opponent}, ${date}`}
            >
              {label}
            </ExternalLink>
          ))}
        </div>
      )}
      {game.result ? (
        <div
          className={`result-badge result-badge-${game.result.charAt(0).toLowerCase()}`}
        >
          <span>{game.result.charAt(0)}</span>
          <span>{game.result.slice(2)}</span>
        </div>
      ) : (
        game.time &&
        game.time !== "TBD" && <span className="game-time">{game.time}</span>
      )}
    </li>
  );
}

function Schedule() {
  const { data, isLoading: loading, isError } = useSchedule();

  const games = useMemo(() => {
    if (!data?.data || !Array.isArray(data.data)) return [];
    return [...data.data].sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [data]);

  // team_record can carry only CHN's NPI/KRACH when the USCHO record scrape
  // fails, so treat it as a record only when the overall line is present.
  const teamRecord = data?.team_record?.overall ? data.team_record : null;
  // Until a game has a result, a non-empty scraped record is last season's
  // final. Once USCHO resets for the new season it reads 0-0 and is current.
  const seasonStarted = games.some((game) => game.result);
  const recordHasGames =
    teamRecord?.overall &&
    teamRecord.overall.wins +
      teamRecord.overall.losses +
      teamRecord.overall.ties >
      0;
  const showingPriorSeason = recordHasGames && !seasonStarted;
  const error = isError
    ? "Failed to load schedule data. Please try again later."
    : null;

  const formatDate = (dateString) => {
    if (!dateString || dateString === "TBD") return "Date TBD";
    const options = { month: "short", day: "numeric", timeZone: "UTC" };
    const dateParts = dateString.split("-");
    const date = new Date(
      Date.UTC(
        parseInt(dateParts[0]),
        parseInt(dateParts[1]) - 1,
        parseInt(dateParts[2]),
      ),
    );
    return date.toLocaleDateString("en-US", options);
  };

  const formatMonth = (dateString) =>
    /^\d{4}-\d{2}/.test(dateString || "")
      ? new Date(dateString.slice(0, 7)).toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })
      : "Date TBD";

  const formatRecord = (r) =>
    r.ties > 0 ? `${r.wins}-${r.losses}-${r.ties}` : `${r.wins}-${r.losses}`;

  // Calculate overall record from game results
  const calculateRecord = () => {
    let wins = 0;
    let losses = 0;
    let ties = 0;

    games.forEach((game) => {
      if (game.result) {
        const result = game.result.toLowerCase();
        // Check for win patterns: "W", "5-3 W", etc.
        if (result.includes("w") || result.match(/\d+-\d+.*w/i)) {
          wins++;
        }
        // Check for loss patterns: "L", "2-4 L", etc.
        else if (result.includes("l") || result.match(/\d+-\d+.*l/i)) {
          losses++;
        }
        // Check for tie/OT loss patterns: "T", "OTL", "SOL", etc.
        else if (
          result.includes("t") ||
          result.includes("otl") ||
          result.includes("sol")
        ) {
          ties++;
        }
      }
    });

    return { wins, losses, ties };
  };

  const recordStats = teamRecord
    ? [
        ["Overall", teamRecord.overall],
        ["NCHC", teamRecord.conf],
        ["Home", teamRecord.home],
        ["Away", teamRecord.away],
      ].filter(([, record]) => record)
    : [["Overall", calculateRecord()]];

  // Games are already in date order, so months come out in order too.
  const months = new Map();
  games.forEach((game) => {
    const month = formatMonth(game.date);
    months.set(month, [...(months.get(month) || []), game]);
  });

  if (loading) {
    return (
      <div className="page">
        <p className="loading-message" role="status">
          Loading schedule…
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page">
        <p className="error-message" role="alert">
          {error}
        </p>
      </div>
    );
  }

  return (
    <div className="page schedule-page">
      <Helmet>
        <title>{`ASU Hockey Schedule & Scores (${SEASON_FULL}) | Forks Up Pucks`}</title>
        <meta
          name="description"
          content={`Full ${SEASON_SHORT} ASU Sun Devils Men's Hockey schedule, live scores, broadcast details, and game results.`}
        />
        <meta
          property="og:title"
          content={`ASU Hockey Schedule & Scores (${SEASON_FULL}) | Forks Up Pucks`}
        />
        <meta
          property="og:description"
          content={`Full ${SEASON_SHORT} ASU Sun Devils Men's Hockey schedule, live scores, broadcast details, and game results.`}
        />
        <meta property="og:url" content="https://forksuppucks.com/schedule/" />
        <meta
          name="twitter:title"
          content={`ASU Hockey Schedule & Scores (${SEASON_FULL}) | Forks Up Pucks`}
        />
        <meta
          name="twitter:description"
          content={`Full ${SEASON_SHORT} ASU Sun Devils Men's Hockey schedule, live scores, broadcast details, and game results.`}
        />
        <link rel="canonical" href="https://forksuppucks.com/schedule/" />
        {games.length > 0 && (
          <script type="application/ld+json">
            {JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                ...games.map((game) => ({
                  "@type": "SportsEvent",
                  name: `Arizona State ${game.status === "Home" ? "vs." : "at"} ${game.opponent}`,
                  description: `Arizona State Sun Devils Men's Hockey game ${game.status === "Home" ? "vs." : "at"} ${game.opponent}.`,
                  image: "https://forksuppucks.com/logo512.png",
                  startDate: game.date,
                  endDate: game.date,
                  location: {
                    "@type": "Place",
                    name:
                      game.location ||
                      (game.status === "Home"
                        ? "Mullett Arena"
                        : `${game.opponent} Arena`),
                    address:
                      game.location ||
                      (game.status === "Home"
                        ? "Mullett Arena, Tempe, AZ"
                        : "TBD"),
                  },
                  homeTeam:
                    game.status === "Home"
                      ? {
                          "@type": "SportsTeam",
                          name: "Arizona State Sun Devils",
                        }
                      : { "@type": "SportsTeam", name: game.opponent },
                  awayTeam:
                    game.status === "Home"
                      ? { "@type": "SportsTeam", name: game.opponent }
                      : {
                          "@type": "SportsTeam",
                          name: "Arizona State Sun Devils",
                        },
                  performer: [
                    { "@type": "SportsTeam", name: "Arizona State Sun Devils" },
                    { "@type": "SportsTeam", name: game.opponent },
                  ],
                  organizer: {
                    "@type": "Organization",
                    name: "Arizona State University Hockey",
                    url: "https://forksuppucks.com/",
                  },
                  offers: {
                    "@type": "Offer",
                    url: "https://thesundevils.com/sports/mens-ice-hockey/schedule",
                    price: "0.00",
                    priceCurrency: "USD",
                    availability: game.result
                      ? "https://schema.org/OutOfStock"
                      : "https://schema.org/InStock",
                  },
                  eventStatus: game.result
                    ? "https://schema.org/EventCompleted"
                    : "https://schema.org/EventScheduled",
                  sport: "Ice Hockey",
                })),
                {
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
                      name: "Schedule",
                      item: "https://forksuppucks.com/schedule/",
                    },
                  ],
                },
              ],
            })}
          </script>
        )}
      </Helmet>
      <PageHeader title="ASU Hockey Schedule & Results">
        <section className="card team-record">
          <h2 className="eyebrow">
            {showingPriorSeason
              ? `Team Record (${PRIOR_SEASON_SHORT} Final)`
              : "Team Record"}
          </h2>
          <dl>
            {recordStats.map(([label, record]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{formatRecord(record)}</dd>
              </div>
            ))}
          </dl>
        </section>
      </PageHeader>

      {games.length === 0 ? (
        <p className="empty-message">No schedule data found at the moment.</p>
      ) : (
        [...months].map(([month, monthGames]) => (
          <section key={month}>
            <h2>{month}</h2>
            <ul className="list schedule-list">
              {monthGames.map((game, index) => (
                <Game
                  key={`${game.date}-${game.opponent}-${index}`}
                  game={game}
                  date={formatDate(game.date)}
                />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

export default Schedule;
