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

function iceSeconds(value) {
  const match = /^(\d{1,2}):([0-5]\d)$/.exec(String(value ?? "").trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function per60(total, seconds) {
  return validCount(total) && seconds > 0 ? (3600 * total) / seconds : null;
}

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
    const [name, position, year] = String(row?.["Name, Yr"] ?? "")
      .split(",")
      .map((s) => s.trim());
    if (!name || !["F", "D"].includes(position)) continue;
    const gp = count(row.GP);
    const goals = count(row.G);
    const assists = count(row.A);
    const points = count(row["Pts."] ?? row.Pts);
    const shots = count(row.Shots);
    const penaltyMinutes = count(row.PIM);
    const averageSeconds = iceSeconds(row["TOI/G"]);
    // CHN supplies a rounded average, not a log of individual shifts.
    const estimatedSeconds =
      gp > 0 && averageSeconds != null ? gp * averageSeconds : null;
    skaters.push({
      name,
      position,
      year,
      gp,
      goals,
      assists,
      points,
      shots,
      averageSeconds,
      estimatedSeconds,
      pointsPer60: per60(points, estimatedSeconds),
      goalsPer60: per60(goals, estimatedSeconds),
      assistsPer60: per60(assists, estimatedSeconds),
      shotsPer60: per60(shots, estimatedSeconds),
      pimPer60: per60(penaltyMinutes, estimatedSeconds),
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

const classes = [
  ["Fr", "Freshmen"],
  ["So", "Sophomores"],
  ["Jr", "Juniors"],
  ["Sr", "Seniors"],
  ["Gr", "Graduates"],
];

export function classBreakdown(skaters, metric) {
  const groups = new Map(
    [...classes, ["other", "Other / unknown"]].map(([key, label]) => [
      key,
      { label, players: [], value: null, seconds: null },
    ]),
  );
  let total = 0;
  let totalSeconds = 0;
  let reported = 0;
  let timed = 0;
  for (const player of skaters) {
    const group = groups.get(player.year) ?? groups.get("other");
    group.players.push(player);
    if (player[metric] != null) {
      group.value = (group.value ?? 0) + player[metric];
      total += player[metric];
      reported++;
    }
    if (player.estimatedSeconds != null) {
      group.seconds = (group.seconds ?? 0) + player.estimatedSeconds;
      totalSeconds += player.estimatedSeconds;
      if (player.estimatedSeconds > 0) timed++;
    }
  }
  const rows = [...groups.values()]
    .filter((group) => group.players.length)
    .map((group) => ({
      ...group,
      share: total && group.value != null ? (100 * group.value) / total : null,
      timeShare:
        totalSeconds && group.seconds != null
          ? (100 * group.seconds) / totalSeconds
          : null,
    }));
  return { rows, total: reported ? total : null, reported, timed };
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
    const gp = count(row.GP);
    goalies.push({
      name,
      gp,
      averageSeconds: gp > 0 ? Math.round((60 * minutes) / gp) : null,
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
