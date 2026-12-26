// src/pages/Recruiting.jsx
import React, { useState, useEffect, useMemo } from 'react';
import { Helmet } from 'react-helmet-async';
import { useRecruits } from '../hooks/queries/useRecruits';
import { useTransfers } from '../hooks/queries/useTransfers';
import PageHeader from '../components/PageHeader';
import SegmentedControl from '../components/SegmentedControl';
import TransferCard from '../components/recruiting/TransferCard';
import RecruitCard from '../components/recruiting/RecruitCard';
import { isWithinDays } from '../utils/dateHelpers';
import './Recruiting.css';

// Incoming commits older than this are hidden from the transfer portal section.
const INCOMING_MAX_AGE_DAYS = 150;

const POSITION_SECTIONS = [
  { key: 'forwards', label: 'Forwards' },
  { key: 'defense',  label: 'Defensemen' },
  { key: 'goalies',  label: 'Goalies' },
];

const POSITION_FILTERS = [
  ['all', 'All'],
  ['forwards', 'Forwards'],
  ['defense', 'Defense'],
  ['goalies', 'Goalies'],
];

// Group recruits by position; sort each group alphabetically by last name.
function groupRecruits(recruits) {
  const groups = { forwards: [], defense: [], goalies: [] };
  (recruits || []).forEach(recruit => {
    const pos = (recruit.position || '').toUpperCase();
    if (pos === 'G' || pos.includes('GOAL')) groups.goalies.push(recruit);
    else if (pos === 'D' || pos.includes('DEF') || pos.includes('BACK')) groups.defense.push(recruit);
    else groups.forwards.push(recruit);
  });
  const lastName = (name) => (name || '').trim().split(' ').slice(-1)[0];
  Object.keys(groups).forEach(key => {
    groups[key].sort((a, b) => lastName(a.name).localeCompare(lastName(b.name)));
  });
  return groups;
}

function Recruiting() {
  const { data: recruitsData, isLoading: recruitsLoading, isError: recruitsError } = useRecruits();
  const { data: transfersData, isLoading: transfersLoading, isError: transfersError } = useTransfers();
  
  const [activeSeason, setActiveSeason] = useState(null);
  const [positionFilter, setPositionFilter] = useState('all');

  const loading = recruitsLoading || transfersLoading;
  const error = (recruitsError || transfersError) ? 'Failed to load recruiting data.' : null;

  const recruitsBySeason = useMemo(() => {
    if (!recruitsData || typeof recruitsData !== 'object') return {};
    const filtered = {};
    for (const season of Object.keys(recruitsData)) {
      filtered[season] = Array.isArray(recruitsData[season]) ? recruitsData[season] : [];
    }
    return filtered;
  }, [recruitsData]);

  const sortedSeasons = useMemo(
    // Nearest class first, so the default (first) tab reads left to right
    () => Object.keys(recruitsBySeason).sort(),
    [recruitsBySeason]
  );

  const transfers = useMemo(() => {
    if (!transfersData || !(transfersData.incoming || transfersData.outgoing)) {
      return { incoming: [], outgoing: [] };
    }
    return {
      ...transfersData,
      incoming: (transfersData.incoming || []).filter(t =>
        isWithinDays(t.transferDate, INCOMING_MAX_AGE_DAYS)
      ),
    };
  }, [transfersData]);

  useEffect(() => {
    if (!activeSeason && sortedSeasons.length > 0) {
      setActiveSeason(sortedSeasons[0]);
    }
  }, [activeSeason, sortedSeasons]);

  const activeRecruits = recruitsBySeason[activeSeason] || [];

  // Apply position filtering
  const filteredRecruits = useMemo(() => {
    return activeRecruits.filter(recruit => {
      // Position filter
      if (positionFilter === 'all') return true;
      const pos = (recruit.position || '').toUpperCase();
      const isGoalie = pos === 'G' || pos.includes('GOAL');
      const isDefense = pos === 'D' || pos.includes('DEF') || pos.includes('BACK');
      const isForward = !isGoalie && !isDefense;

      if (positionFilter === 'forwards') return isForward;
      if (positionFilter === 'defense') return isDefense;
      if (positionFilter === 'goalies') return isGoalie;

      return true;
    });
  }, [activeRecruits, positionFilter]);

  const groups = useMemo(() => {
    return filteredRecruits.length > 0 ? groupRecruits(filteredRecruits) : null;
  }, [filteredRecruits]);

  if (loading) return <div className="page"><p className="loading-message" role="status">Scouting the future…</p></div>;
  if (error) return <div className="page"><p className="error-message" role="alert">{error}</p></div>;

  const hasIncoming = transfers.incoming?.length > 0;
  const hasOutgoing = transfers.outgoing?.length > 0;
  const isFiltered = positionFilter !== 'all';
  const visibleSections = POSITION_SECTIONS.filter(s => {
    if (positionFilter !== 'all' && s.key !== positionFilter) return false;
    return groups && groups[s.key] && groups[s.key].length > 0;
  });

  return (
    <div className="page">
      <Helmet>
        <title>ASU Hockey Recruiting & Commits | Forks Up Pucks</title>
        <meta name="description" content="ASU Sun Devils Hockey recruiting commitments, future players, and transfer portal updates for upcoming seasons." />
        <meta property="og:title" content="ASU Hockey Recruiting & Commits | Forks Up Pucks" />
        <meta property="og:description" content="ASU Sun Devils Hockey recruiting commitments, future players, and transfer portal updates for upcoming seasons." />
        <meta property="og:url" content="https://forksuppucks.com/recruiting/" />
        <meta name="twitter:title" content="ASU Hockey Recruiting & Commits | Forks Up Pucks" />
        <meta name="twitter:description" content="ASU Sun Devils Hockey recruiting commitments, future players, and transfer portal updates for upcoming seasons." />
        <link rel="canonical" href="https://forksuppucks.com/recruiting/" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            "itemListElement": [
              { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://forksuppucks.com/" },
              { "@type": "ListItem", "position": 2, "name": "Recruiting", "item": "https://forksuppucks.com/recruiting/" }
            ]
          })}
        </script>
      </Helmet>

      <PageHeader
        title="ASU Hockey Recruiting & Future Commits"
        subtitle="The next generation of Sun Devil hockey"
      />

      {hasIncoming && (
        <section>
          <div className="section-header">
            <div>
              <h2>Recent Incoming Commits</h2>
              <p>Transfer portal activity</p>
            </div>
          </div>
          <div className="grid">
            {transfers.incoming.map((transfer, idx) => (
              <TransferCard key={`in-${idx}`} transfer={transfer} direction="incoming" />
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="section-header">
          <h2>Projected Future Teams</h2>
          <div className="recruiting-filters">
            <SegmentedControl
              label="Season"
              options={sortedSeasons.map(season => [season, `${season} Team`])}
              value={activeSeason}
              onChange={(season) => {
                setActiveSeason(season);
                setPositionFilter('all'); // Reset filter when switching team seasons
              }}
            />
            <SegmentedControl
              label="Position"
              options={POSITION_FILTERS}
              value={positionFilter}
              onChange={setPositionFilter}
            />
          </div>
        </div>

        {!groups || visibleSections.length === 0 ? (
          <p className="card empty-message">
            {isFiltered
              ? 'No commitments match the selected position filter.'
              : `No players listed for the ${activeSeason} team yet.`}
          </p>
        ) : (
          visibleSections.map(s => (
            <div key={s.key} className="recruit-group">
              <h3>{s.label}</h3>
              <div className="grid">
                {groups[s.key].map((recruit, idx) => (
                  <RecruitCard key={`${s.key}-${idx}`} recruit={recruit} />
                ))}
              </div>
            </div>
          ))
        )}
      </section>

      {hasOutgoing && (
        <section>
          <div className="section-header">
            <div>
              <h2>Outgoing Departures</h2>
              <p>Transfer portal activity</p>
            </div>
          </div>
          <div className="grid">
            {transfers.outgoing.map((transfer, idx) => (
              <TransferCard key={`out-${idx}`} transfer={transfer} direction="outgoing" />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

export default Recruiting;
