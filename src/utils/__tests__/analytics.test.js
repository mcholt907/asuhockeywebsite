import {
  share,
  perGame,
  finishing,
  filterGames,
  seasonResults,
  summarizeResults,
  scoringWindow,
  currentSkaters,
  classBreakdown,
  currentGoalies,
} from "../analytics";

test("calculates event share and keeps absent samples distinct from zero", () => {
  expect(share(1689, 1929)).toBeCloseTo(46.683, 2);
  expect(share(0, 0)).toBeNull();
  expect(share(null, 10)).toBeNull();
  expect(share(0, 10)).toBe(0);
});

test("normalizes volume by games and handles missing inputs", () => {
  expect(perGame(246, 36)).toBeCloseTo(6.833, 2);
  expect(perGame(10, 0)).toBeNull();
  expect(perGame(null, 36)).toBeNull();
  expect(finishing(15, 12.5)).toBe(2.5);
  expect(finishing(0, null)).toBeNull();
});

test("filters home and away games without mutating the snapshot", () => {
  const games = [
    { id: "a", venue: "Home" },
    { id: "b", venue: "Away" },
  ];
  expect(filterGames(games, "Home")).toEqual([games[0]]);
  expect(filterGames(games, "Away")).toEqual([games[1]]);
  expect(filterGames(games, "All")).toHaveLength(2);
  expect(games).toHaveLength(2);
});

const final = (date, result, status = "Home") => ({
  date,
  result,
  status,
  opponent: "Denver",
});

test("uses dated, consistent finals from the requested season, in order", () => {
  const schedule = [
    final("2027-01-08", "T 0-0", "Neutral"),
    final("2026-10-03", "L 6-9", "Away"),
    final("2026-10-02", "W 10-0"),
    final("2026-10-04", "W"),
    final("2026-10-05", "L 4-1"),
    final("2026-10-06", "T 1-3"),
    final("2026-02-20", "W 5-1"),
    final("2027-02-30", "W 2-0"),
    { ...final("2026-09-30", "W 3-1"), notes: "Exhibition" },
    final("2027-01-10", undefined),
  ];
  const { results, skipped } = seasonResults(schedule, "2026-2027");
  expect(skipped).toBe(5);
  expect(results.map((g) => g.margin)).toEqual([10, -3, 0]);
  expect(results[2].venue).toBe("Neutral");
  expect(schedule[0].result).toBe("T 0-0");
  expect(summarizeResults(results)).toEqual({
    record: "1–1–1",
    goals: 16,
    against: 9,
    margin: 7,
  });
});

test("takes the last games at the chosen venue and handles an empty split", () => {
  const { results } = seasonResults(
    [
      final("2026-10-02", "W 2-0"),
      final("2026-10-03", "L 1-2"),
      final("2026-10-04", "W 5-0", "Away"),
    ],
    "2026-2027",
  );
  expect(scoringWindow(results, "Home", 1)).toEqual([results[1]]);
  expect(scoringWindow(results, "All", 0)).toEqual(results);
  expect(scoringWindow(results, "Neutral", 5)).toEqual([]);
  expect(results).toHaveLength(3);
});

const stats = {
  season: "2026-27",
  isPriorSeason: false,
  skaters: [
    {
      "Name, Yr": "One, F, Jr",
      GP: "2",
      G: "1",
      A: "2",
      "Pts.": "3",
      Shots: "4",
    },
    {
      "Name, Yr": "Two, D, So",
      GP: "1",
      G: "0",
      A: "0",
      "Pts.": "0",
      Shots: "0",
    },
    { "Name, Yr": "Three, G, Fr", GP: "3", G: "0", Shots: "0" },
    { "Name, Yr": "Four, F, Sr", GP: "2", G: "", A: "—", Shots: "5x" },
  ],
};

test("computes skater rates without counting goalies or coercing missing counts to zero", () => {
  const skaters = currentSkaters(stats, "2026-27");
  expect(skaters).toHaveLength(3);
  expect(skaters[0]).toMatchObject({
    name: "One",
    position: "F",
    pointsPerGame: 1.5,
    shotsPerGame: 2,
    goalsPerGame: 0.5,
    assistsPerGame: 1,
    shooting: 25,
  });
  expect(skaters[1]).toMatchObject({
    goals: 0,
    shotsPerGame: 0,
    shooting: null,
  });
  expect(skaters[2]).toMatchObject({
    goals: null,
    assists: null,
    shotsPerGame: null,
  });
});

test("never passes prior-season, untagged or mismatched stats off as current", () => {
  expect(currentSkaters({ ...stats, isPriorSeason: true }, "2026-27")).toEqual(
    [],
  );
  expect(currentSkaters({ ...stats, season: undefined }, "2026-27")).toEqual(
    [],
  );
  expect(currentSkaters(stats, "2027-28")).toEqual([]);
});

const sampleSkater = (time, overrides = {}) =>
  currentSkaters(
    {
      ...stats,
      skaters: [{ ...stats.skaters[0], "TOI/G": time, PIM: "2", ...overrides }],
    },
    stats.season,
  )[0];

test("estimates skater minutes in seconds before normalizing each individual rate", () => {
  const player = sampleSkater(" 12:30 ");
  expect(player).toMatchObject({
    averageSeconds: 750,
    estimatedSeconds: 1500,
    goalsPer60: 2.4,
    assistsPer60: 4.8,
    shotsPer60: 9.6,
    pointsPer60: 7.2,
    pimPer60: 4.8,
  });
  expect(sampleSkater("9:05", { G: "0", PIM: "" })).toMatchObject({
    averageSeconds: 545,
    goalsPer60: 0,
    pimPer60: null,
  });
});

test.each([undefined, "", "12:60", "12.5", "-1:30", "12:3", "0:20x"])(
  "rejects missing or malformed time %p",
  (time) => {
    expect(sampleSkater(time)).toMatchObject({
      averageSeconds: null,
      estimatedSeconds: null,
      pointsPer60: null,
      pointsPerGame: 1.5,
    });
  },
);

test("distinguishes reported zero ice time from absent games and never divides by zero", () => {
  expect(sampleSkater("0:00")).toMatchObject({
    averageSeconds: 0,
    estimatedSeconds: 0,
    goalsPer60: null,
    shotsPer60: null,
  });
  expect(sampleSkater("3:00", { GP: "0" })).toMatchObject({
    estimatedSeconds: null,
    pointsPer60: null,
  });
});

test("compares class totals to the full reported sample, retaining unknown classes and missing counts", () => {
  const group = [
    sampleSkater("15:00"),
    sampleSkater("5:00", { G: "2" }),
    sampleSkater("10:00", { "Name, Yr": "Other, D, Fr", G: "1" }),
    sampleSkater("", { "Name, Yr": "Unknown, F", G: "" }),
  ];
  const breakdown = classBreakdown(group, "goals");
  expect(breakdown).toMatchObject({
    total: 4,
    reported: 3,
    timed: 3,
    rows: [
      { label: "Freshmen", value: 1, share: 25 },
      { label: "Juniors", value: 3, share: 75 },
      { label: "Other / unknown", value: null, share: null, timeShare: null },
    ],
  });
  expect(breakdown.rows[1].timeShare).toBeCloseTo(66.67);
  expect(classBreakdown(group, "estimatedSeconds").total).toBe(3600);
  expect(
    classBreakdown([sampleSkater("0:00", { G: "0" })], "goals").rows[0],
  ).toMatchObject({ value: 0, share: null, timeShare: null });
});

test("computes average goalie time from whole minutes only when appearances are available", () => {
  const goalie = { "Name, Yr": "One, So", MIN: "923", SV: "553", GA: "51" };
  const data = {
    ...stats,
    goalies: [
      { ...goalie, GP: "16" },
      { ...goalie, "Name, Yr": "Two, Jr" },
    ],
  };
  expect(
    currentGoalies(data, stats.season).map((g) => g.averageSeconds),
  ).toEqual([3461, null]);
});
