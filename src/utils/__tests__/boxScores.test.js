import { boxScores } from "../../data/boxScores";
import {
  matchBox,
  periodSummary,
  specialTeams,
  gameSituations,
} from "../boxScores";

const sum = (arr) => arr.reduce((a, b) => a + b, 0);

test.each(Object.entries(boxScores))(
  "%s has aligned ASU and opponent periods",
  (date, box) => {
    expect(box.source).toMatch(
      /^https:\/\/thesundevils\.com\/documents\/.+\.pdf$/,
    );
    const length = box.goals[0].length;
    expect([3, 4]).toContain(length);
    for (const side of [0, 1]) {
      for (const stat of ["goals", "shots", "attempts", "blocked"]) {
        if (!box[stat]) continue;
        expect(box[stat][side]).toHaveLength(length);
        expect(
          box[stat][side].every((n) => Number.isInteger(n) && n >= 0),
        ).toBe(true);
      }
      const [scored, chances] = box.powerPlay[side];
      expect(scored).toBeLessThanOrEqual(chances);
      expect(scored).toBeLessThanOrEqual(sum(box.goals[side]));
      box.shots[side].forEach((shots, i) => {
        expect(shots).toBeGreaterThanOrEqual(box.goals[side][i]);
        if (box.attempts)
          expect(
            box.attempts[side][i] - box.blocked[side][i],
          ).toBeGreaterThanOrEqual(shots);
      });
    }
  },
);

test("matches rankings but rejects mismatched opponents, dates and scores", () => {
  const final = {
    date: "2026-12-12",
    opponent: "#10 Western Michigan",
    goals: 1,
    against: 1,
  };
  expect(matchBox(final)).toBe(boxScores[final.date]);
  expect(matchBox({ ...final, date: "2026-12-13" })).toBeNull();
  expect(matchBox({ ...final, opponent: "Denver" })).toBeNull();
  expect(matchBox({ ...final, goals: 2 })).toBeNull();
});

test("aggregates event counts, retaining different samples for different statistics", () => {
  const boxes = [boxScores["2026-12-12"], boxScores["2026-10-02"]];
  const stats = periodSummary(boxes, null);
  expect(stats.attempts).toMatchObject({ asu: 36, opponent: 93, count: 1 });
  expect(stats.unblocked).toMatchObject({ asu: 29, opponent: 64, count: 1 });
  expect(stats.shots).toMatchObject({ asu: 59, opponent: 91, count: 2 });
  expect(stats.shots.percent).toBeCloseTo((100 * 59) / 150);
  expect(periodSummary(boxes, 3).shots).toMatchObject({
    asu: 1,
    opponent: 9,
    count: 1,
  });
  expect(periodSummary(boxes, 3).goals.percent).toBeNull();
  expect(periodSummary([boxes[1]], 0).attempts.percent).toBeNull();
  expect(specialTeams(boxes)).toEqual({
    powerPlay: { made: 2, total: 8, count: 2 },
    penaltyKill: { made: 10, total: 10, count: 2 },
    faceoffs: { made: 40, total: 74, count: 1 },
  });
});

test("the reviewed opening 18 games reconcile with independently checked ASU totals", () => {
  const opening = Object.entries(boxScores)
    .filter(([date]) => date.startsWith("2026-") && date <= "2026-12-12")
    .map(([, box]) => box);
  const stats = periodSummary(opening, null);
  expect(stats.goals).toMatchObject({ asu: 60, opponent: 64, count: 18 });
  expect(stats.shots).toMatchObject({ asu: 588, opponent: 670, count: 18 });
  expect(specialTeams(opening).powerPlay).toMatchObject({
    made: 12,
    total: 54,
  });
});

test("determines intermission leads and excludes unreviewed games from situation splits", () => {
  const games = [
    { box: boxScores["2026-12-11"] },
    { box: boxScores["2026-12-12"] },
    { box: null },
  ];
  const splits = Object.fromEntries(gameSituations(games));
  expect(splits["Led after two"]).toEqual([games[0]]);
  expect(splits["Scored first"]).toEqual([games[1]]);
  expect(splits["Outshot by opponent"]).toHaveLength(2);
  expect(splits.Overtime).toEqual([games[1]]);
});
