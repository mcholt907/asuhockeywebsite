// src/pages/Home.jsx
import React, { useMemo } from "react";
import { preload } from "react-dom";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import ExternalLink from "../components/ExternalLink";
import TableScroll from "../components/TableScroll";
import UpcomingGames from "../components/UpcomingGames";
import { useSchedule } from "../hooks/queries/useSchedule";
import { useNews } from "../hooks/queries/useNews";
import { useStandings } from "../hooks/queries/useStandings";
import { getSourceLabel } from "../utils/newsSource";
import "./Home.css";

const formatSeason = (season) => {
  const match = /^(\d{4})-(\d{2})(\d{2})$/.exec(season || "");
  return match ? `${match[1]}-${match[3]}` : season;
};

const HERO_SRC = "/assets/hero-arena-opt.webp";
const HERO_SRCSET =
  "/assets/hero-arena-mobile-opt.webp 600w, /assets/hero-arena-opt.webp 1400w";
const HERO_SIZES = "(width < 840px) 100vw, 700px";

function Home() {
  // Preload the hero from Home only (it used to sit in index.html, so every
  // page downloaded it). Called before the loading early-return so the
  // download starts while data is still in flight; the prerendered Home HTML
  // keeps the <link rel="preload"> in its head.
  preload(HERO_SRC, {
    as: "image",
    imageSrcSet: HERO_SRCSET,
    imageSizes: HERO_SIZES,
    fetchPriority: "high",
  });

  const { data: scheduleResponse, isLoading: scheduleLoading } = useSchedule();
  const { data: newsResponse, isLoading: newsLoading } = useNews();
  const { data: standingsResponse, isLoading: standingsLoading } =
    useStandings();

  const news = newsResponse?.data || [];
  const standings = standingsResponse?.data || [];
  const standingsTitle = standingsResponse?.season
    ? `${formatSeason(standingsResponse.season)} NCHC Standings`
    : "NCHC Standings";

  const today = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }, []);

  const games = useMemo(() => scheduleResponse?.data || [], [scheduleResponse]);

  const nextGame = useMemo(() => {
    return (
      games
        .filter((g) => g.date >= today)
        .sort((a, b) => new Date(a.date) - new Date(b.date))[0] || null
    );
  }, [games, today]);

  const isGameDay = nextGame?.date === today;

  const record = useMemo(() => {
    let wins = 0,
      losses = 0,
      ties = 0;
    games.forEach((game) => {
      if (game.result) {
        const r = game.result.toLowerCase();
        if (r.includes("w") || r.match(/\d+-\d+.*w/i)) wins++;
        else if (r.includes("l") || r.match(/\d+-\d+.*l/i)) losses++;
        else if (r.includes("t") || r.includes("otl") || r.includes("sol"))
          ties++;
      }
    });
    return { wins, losses, ties };
  }, [games]);

  const npi = scheduleResponse?.team_record?.npi ?? null;
  const loading = scheduleLoading || newsLoading || standingsLoading;

  if (loading) {
    return (
      <div className="page">
        <p className="loading-message" role="status">
          Loading…
        </p>
      </div>
    );
  }

  return (
    <div className="page home-page">
      <Helmet>
        <title>Forks Up Pucks | ASU Sun Devils Hockey</title>
        <meta
          name="description"
          content="The ultimate fan site for ASU Sun Devils Men's Hockey. Live scores, schedule, roster, stats, recruiting news and more."
        />
        <meta
          property="og:title"
          content="Forks Up Pucks | ASU Sun Devils Hockey"
        />
        <meta
          property="og:description"
          content="The ultimate fan site for ASU Sun Devils Men's Hockey. Live scores, schedule, roster, stats, recruiting news and more."
        />
        <meta property="og:url" content="https://forksuppucks.com/" />
        <meta
          name="twitter:title"
          content="Forks Up Pucks | ASU Sun Devils Hockey"
        />
        <meta
          name="twitter:description"
          content="The ultimate fan site for ASU Sun Devils Men's Hockey. Live scores, schedule, roster, stats, recruiting news and more."
        />
        <link rel="canonical" href="https://forksuppucks.com/" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "SportsOrganization",
                name: "Arizona State Sun Devils Men's Hockey",
                alternateName: ["ASU Hockey", "ASU Sun Devils Hockey"],
                url: "https://forksuppucks.com/",
                logo: "https://forksuppucks.com/assets/asu-hockey-logo.png",
                sport: "Ice Hockey",
                memberOf: {
                  "@type": "SportsOrganization",
                  name: "National Collegiate Hockey Conference",
                  alternateName: "NCHC",
                },
                location: {
                  "@type": "Place",
                  name: "Mullett Arena",
                  address: {
                    "@type": "PostalAddress",
                    addressLocality: "Tempe",
                    addressRegion: "AZ",
                    addressCountry: "US",
                  },
                },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  {
                    "@type": "ListItem",
                    position: 1,
                    name: "Home",
                    item: "https://forksuppucks.com/",
                  },
                ],
              },
            ],
          })}
        </script>
      </Helmet>

      <div className="grid">
        <div className="hero appearance-dark span-14">
          <img
            src={HERO_SRC}
            srcSet={HERO_SRCSET}
            sizes={HERO_SIZES}
            alt=""
            fetchPriority="high"
          />
          <div className="hero-content">
            {isGameDay ? (
              <>
                <h1 className="hero-matchup">
                  Arizona State vs. {nextGame.opponent}
                </h1>
                <p>
                  {[nextGame.time, nextGame.location]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                <div className="hero-actions">
                  <Link to="/schedule" className="button button--filled">
                    Game Center
                  </Link>
                  <ExternalLink
                    href="https://nchchockey.com/tv/"
                    className="button"
                  >
                    NCHC.TV
                  </ExternalLink>
                </div>
              </>
            ) : (
              <h1>Forks Up Pucks</h1>
            )}
          </div>
        </div>

        <div className="home-season span-10">
          <section>
            <h2>Overall Record</h2>
            <dl className="card home-record">
              {[
                ["Wins", record.wins],
                ["Losses", record.losses],
                ["Ties", record.ties],
                ...(npi !== null ? [["NPI", `#${npi}`]] : []),
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </section>

          {standings.length > 0 && (
            <section>
              <h2>{standingsTitle}</h2>
              <TableScroll label={standingsTitle}>
                <table
                  className="data-table standings-widget-table"
                  aria-label={standingsTitle}
                >
                  <thead>
                    <tr>
                      <th scope="col" className="numeric">
                        <abbr title="Rank">#</abbr>
                      </th>
                      <th scope="col" className="row-header">
                        Team
                      </th>
                      <th scope="col" className="numeric">
                        Pts
                      </th>
                      <th scope="col" className="numeric">
                        NCHC
                      </th>
                      <th scope="col" className="numeric">
                        Overall
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {standings.map((team, i) => (
                      <tr
                        key={i}
                        className={team.isASU ? "is-highlighted" : undefined}
                      >
                        <td className="numeric">{team.rank}</td>
                        <th scope="row" className="row-header">
                          {team.team}
                        </th>
                        <td className="numeric">{team.pts}</td>
                        <td className="numeric">{team.confRecord}</td>
                        <td className="numeric">{team.overallRecord}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScroll>
            </section>
          )}
        </div>

        {news.length > 0 && (
          <section className="span-14">
            <h2>Trending News</h2>
            <ul className="list">
              {news.slice(0, 3).map((article, idx) => (
                <li key={article.link || article.title || idx}>
                  <a
                    href={article.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="list-row"
                  >
                    <span className="list-row-main">
                      <span className="row-title">{article.title}</span>
                      <span className="row-detail">
                        {getSourceLabel(article.source)}
                      </span>
                    </span>
                    <span className="secondary" aria-hidden="true">
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="span-10">
          <h2>Schedule</h2>
          <UpcomingGames limit={3} />
        </section>
      </div>
    </div>
  );
}

export default Home;
