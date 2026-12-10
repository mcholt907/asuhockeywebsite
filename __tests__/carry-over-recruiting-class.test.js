const fs = require("fs");
const os = require("os");
const path = require("path");

const {
  carryOverRecruitingClass,
  main,
  STATIC_DATA_PATH,
  SNAPSHOT_PATH,
} = require("../scripts/carry-over-recruiting-class");

const recruit = (name, extra = {}) => ({
  number: "",
  name,
  position: "F",
  age: "",
  birth_year: "2008",
  birthplace: "Phoenix, AZ, USA",
  height: "6'0\"",
  weight: "180",
  shoots: "L",
  player_link: `https://www.eliteprospects.com/player/1/${name.toLowerCase().replace(/\W+/g, "-")}`,
  player_photo: "",
  current_team: "Junior Team",
  ...extra,
});

let rootDir;

function writeFixtures({ staticData, snapshot }) {
  fs.mkdirSync(path.join(rootDir, "data"), { recursive: true });
  fs.writeFileSync(
    path.join(rootDir, STATIC_DATA_PATH),
    `${JSON.stringify(staticData, null, 2)}\n`,
  );
  fs.writeFileSync(
    path.join(rootDir, SNAPSHOT_PATH),
    JSON.stringify({
      lastUpdated: "2026-12-09T13:02:48.204Z",
      recruiting: snapshot,
    }),
  );
}

const readStatic = () =>
  fs.readFileSync(path.join(rootDir, STATIC_DATA_PATH), "utf8");

beforeEach(() => {
  rootDir = fs.mkdtempSync(path.join(os.tmpdir(), "carry-over-class-"));
});

afterEach(() => {
  fs.rmSync(rootDir, { recursive: true, force: true });
  jest.restoreAllMocks();
  process.exitCode = undefined;
});

test("copies a class from the snapshot into the recruiting section", () => {
  writeFixtures({
    staticData: {
      last_updated: "2026-02-06",
      roster: [],
      recruiting: { "2026-2027": [recruit("Jonas Woo")] },
      manual_news: [{ title: "kept" }],
    },
    snapshot: {
      "2027-2028": [recruit("Marko Bilic"), recruit("Peter Green")],
      "2028-2029": [recruit("Rian Marquardt")],
    },
  });

  const result = carryOverRecruitingClass({ season: "2027-2028", rootDir });

  expect(result).toEqual({
    added: ["Marko Bilic", "Peter Green"],
    skipped: [],
  });
  const raw = readStatic();
  expect(raw.endsWith("}\n")).toBe(true);
  const data = JSON.parse(raw);
  expect(raw).toBe(`${JSON.stringify(data, null, 2)}\n`);
  expect(Object.keys(data.recruiting)).toEqual(["2026-2027", "2027-2028"]);
  expect(data.recruiting["2027-2028"]).toEqual([
    recruit("Marko Bilic"),
    recruit("Peter Green"),
  ]);
  expect(data.recruiting["2026-2027"]).toEqual([recruit("Jonas Woo")]);
  expect(data.manual_news).toEqual([{ title: "kept" }]);
  expect(fs.readdirSync(rootDir).sort()).toEqual([
    "asu_hockey_data.json",
    "data",
  ]);
});

test("skips players already in the file, so a second run changes nothing", () => {
  writeFixtures({
    staticData: {
      roster: [{ name: "Ann Curated", player_link: "https://ep/ann" }],
      recruiting: { "2027-2028": [recruit("Ben Early")] },
    },
    snapshot: {
      "2027-2028": [
        recruit("ann  curated"),
        recruit("Bén Early"),
        recruit("Cal New"),
      ],
    },
  });

  expect(carryOverRecruitingClass({ season: "2027-2028", rootDir })).toEqual({
    added: ["Cal New"],
    skipped: ["ann  curated", "Bén Early"],
  });
  const afterFirstRun = readStatic();
  expect(JSON.parse(afterFirstRun).recruiting["2027-2028"]).toEqual([
    recruit("Ben Early"),
    recruit("Cal New"),
  ]);

  expect(carryOverRecruitingClass({ season: "2027-2028", rootDir })).toEqual({
    added: [],
    skipped: ["ann  curated", "Bén Early", "Cal New"],
  });
  expect(readStatic()).toBe(afterFirstRun);
});

test.each([
  ["a malformed season", "2027-28", /Season must look like 2027-2028/],
  [
    "a season that is not consecutive years",
    "2027-2029",
    /Season must look like/,
  ],
  [
    "a season the snapshot lacks",
    "2029-2030",
    /has no players for 2029-2030 \(it has: 2027-2028\)/,
  ],
])("refuses %s and leaves the file untouched", (_label, season, message) => {
  writeFixtures({
    staticData: { roster: [], recruiting: {} },
    snapshot: { "2027-2028": [recruit("Marko Bilic")] },
  });
  const before = readStatic();

  expect(() => carryOverRecruitingClass({ season, rootDir })).toThrow(message);
  expect(readStatic()).toBe(before);
});

test("main prints usage and fails without exactly one season", () => {
  const error = jest.spyOn(console, "error").mockImplementation(() => {});

  main([]);

  expect(error).toHaveBeenCalledWith(
    expect.stringContaining("npm run carry-over-recruiting-class -- <season"),
  );
  expect(process.exitCode).toBe(1);
});
