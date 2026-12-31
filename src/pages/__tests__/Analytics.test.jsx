import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import Analytics from "../Analytics";
import { useSchedule } from "../../hooks/queries/useSchedule";
import { useStats } from "../../hooks/queries/useStats";
import { useDataStatus } from "../../hooks/queries/useDataStatus";
import { SEASON_SHORT } from "../../config/season";
jest.mock("../../hooks/queries/useSchedule");
jest.mock("../../hooks/queries/useStats");
jest.mock("../../hooks/queries/useDataStatus");
jest.mock("react-router-dom");
jest.mock("../../config/season", () => ({
  SEASON_FULL: "2026-2027",
  SEASON_SHORT: "2026-27",
}));

beforeEach(() => {
  useSchedule.mockReturnValue({ data: { data: [] } });
  useStats.mockReturnValue({});
  useDataStatus.mockReturnValue({});
});

const showCurrent = () =>
  render(
    <HelmetProvider>
      <Analytics />
    </HelmetProvider>,
  );

const change = (label, value) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const show = () => {
  showCurrent();
  change("Season", "archive");
};

test("labels the historical snapshot and changes team situation without changing the season", () => {
  show();
  expect(
    screen.getByRole("heading", { name: "Advanced Analytics" }),
  ).toBeInTheDocument();
  expect(screen.getByText(/historical snapshot/i)).toBeInTheDocument();
  expect(screen.getByTestId("corsi-value")).toHaveTextContent("46.7%");
  fireEvent.change(screen.getByLabelText("Game situation"), {
    target: { value: "all" },
  });
  expect(screen.getByTestId("corsi-value")).toHaveTextContent("46.2%");
  expect(screen.getByText(/2025–26 season totals/)).toBeInTheDocument();
});

test("filters games and updates the selected game when it is removed by the filter", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Games" }));
  expect(screen.getByLabelText("Selected game")).toHaveTextContent("Denver");
  fireEvent.change(screen.getByLabelText("Venue"), {
    target: { value: "Home" },
  });
  expect(screen.getByLabelText("Selected game")).toHaveTextContent("Omaha");
  expect(
    screen.queryByRole("button", { name: /Feb 28/ }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Feb 7/ }));
  expect(screen.getByLabelText("Selected game")).toHaveTextContent(
    "St. Cloud State",
  );
});

test("filters and sorts the researched player subset and shows no matches", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Players" }));
  fireEvent.change(screen.getByLabelText("Position"), {
    target: { value: "D" },
  });
  const table = screen.getByRole("table", { name: "Player analytics" });
  expect(within(table).queryByText("Cruz Lucius")).not.toBeInTheDocument();
  expect(within(table).getByText("Justin Kipkie")).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole("button", { name: "Sort by goals minus expected" }),
  );
  expect(within(table).getAllByRole("row")[1]).toHaveTextContent(
    "Justin Kipkie",
  );
  fireEvent.change(screen.getByLabelText("Search players"), {
    target: { value: "nobody" },
  });
  expect(
    screen.getByText("No players match these filters."),
  ).toBeInTheDocument();
});

test("explains provider limitations and links the source methodology", () => {
  show();
  fireEvent.click(screen.getByRole("button", { name: "Sources & methods" }));
  expect(
    screen.getByRole("link", { name: "CHN glossary & coverage" }),
  ).toHaveAttribute(
    "href",
    "https://www.collegehockeynews.com/info/?d=stats-glossary",
  );
  expect(screen.getByText(/six shooting zones/i)).toBeInTheDocument();
  expect(screen.getByText(/redistribution/i)).toBeInTheDocument();
});

const finals = [
  {
    date: "2026-12-11",
    opponent: "#10 Western Michigan",
    status: "Home",
    result: "W 4-1",
  },
  {
    date: "2026-12-12",
    opponent: "#10 Western Michigan",
    status: "Home",
    result: "T 1-1",
  },
  {
    date: "2026-10-02",
    opponent: "Lindenwood",
    status: "Away",
    result: "W 5-0",
  },
];

test("defaults to the latest final and updates box coverage, period and window", () => {
  useSchedule.mockReturnValue({ data: { data: finals } });
  showCurrent();
  const result = screen.getByLabelText("Selected game");
  expect(result).toHaveTextContent("Tie · Final (OT)");
  expect(result).toHaveTextContent("22 – 54");
  expect(screen.getByText(/28.9% of the game’s shots/)).toBeInTheDocument();
  change("Show stats for", "game");
  expect(screen.getByText(/40 of 74/)).toBeInTheDocument();
  click("OT");
  expect(screen.getByText("10.0%")).toBeInTheDocument();
  click("Previous game");
  expect(result).toHaveTextContent("4 – 1");
  expect(screen.queryByRole("button", { name: "OT" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  change("Venue", "Away");
  expect(result).toHaveTextContent("Lindenwood");
  expect(screen.getByText(/1 of 1 filtered/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Lines" })).toHaveAttribute(
    "href",
    expect.stringContaining("lindenwood.webp"),
  );
  change("Break down by", "standard");
  expect(
    within(screen.getByRole("table", { name: "Full-season splits" }))
      .getByText("Overall")
      .closest("tr"),
  ).toHaveTextContent("2–0–1");
});

test("reports missing results but never tells visitors the scores are stale", () => {
  useSchedule.mockReturnValue({
    data: { data: [...finals, { ...finals[0], result: "W" }] },
  });
  useDataStatus.mockReturnValue({
    data: {
      datasets: [
        {
          name: "schedule",
          status: "stale",
          timestamp: "2026-01-01T00:00:00Z",
        },
      ],
    },
  });
  showCurrent();
  expect(screen.getByText(/Last checked/)).toBeInTheDocument();
  expect(screen.queryByText(/out of date|freshness/i)).not.toBeInTheDocument();
  expect(screen.getByText(/1 result was excluded/)).toBeInTheDocument();
  change("Season", "archive");
  click("Games");
  change("Season", "current");
  expect(screen.getByText("Scoring trends")).toBeInTheDocument();
});

test("allows retry and archive access when the schedule fails", () => {
  const refetch = jest.fn();
  useSchedule.mockReturnValue({ isError: true, refetch });
  showCurrent();
  click("Try again");
  expect(refetch).toHaveBeenCalledTimes(1);
  change("Season", "archive");
  expect(screen.getByTestId("corsi-value")).toHaveTextContent("46.7%");
});

test("compares distinct skaters, sorts unavailable values last and filters games played", () => {
  useStats.mockReturnValue({
    data: {
      season: SEASON_SHORT,
      skaters: [
        {
          "Name, Yr": "Alex One, F, Fr",
          GP: "5",
          G: "2",
          A: "3",
          "Pts.": "5",
          Shots: "8",
        },
        {
          "Name, Yr": "Ben Two, D, Jr",
          GP: "10",
          G: "1",
          A: "3",
          "Pts.": "4",
          Shots: "10",
        },
        {
          "Name, Yr": "Cam Three, F, Sr",
          GP: "1",
          G: "0",
          A: "0",
          "Pts.": "0",
          Shots: "0",
        },
      ],
    },
  });
  showCurrent();
  click("Skaters");
  change("Second skater", "Cam Three");
  expect(
    screen.getByRole("table", { name: /Alex One and Cam Three/ }),
  ).toHaveTextContent("25.0%");
  expect(
    within(screen.getByLabelText("First skater")).getByText("Cam Three"),
  ).toBeDisabled();
  click("Sort by shooting percentage");
  click("Sort by shooting percentage");
  const table = screen.getByRole("table", { name: "Player analytics" });
  expect(within(table).getAllByRole("row").at(-1)).toHaveTextContent(
    "Cam Three",
  );
  change("Minimum games", "10");
  expect(within(table).getAllByRole("row")).toHaveLength(2);
  expect(within(table).getByText("Ben Two")).toBeInTheDocument();
});

test("compares goalie workload and keeps the season save rate when toggling", () => {
  useStats.mockReturnValue({
    data: {
      season: SEASON_SHORT,
      goalies: [
        { "Name, Yr": "Sam Goalie, So", MIN: "120", SV: "54", GA: "6" },
        { "Name, Yr": "No Minutes, Fr", MIN: "0", SV: "0", GA: "0" },
      ],
    },
  });
  showCurrent();
  click("Goalies");
  expect(screen.getByText("30.0 shots")).toBeInTheDocument();
  expect(screen.queryByText("No Minutes")).not.toBeInTheDocument();
  change("Compare", "totals");
  expect(screen.getByText("60 shots")).toBeInTheDocument();
  expect(screen.getByText(".900")).toBeInTheDocument();
  change("Season", "archive");
  expect(screen.getByTestId("corsi-value")).toBeInTheDocument();
});

test("keeps offseason fallback stats separate from this year's comparisons", () => {
  useStats.mockReturnValue({
    data: {
      season: SEASON_SHORT,
      isPriorSeason: true,
      skaters: [{ "Name, Yr": "Old, F, Sr", GP: "4" }],
    },
  });
  showCurrent();
  expect(screen.getByText(/after the first final/)).toBeInTheDocument();
  click("Skaters");
  expect(screen.getByText(/No verified/)).toBeInTheDocument();
  expect(screen.queryByText("Old")).not.toBeInTheDocument();
});

const iceStats = {
  season: SEASON_SHORT,
  skaters: [
    {
      "Name, Yr": "Alex One, D, Fr",
      GP: "18",
      G: "2",
      A: "16",
      "Pts.": "18",
      Shots: "53",
      "TOI/G": "26:08",
      PIM: "16",
    },
    {
      "Name, Yr": "Ben Two, F, So",
      GP: "4",
      G: "2",
      A: "1",
      "Pts.": "3",
      Shots: "7",
      "TOI/G": "8:00",
      PIM: "0",
    },
    {
      "Name, Yr": "Cam Three, F, So",
      GP: "1",
      G: "0",
      A: "0",
      "Pts.": "0",
      Shots: "0",
      "TOI/G": "0:00",
    },
    { "Name, Yr": "Dan Four, G, Jr", GP: "8", G: "0", A: "1", "Pts.": "1" },
  ],
};

test("switches both comparisons and rankings to per 60 and filters estimated minutes", () => {
  useStats.mockReturnValue({ data: iceStats });
  showCurrent();
  click("Skaters");
  change("Second skater", "Cam Three");
  click("Per 60 min");
  const comparison = screen.getByRole("table", {
    name: /Alex One and Cam Three/,
  });
  expect(comparison).toHaveTextContent("470:24");
  expect(comparison).toHaveTextContent("0:00");
  expect(comparison).toHaveTextContent("2.30Points / 60—");
  const table = screen.getByRole("table", { name: "Player analytics" });
  const rows = () => within(table).getAllByRole("row").slice(1);
  expect(rows()[0]).toHaveTextContent("Ben Two");
  click("Sort by ice time per game");
  expect(rows()[0]).toHaveTextContent("Alex One");
  expect(rows()[2]).toHaveTextContent("Cam Three");
  change("Minimum ice time", "120");
  expect(rows()).toHaveLength(1);
  click("Per game");
  expect(rows()).toHaveLength(1);
  expect(rows()[0]).toHaveTextContent("26:08");
  expect(screen.getByLabelText("Second skater")).toHaveValue("Cam Three");
});

test("compares skater production and ice share by class and leaves the profile on season change", () => {
  useStats.mockReturnValue({ data: iceStats });
  showCurrent();
  click("Profile");
  const classes = screen.getByLabelText("Skater shares by class");
  expect(classes).toHaveTextContent("4 goals");
  expect(within(classes).getAllByText("50.0%")).toHaveLength(2);
  expect(classes).toHaveTextContent("2 of 3 skaters have positive ice time");
  expect(classes).not.toHaveTextContent("Dan Four");
  fireEvent.click(within(classes).getByText("Freshmen"));
  expect(within(classes).getByText("Alex One")).toBeVisible();
  click("Points");
  expect(classes).toHaveTextContent("21 points");
  click("Shots on goal");
  expect(classes).toHaveTextContent("60 shots on goal");
  click("Ice time");
  expect(classes).toHaveTextContent("502:24");
  expect(classes).toHaveTextContent("470:24");
  change("Season", "archive");
  expect(screen.getByTestId("corsi-value")).toBeInTheDocument();
  expect(screen.queryByText("ASU in the NCHC")).not.toBeInTheDocument();
});

test("keeps all four dated exports with their original studies even when stats fail", () => {
  useStats.mockReturnValue({ isError: true });
  showCurrent();
  click("Profile");
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Couldn’t load player statistics",
  );
  expect(screen.getByText(/Snapshots from Dec. 14, 2026/)).toBeVisible();
  expect(
    screen.getByRole("link", { name: "Arizona State team profile" }),
  ).toHaveAttribute(
    "href",
    "https://collegehockeydata.com/teams/arizona-state/?year=2026&years=10&built=goals&styleStrength=total",
  );
  for (const [label, id, source] of [
    ["Game control", "game-control", "game-control/"],
    ["Shots", "shots", "metric=shots"],
    ["Transfers", "transfers", "roster-origins/"],
    ["Special teams", "special-teams", "metric=special"],
  ]) {
    click(label);
    const figure = within(screen.getByRole("figure"));
    const file = "/assets/analytics/chd-2026-12-14/" + id + ".png";
    expect(figure.getByRole("img")).toHaveAttribute("src", file);
    expect(
      figure.getByRole("link", { name: "College Hockey Data" }),
    ).toHaveAttribute("href", expect.stringContaining(source));
    expect(
      figure.getByRole("link", { name: "Open full-size chart" }),
    ).toHaveAttribute("href", file);
  }
});
