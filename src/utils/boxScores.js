import { boxScores } from "../data/boxScores";
import { share } from "./analytics";

const sum = (values) => values.reduce((a, b) => a + b, 0);

// Match a reviewed report to a final, never to a date alone. Rankings can change.
export function matchBox(game) {
  const box = boxScores[game.date];
  if (
    !box ||
    game.opponent.replace(/^#\d+\s+/, "").trim() !== box.opponent ||
    sum(box.goals[0]) !== game.goals ||
    sum(box.goals[1]) !== game.against
  )
    return null;
  return box;
}

export function periodSummary(boxes, period) {
  const included =
    period == null
      ? boxes
      : boxes.filter((box) => box.goals[0].length > period);
  const inPeriod = (values) => (period == null ? sum(values) : values[period]);
  function tally(key, subtract) {
    const sample = included.filter(
      (box) => box[key] && (!subtract || box[subtract]),
    );
    const [asu, opponent] = [0, 1].map((side) =>
      sum(
        sample.map(
          (box) =>
            inPeriod(box[key][side]) -
            (subtract ? inPeriod(box[subtract][side]) : 0),
        ),
      ),
    );
    return {
      asu,
      opponent,
      count: sample.length,
      percent: share(asu, opponent),
    };
  }
  return {
    attempts: tally("attempts"),
    unblocked: tally("attempts", "blocked"),
    shots: tally("shots"),
    goals: tally("goals"),
  };
}

export function specialTeams(boxes) {
  const pp = boxes.filter((box) => box.powerPlay);
  const draws = boxes.filter((box) => box.faceoffs);
  const totals = (rows, getPair) =>
    [0, 1].map((i) => sum(rows.map((row) => getPair(row)[i])));
  const [goals, chances] = totals(pp, (box) => box.powerPlay[0]);
  const [allowed, penalties] = totals(pp, (box) => box.powerPlay[1]);
  const [won, lost] = totals(draws, (box) => box.faceoffs);
  return {
    powerPlay: { made: goals, total: chances, count: pp.length },
    penaltyKill: {
      made: penalties - allowed,
      total: penalties,
      count: pp.length,
    },
    faceoffs: { made: won, total: won + lost, count: draws.length },
  };
}

export function gameSituations(results) {
  const games = results.filter((g) => g.box);
  const afterTwo = ({ goals: [asu, opponent] }) =>
    asu[0] + asu[1] - opponent[0] - opponent[1];
  const shotDiff = ({ shots }) => sum(shots[0]) - sum(shots[1]);
  return [
    ["Scored first", games.filter((g) => g.box.scoredFirst === true)],
    ["Allowed first goal", games.filter((g) => g.box.scoredFirst === false)],
    ["Led after two", games.filter((g) => afterTwo(g.box) > 0)],
    ["Tied after two", games.filter((g) => afterTwo(g.box) === 0)],
    ["Trailed after two", games.filter((g) => afterTwo(g.box) < 0)],
    ["Outshot opponent", games.filter((g) => shotDiff(g.box) > 0)],
    ["Outshot by opponent", games.filter((g) => shotDiff(g.box) < 0)],
    ["Overtime", games.filter((g) => g.box.goals[0].length > 3)],
  ];
}
