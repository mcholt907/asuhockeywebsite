import React, { useState } from "react";
import { Helmet } from "react-helmet-async";
import PageHeader from "../components/PageHeader";
import SegmentedControl from "../components/SegmentedControl";
import { useNews } from "../hooks/queries/useNews";
import { getSourceLabel } from "../utils/newsSource";
import "./News.css";

const FILTERS = [
  ["All", "All News"],
  ["Official", "Official"],
  ["CHN", "CHN"],
];

function ArticleMeta({ article }) {
  return (
    <span className="row-detail">
      {[getSourceLabel(article.source), article.date]
        .filter(Boolean)
        .join(" · ")}
    </span>
  );
}

function NewsCard({ article, className = "" }) {
  return (
    <a
      href={article.link}
      target="_blank"
      rel="noopener noreferrer"
      className={`card news-card ${className}`.trim()}
    >
      <h3>{article.title}</h3>
      <ArticleMeta article={article} />
    </a>
  );
}

function News() {
  const { data, isLoading: loading, isError, error: queryError } = useNews();
  const articles = data?.data && Array.isArray(data.data) ? data.data : [];
  const error = isError
    ? queryError?.message ||
      "Failed to load news articles. Please try again later."
    : null;

  const [filter, setFilter] = useState("All");

  const filteredArticles =
    filter === "All"
      ? articles
      : articles.filter((a) => getSourceLabel(a.source) === filter);

  const [featured, ...others] = filteredArticles;
  const cards = others.slice(0, 5);
  const olderStories = others.slice(5);

  if (loading) {
    return (
      <div className="page">
        <p className="loading-message" role="status">
          Loading news…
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
    <div className="page news-page">
      <Helmet>
        <title>ASU Hockey News & Updates | Forks Up Pucks</title>
        <meta
          name="description"
          content="Get the latest ASU hockey news, insights, and recaps. All the headlines for ASU Sun Devils Men's Ice Hockey in one place."
        />
        <meta
          property="og:title"
          content="ASU Hockey News & Updates | Forks Up Pucks"
        />
        <meta
          property="og:description"
          content="Get the latest ASU hockey news, insights, and recaps. All the headlines for ASU Sun Devils Men's Ice Hockey in one place."
        />
        <meta property="og:url" content="https://forksuppucks.com/news/" />
        <meta
          name="twitter:title"
          content="ASU Hockey News & Updates | Forks Up Pucks"
        />
        <meta
          name="twitter:description"
          content="Get the latest ASU hockey news, insights, and recaps. All the headlines for ASU Sun Devils Men's Ice Hockey in one place."
        />
        <link rel="canonical" href="https://forksuppucks.com/news/" />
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
                name: "News",
                item: "https://forksuppucks.com/news/",
              },
            ],
          })}
        </script>
      </Helmet>
      <PageHeader title="ASU Hockey News">
        <SegmentedControl
          label="News source"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
        />
      </PageHeader>

      {filteredArticles.length === 0 ? (
        <p className="empty-message">
          No news articles found for this category.
        </p>
      ) : (
        <div className="news-layout">
          <div className="grid">
            <a
              href={featured.link}
              target="_blank"
              rel="noopener noreferrer"
              className="card card--flush news-featured span-16"
            >
              <img
                src="/images/Ice-hockey-hero.webp"
                alt=""
                width="1920"
                height="684"
              />
              <div>
                <p className="eyebrow">Featured Story</p>
                <h2>{featured.title}</h2>
                <ArticleMeta article={featured} />
              </div>
            </a>
            <div className="news-stack span-8">
              {cards.slice(0, 2).map((article) => (
                <NewsCard key={article.link} article={article} />
              ))}
            </div>
            {cards.slice(2).map((article) => (
              <NewsCard
                key={article.link}
                article={article}
                className="span-m-8 span-8"
              />
            ))}
          </div>

          {olderStories.length > 0 && (
            <section className="page-section">
              <div className="section-header">
                <h2>Older Stories</h2>
              </div>
              <ul className="list">
                {olderStories.map((article) => (
                  <li key={article.link}>
                    <a
                      href={article.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="list-row"
                    >
                      <span className="list-row-main">
                        <span className="row-title">{article.title}</span>
                        <ArticleMeta article={article} />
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
        </div>
      )}

      <p className="footnote page-section news-about">
        Welcome to the premier source for all Arizona State University hockey
        updates. Whether you're tracking the latest game recaps, discovering
        insights on new recruits, or following the Sun Devils' journey in the
        NCHC, Forks Up Pucks aggregates the top headlines from official sources
        and leading journalists to bring you comprehensive coverage of ASU Men's
        Ice Hockey.
      </p>
    </div>
  );
}

export default News;
