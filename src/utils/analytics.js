const validCount = (value) => Number.isFinite(value) && value >= 0;

export function share(forCount, againstCount) {
  if (
    !validCount(forCount) ||
    !validCount(againstCount) ||
    forCount + againstCount === 0
  )
    return null;
  return (100 * forCount) / (forCount + againstCount);
}

export function perGame(count, games) {
  return validCount(count) && validCount(games) && games > 0
    ? count / games
    : null;
}

export function finishing(goals, expected) {
  return validCount(goals) && validCount(expected) ? goals - expected : null;
}

export function filterGames(games, venue) {
  return venue === "All"
    ? [...games]
    : games.filter((game) => game.venue === venue);
}

// The schedule scraper puts ASU's score first, including on the road.
export function seasonResults(schedule, season) {
  const [start, end] = season.split("-");
  const results = [];
  let skipped = 0;
  for (const game of schedule) {
    if (!game?.result || /exhibition/i.test(game.notes)) continue;
    const { date, opponent, status } = game;
    const score = /^([WLT]) (\d+)-(\d+)$/.exec(game.result);
    const goals = Number(score?.[2]);
    const against = Number(score?.[3]);
    const margin = goals - against;
    const outcome = margin > 0 ? "W" : margin < 0 ? "L" : "T";
    if (
      !score ||
      score[1] !== outcome ||
      !Number.isSafeInteger(goals) ||
      !Number.isSafeInteger(against) ||
      typeof opponent !== "string" ||
      !opponent.trim() ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      date < `${start}-07-01` ||
      date >= `${end}-07-01` ||
      !Number.isFinite(Date.parse(date)) ||
      new Date(date).toISOString().slice(0, 10) !== date
    ) {
      skipped++;
      continue;
    }
    const venue = ["Home", "Away", "Neutral"].includes(status)
      ? status
      : "Unlisted";
    results.push({ ...game, venue, goals, against, margin, outcome });
  }
  results.sort((a, b) => a.date.localeCompare(b.date));
  return { results, skipped };
}

export function scoringWindow(results, venue, count) {
  const filtered = filterGames(results, venue);
  return count ? filtered.slice(-count) : filtered;
}

export function summarizeResults(results) {
  const counts = { W: 0, L: 0, T: 0 };
  let goals = 0;
  let against = 0;
  for (const game of results) {
    counts[game.outcome]++;
    goals += game.goals;
    against += game.against;
  }
  const record = [counts.W, counts.L, counts.T].join("–");
  return { record, goals, against, margin: goals - against };
}

const count = (value) =>
  /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
    ? Number(value)
    : null;

export function currentSkaters(stats, season) {
  // During the offseason /stats can intentionally serve the prior year's totals.
  if (
    !Array.isArray(stats?.skaters) ||
    stats.isPriorSeason ||
    stats.season !== season
  )
    return [];
  const skaters = [];
  for (const row of stats.skaters) {
    const [name, position] = String(row?.["Name, Yr"] ?? "")
      .split(",")
      .map((s) => s.trim());
    if (!name || !["F", "D"].includes(position)) continue;
    const gp = count(row.GP);
    const goals = count(row.G);
    const assists = count(row.A);
    const points = count(row["Pts."] ?? row.Pts);
    const shots = count(row.Shots);
    skaters.push({
      name,
      position,
      gp,
      goals,
      assists,
      points,
      shots,
      pointsPerGame: perGame(points, gp),
      goalsPerGame: perGame(goals, gp),
      assistsPerGame: perGame(assists, gp),
      shotsPerGame: perGame(shots, gp),
      shooting:
        shots > 0 && goals != null && goals <= shots
          ? (100 * goals) / shots
          : null,
    });
  }
  return skaters;
}

export function currentGoalies(stats, season) {
  if (
    !Array.isArray(stats?.goalies) ||
    stats.isPriorSeason ||
    stats.season !== season
  )
    return [];
  const goalies = [];
  for (const row of stats.goalies) {
    const name = String(row?.["Name, Yr"] ?? "")
      .split(",")[0]
      .trim();
    const minutes = count(row?.MIN);
    const saves = count(row?.SV);
    const allowed = count(row?.GA);
    if (!name || !minutes || saves == null || allowed == null) continue;
    const faced = saves + allowed;
    goalies.push({
      name,
      minutes,
      saves,
      allowed,
      faced,
      saveRate: perGame(saves, faced),
      shotsPer60: (60 * faced) / minutes,
      savesPer60: (60 * saves) / minutes,
      goalsPer60: (60 * allowed) / minutes,
    });
  }
  return goalies.sort((a, b) => b.minutes - a.minutes);
}
