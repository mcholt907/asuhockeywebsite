const fs = require("fs");
const path = require("path");
const { REFRESHES, refreshAll } = require("../scripts/refresh-data");

test("every refresh has a script", () => {
  for (const name of REFRESHES) {
    expect(
      fs.existsSync(path.join(__dirname, `../scripts/refresh-${name}.js`)),
    ).toBe(true);
  }
});

test("runs the remaining refreshes after one fails and names the failure", () => {
  const run = jest.fn((name) => name !== "transfers");

  expect(refreshAll(run)).toEqual({
    failed: ["transfers"],
    succeeded: ["alumni", "recruiting", "standings"],
  });
  expect(run.mock.calls.map(([name]) => name)).toEqual(REFRESHES);
});

test("reports no failures when every refresh succeeds", () => {
  expect(refreshAll(() => true)).toEqual({ failed: [], succeeded: REFRESHES });
});
