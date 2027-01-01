// Runs every data refresh in turn, even after one fails, so a problem with one
// source doesn't hold back the rest. Exits non-zero if any failed. A failed
// refresh leaves its committed file as it was.
const path = require("path");
const { spawnSync } = require("child_process");

const REFRESHES = ["alumni", "transfers", "recruiting", "standings"];

function runRefresh(name) {
  const script = path.join(__dirname, `refresh-${name}.js`);
  const { status, error } = spawnSync(process.execPath, [script], {
    stdio: "inherit",
  });
  if (error) console.error(`[refresh-data] ${name}: ${error.message}`);
  // status is null when the process couldn't start or was killed.
  return status === 0;
}

function refreshAll(run = runRefresh) {
  const failed = REFRESHES.filter((name) => !run(name));
  return { failed, succeeded: REFRESHES.filter((n) => !failed.includes(n)) };
}

if (require.main === module) {
  const { failed, succeeded } = refreshAll();
  console.log(`[refresh-data] Succeeded: ${succeeded.join(", ") || "none"}`);
  if (failed.length > 0) {
    console.error(`[refresh-data] Failed: ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

module.exports = { REFRESHES, refreshAll };
