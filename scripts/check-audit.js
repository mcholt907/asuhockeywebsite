// Runs `npm audit` for CI and fails on any advisory of moderate severity or
// higher, except the ones listed here. Add an exception only when no working
// fix exists, always with an end date, and remove it once the fix is in.
const { execSync } = require("child_process");

const EXCEPTIONS = [
  {
    package: "domutils",
    until: "2027-01-31",
    reason:
      "Fixed in domutils 4, but cheerio 1.2.0 (the latest) needs 3.x and crashes with 4.x. Only the scrapers use it, on sites we chose.",
    advisories: [
      "GHSA-42h4-gpjh-8xhf",
      "GHSA-qx47-vpjg-465w",
      "GHSA-f3vc-4w2g-4762",
      "GHSA-5pwf-qwq7-cwxj",
      "GHSA-pvqx-4ghw-x6gp",
      "GHSA-67qx-9g9r-35qr",
    ],
  },
];

const IGNORED_SEVERITIES = ["info", "low"];

// Sorts a parsed `npm audit --json` report into advisories that fail the
// check and advisories covered by an exception. `today` is YYYY-MM-DD, and an
// exception still counts on its end date.
function checkAudit(report, today, exceptions = EXCEPTIONS) {
  if (!report?.vulnerabilities || !report.metadata) {
    throw new Error("npm audit did not return a report");
  }

  // `via` holds an object for an advisory and a string for a package that is
  // only affected through another one.
  const advisories = new Map();
  for (const { via } of Object.values(report.vulnerabilities)) {
    for (const item of via) {
      if (typeof item === "string") continue;
      if (IGNORED_SEVERITIES.includes(item.severity)) continue;
      advisories.set(item.url, { ...item, id: item.url.split("/").pop() });
    }
  }

  const failures = [];
  const excepted = [];
  for (const advisory of advisories.values()) {
    const exception = exceptions.find(
      (e) =>
        e.package === advisory.name && e.advisories.includes(advisory.id),
    );
    if (exception && today <= exception.until) {
      excepted.push({ ...advisory, exception });
    } else {
      failures.push({ ...advisory, expired: exception?.until });
    }
  }

  const found = new Set([...advisories.values()].map(({ id }) => id));
  const unused = exceptions.flatMap((e) =>
    e.advisories.filter((id) => !found.has(id)),
  );

  return { failures, excepted, unused };
}

function readAudit() {
  const options = { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 };
  try {
    return JSON.parse(
      execSync("npm audit --json --package-lock-only", options),
    );
  } catch (error) {
    // npm audit exits non-zero when it finds anything, with the report on
    // stdout. Without one, the audit itself failed.
    if (!error.stdout) throw error;
    return JSON.parse(error.stdout);
  }
}

function main() {
  const today = new Date().toISOString().slice(0, 10);
  const { failures, excepted, unused } = checkAudit(readAudit(), today);

  for (const { name, id, exception } of excepted) {
    console.log(`Excepted until ${exception.until}: ${name} ${id}`);
  }
  for (const id of unused) {
    console.log(`No longer reported, remove from scripts/check-audit.js: ${id}`);
  }
  for (const { severity, name, title, url, expired } of failures) {
    const note = expired ? ` (exception ended ${expired})` : "";
    console.error(`${severity}: ${name}: ${title} - ${url}${note}`);
  }

  if (failures.length > 0) {
    console.error(`${failures.length} advisories need attention.`);
    process.exitCode = 1;
  } else {
    console.log("No other advisories of moderate severity or higher.");
  }
}

if (require.main === module) main();

module.exports = { checkAudit, EXCEPTIONS };
