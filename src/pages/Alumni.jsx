// src/pages/Alumni.jsx
// V3: Displays all team entries per player with individual stats
import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import PageHeader from '../components/PageHeader';
import SegmentedControl from '../components/SegmentedControl';
import TableScroll from '../components/TableScroll';
import { useAlumni } from '../hooks/queries/useAlumni';
import './Alumni.css';

function Alumni() {
    const { data, isLoading: loading, isError } = useAlumni();
    const [activeTab, setActiveTab] = useState('skaters');

    const skaters = data?.skaters || [];
    const goalies = data?.goalies || [];
    const error = isError ? 'Failed to load alumni data.' : null;

    const currentList = activeTab === 'skaters' ? skaters : goalies;

    // Count unique players
    const uniqueCount = (list) => {
        const ids = new Set(list.map(p => p.playerId));
        return ids.size;
    };

    if (loading) {
        return (
            <div className="page">
                <p className="loading-message" role="status">Tracking down the alumni…</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="page">
                <p className="error-message" role="alert">{error}</p>
            </div>
        );
    }

    return (
        <div className="page">
            <Helmet>
                <title>ASU Hockey Alumni in the Pros & NHL | Forks Up Pucks</title>
                <meta name="description" content="Where are they now? Follow former ASU Sun Devils Hockey players in their professional careers in the NHL, AHL, and overseas." />
                <meta property="og:title" content="ASU Hockey Alumni in the Pros & NHL | Forks Up Pucks" />
                <meta property="og:description" content="Where are they now? Follow former ASU Sun Devils Hockey players in their professional careers in the NHL, AHL, and overseas." />
                <meta property="og:url" content="https://forksuppucks.com/alumni/" />
                <meta name="twitter:title" content="ASU Hockey Alumni in the Pros & NHL | Forks Up Pucks" />
                <meta name="twitter:description" content="Where are they now? Follow former ASU Sun Devils Hockey players in their professional careers in the NHL, AHL, and overseas." />
                <link rel="canonical" href="https://forksuppucks.com/alumni/" />
                <script type="application/ld+json">
                  {JSON.stringify({
                    "@context": "https://schema.org",
                    "@type": "BreadcrumbList",
                    "itemListElement": [
                      { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://forksuppucks.com/" },
                      { "@type": "ListItem", "position": 2, "name": "Alumni", "item": "https://forksuppucks.com/alumni/" }
                    ]
                  })}
                </script>
            </Helmet>
            <PageHeader
                title="ASU Hockey Alumni: Where Are They Now?"
                subtitle="Former Sun Devils playing professionally"
            >
                <SegmentedControl
                    label="Player type"
                    options={[
                        ['skaters', `Skaters (${uniqueCount(skaters)})`],
                        ['goalies', `Goalies (${uniqueCount(goalies)})`],
                    ]}
                    value={activeTab}
                    onChange={setActiveTab}
                />
            </PageHeader>

                {currentList.length === 0 ? (
                    <p className="empty-message">No {activeTab} found.</p>
                ) : (
                    <TableScroll label={`Alumni ${activeTab}`}>
                        <table className="data-table alumni-table" aria-label={`Alumni ${activeTab}`}>
                            <thead>
                                <tr>
                                    <th scope="col" className="numeric"><abbr title="Rank">#</abbr></th>
                                    <th scope="col" className="row-header">Player</th>
                                    <th scope="col">Team</th>
                                    <th scope="col">League</th>
                                    {activeTab === 'skaters' ? (
                                        <>
                                            <th scope="col" className="numeric">GP</th>
                                            <th scope="col" className="numeric">G</th>
                                            <th scope="col" className="numeric">A</th>
                                            <th scope="col" className="numeric">P</th>
                                            <th scope="col" className="numeric">PIM</th>
                                        </>
                                    ) : (
                                        <>
                                            <th scope="col" className="numeric">GP</th>
                                            <th scope="col" className="numeric">GAA</th>
                                            <th scope="col" className="numeric">SV%</th>
                                        </>
                                    )}
                                </tr>
                            </thead>
                            <tbody>
                                {currentList.map((entry, idx) => {
                                    // Check if this is a continuation row (same player as previous)
                                    const prevEntry = idx > 0 ? currentList[idx - 1] : null;
                                    const isPlayerContinuation = prevEntry && prevEntry.playerId === entry.playerId;
                                    const isTotals = entry.isTotals || entry.league === 'totals';

                                    return (
                                        <tr
                                            key={`${entry.playerId}-${entry.team}-${idx}`}
                                            className={isPlayerContinuation ? 'continuation-row' : undefined}
                                        >
                                            <td className="numeric">
                                                {!isPlayerContinuation ? (
                                                    <>
                                                        {currentList.filter((e, i) =>
                                                            i < idx &&
                                                            (i === 0 || currentList[i - 1].playerId !== e.playerId)
                                                        ).length + 1}
                                                    </>
                                                ) : null}
                                            </td>
                                            {/* Every row repeats the name for screen readers; only a
                                                player's first row shows it. */}
                                            <th scope="row" className="row-header">
                                                {isPlayerContinuation ? (
                                                    <span className="visually-hidden">{entry.name || prevEntry.name}</span>
                                                ) : (
                                                    <>
                                                        <a href={entry.playerUrl} target="_blank" rel="noopener noreferrer">{entry.name}</a>
                                                        {entry.position && <span className="secondary"> {entry.position}</span>}
                                                    </>
                                                )}
                                            </th>
                                            <td>
                                                {isTotals ? (
                                                    <strong>Total</strong>
                                                ) : entry.teamUrl ? (
                                                    <a
                                                        href={entry.teamUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        {entry.team}
                                                    </a>
                                                ) : (
                                                    entry.team || '-'
                                                )}
                                            </td>
                                            <td>
                                                {!isTotals && entry.leagueUrl ? (
                                                    <a
                                                        href={entry.leagueUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                    >
                                                        {entry.league}
                                                    </a>
                                                ) : (
                                                    !isTotals ? entry.league : ''
                                                )}
                                            </td>
                                            {activeTab === 'skaters' ? (
                                                <>
                                                    <td className="numeric">{entry.gp || '-'}</td>
                                                    <td className="numeric">{entry.g || '-'}</td>
                                                    <td className="numeric">{entry.a || '-'}</td>
                                                    <td className="numeric">{entry.tp || '-'}</td>
                                                    <td className="numeric">{entry.pim || '-'}</td>
                                                </>
                                            ) : (
                                                <>
                                                    <td className="numeric">{entry.gp || '-'}</td>
                                                    <td className="numeric">{entry.gaa || '-'}</td>
                                                    <td className="numeric">{entry.svPct || '-'}</td>
                                                </>
                                            )}
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </TableScroll>
                )}

            {/* Last Updated */}
            {data?.lastUpdated && (
                <p className="footnote page-section">
                    Data from <a href="https://www.eliteprospects.com/team/18066/arizona-state-univ/where-are-they-now" target="_blank" rel="noopener noreferrer">Elite Prospects</a> · Last updated: {new Date(data.lastUpdated).toLocaleDateString()}
                </p>
            )}
        </div>
    );
}

export default Alumni;
