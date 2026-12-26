const { checkAudit, EXCEPTIONS } = require("../scripts/check-audit");

const advisory = (name, id, severity = "high") => ({
  name,
  severity,
  title: `${name} problem`,
  url: `https://github.com/advisories/${id}`,
});

const report = (...advisories) => ({
  metadata: {},
  vulnerabilities: {
    parent: { via: ["child"] },
    child: { via: advisories },
  },
});

const exceptions = [
  { package: "domutils", until: "2027-01-31", advisories: ["GHSA-known"] },
];

const ids = (list) => list.map(({ id }) => id);

describe("audit check", () => {
  it("passes a listed advisory through its end date", () => {
    const result = checkAudit(
      report(advisory("domutils", "GHSA-known")),
      "2027-01-31",
      exceptions,
    );
    expect(result.failures).toEqual([]);
    expect(ids(result.excepted)).toEqual(["GHSA-known"]);
  });

  it("fails a listed advisory after its end date", () => {
    const { failures } = checkAudit(
      report(advisory("domutils", "GHSA-known")),
      "2027-02-01",
      exceptions,
    );
    expect(failures).toMatchObject([
      { id: "GHSA-known", expired: "2027-01-31" },
    ]);
  });

  it("fails anything that is not listed, next to one that is", () => {
    const { failures } = checkAudit(
      report(
        advisory("domutils", "GHSA-known"),
        advisory("domutils", "GHSA-new"),
        advisory("axios", "GHSA-other", "moderate"),
      ),
      "2027-01-01",
      exceptions,
    );
    expect(ids(failures)).toEqual(["GHSA-new", "GHSA-other"]);
  });

  it("does not apply an exception to another package", () => {
    const { failures } = checkAudit(
      report(advisory("axios", "GHSA-known")),
      "2027-01-01",
      exceptions,
    );
    expect(ids(failures)).toEqual(["GHSA-known"]);
  });

  it("ignores low severity and reports exceptions that are no longer needed", () => {
    const result = checkAudit(
      report(advisory("axios", "GHSA-minor", "low")),
      "2027-01-01",
      exceptions,
    );
    expect(result.failures).toEqual([]);
    expect(result.unused).toEqual(["GHSA-known"]);
  });

  it("rejects a report without results, such as a registry error", () => {
    expect(() => checkAudit({ error: { code: "E500" } }, "2027-01-01")).toThrow(
      "did not return a report",
    );
  });

  it("gives every exception a reason and an end date", () => {
    for (const { until, reason, advisories } of EXCEPTIONS) {
      expect(until).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(reason).toBeTruthy();
      expect(advisories.length).toBeGreaterThan(0);
    }
  });
});
