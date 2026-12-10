// carry-over-recruiting-class.js
// Copies one class from the recruiting snapshot into asu_hockey_data.json.
//
// Usage:
//   npm run carry-over-recruiting-class -- <season>
//   npm run carry-over-recruiting-class -- 2027-2028
//
// Run it at season rollover, before config.FUTURE_SEASONS moves past <season>.
// The /roster page takes each player's EliteProspects link and shoots from
// asu_hockey_data.json or from data/asu_recruiting_fallback.json. Once the
// daily refresh stops fetching <season>, the snapshot drops that class, so
// this copies its players into the recruiting section of asu_hockey_data.json
// first. A player already in that file (roster or recruiting, matched by name)
// is left as it is, so running it again adds nobody twice.

const fs = require("fs");
const path = require("path");
const { normalizePlayerName } = require("../server/lib/player-name");
const {
  unwrapRecruitingSnapshot,
} = require("../server/services/recruiting-snapshot");

const ROOT_DIR = path.join(__dirname, "..");
const STATIC_DATA_PATH = "asu_hockey_data.json";
const SNAPSHOT_PATH = path.join("data", "asu_recruiting_fallback.json");

const USAGE =
  "Usage: npm run carry-over-recruiting-class -- <season, e.g. 2027-2028>";

function assertSeason(value) {
  const match = /^(\d{4})-(\d{4})$/.exec(String(value ?? ""));
  if (!match || Number(match[2]) !== Number(match[1]) + 1) {
    throw new Error(`Season must look like 2027-2028; got "${value}"`);
  }
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

// Same layout as the committed file (2-space indent, trailing newline), via a
// temp file so an interrupted run never leaves half a file behind.
function writeJsonAtomically(file, data) {
  const tempFile = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tempFile, `${JSON.stringify(data, null, 2)}\n`);
    fs.renameSync(tempFile, file);
  } finally {
    fs.rmSync(tempFile, { force: true });
  }
}

function carryOverRecruitingClass({ season, rootDir = ROOT_DIR }) {
  assertSeason(season);

  const snapshot = unwrapRecruitingSnapshot(
    readJson(path.join(rootDir, SNAPSHOT_PATH)),
  );
  const incoming = snapshot?.[season];
  if (!Array.isArray(incoming) || incoming.length === 0) {
    const seasons = Object.keys(snapshot || {}).join(", ") || "none";
    throw new Error(
      `${SNAPSHOT_PATH} has no players for ${season} (it has: ${seasons})`,
    );
  }

  const staticFile = path.join(rootDir, STATIC_DATA_PATH);
  const data = readJson(staticFile);
  const recruiting = data.recruiting || {};

  const known = new Set();
  const remember = (player) => {
    if (player?.name) known.add(normalizePlayerName(player.name));
  };
  (data.roster || []).forEach(remember);
  for (const players of Object.values(recruiting)) {
    if (Array.isArray(players)) players.forEach(remember);
  }

  const target = Array.isArray(recruiting[season])
    ? [...recruiting[season]]
    : [];
  const added = [];
  const skipped = [];
  for (const player of incoming) {
    if (!player?.name) continue;
    const key = normalizePlayerName(player.name);
    if (known.has(key)) {
      skipped.push(player.name);
      continue;
    }
    known.add(key);
    target.push({ ...player });
    added.push(player.name);
  }

  if (added.length > 0) {
    data.recruiting = { ...recruiting, [season]: target };
    writeJsonAtomically(staticFile, data);
  }
  return { added, skipped };
}

function main(argv) {
  if (argv.length !== 1) {
    console.error(USAGE);
    process.exitCode = 1;
    return;
  }
  const [season] = argv;
  const { added, skipped } = carryOverRecruitingClass({ season });
  console.log(
    `[carry-over] ${season}: added ${added.length} to ${STATIC_DATA_PATH}` +
      (added.length ? ` (${added.join(", ")})` : ""),
  );
  if (skipped.length) {
    console.log(`[carry-over] already there: ${skipped.join(", ")}`);
  }
}

if (require.main === module) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`[carry-over] ${error.message}`);
    process.exitCode = 1;
  }
}

module.exports = {
  carryOverRecruitingClass,
  main,
  STATIC_DATA_PATH,
  SNAPSHOT_PATH,
};
