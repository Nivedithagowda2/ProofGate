// Shared display contract. Index recorded observations without judging outcomes.
const ReportView = (() => {
  const verdicts = ["Checks passed", "Blocked", "Inconclusive"];
  const token = value => typeof value === "string" && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
  const label = value => typeof value === "string" && value.trim() && value.length <= 200;
  const object = value => value && typeof value === "object" && !Array.isArray(value);
  const coordinate = (round, index, check) => [round, index, check].join("/");
  function identity(report, version) {
    if (!Object.hasOwn(report, "runId")) return "legacy-" + version;
    if (!token(report.runId)) throw Error("Invalid run ID");
    return "run-" + report.runId;
  }

  function inspect(report, version) {
    const { bundle, run, results, reviewer, example, id } = report;
    const spec = bundle?.spec;
    const validInputs = a => Array.isArray(a) && a.length && a.every(n => Number.isSafeInteger(n) && n >= 0);
    if (!token(id) || !token(bundle?.kind) || !validInputs(spec?.amounts) ||
        !validInputs(spec.expected) || spec.amounts.length !== spec.expected.length ||
        new Set(spec.amounts).size !== spec.amounts.length ||
        typeof spec.rule !== "string" || typeof spec.report !== "string" ||
        (bundle.harness !== undefined && typeof bundle.harness !== "string") ||
        bundle.repeats !== 2 || !object(run) || (run.rows != null && !object(run.rows)) ||
        !Array.isArray(results) || !results.length ||
        !results.every(t => token(t?.name) && t.name !== "original" &&
          (!t.filename || label(t.filename)) && verdicts.includes(t.verdict) &&
          typeof t.reason === "string" && (t.weak == null || typeof t.weak === "boolean") &&
          (!t.diagnostics || (typeof t.diagnostics.baseline?.reason === "string" &&
            typeof t.diagnostics.candidate?.reason === "string"))) ||
        new Set(results.map(t => t.name)).size !== results.length)
      throw Error("Invalid report");

    let checks = bundle.checks;
    if (checks === undefined && typeof bundle.harness === "string" && bundle.harness.trim()) {
      checks = ["control", "weak", "first", "repeat"];
      if (bundle.harness.includes(" retries")) checks.push("retries");
      checks.push("independent");
    }
    if (!Array.isArray(checks) || !checks.length || !checks.every(token) ||
        new Set(checks).size !== checks.length) throw Error("Invalid check schedule");
    for (const schedule of [bundle.classic, bundle.scenarios]) {
      if (schedule !== undefined && (!object(schedule) || !Object.values(schedule).every(Array.isArray)))
        throw Error("Invalid call schedule");
    }

    const key = identity(report, version);
    const warnings = [];
    const timestamp = typeof run.time === "string" && Number.isFinite(Date.parse(run.time)) &&
      new Date(run.time).toISOString() === run.time ? run.time : null;
    if (!timestamp) warnings.push("Invalid timestamp");
    const reviewerName = label(reviewer) ? reviewer.trim() : null;
    if (!reviewerName) warnings.push("Invalid reviewer");
    const review = example === true ? "Sample" :
      example === false && reviewerName ? "Reviewed" : "Unknown";
    if (typeof example !== "boolean") warnings.push("Unknown review status");

    const sides = new Map();
    const required = checks.length * spec.amounts.length * bundle.repeats;
    let incomplete = false;
    for (const name of ["original", ...results.map(t => t.name)]) {
      const rows = run.rows && Object.hasOwn(run.rows, name) ? run.rows[name] : [];
      if (!Array.isArray(rows)) throw Error("Invalid rows");
      const entries = new Map();
      let firstFail;
      for (const row of rows) {
        if (!Number.isInteger(row?.index) || row.index < 0 || row.index >= spec.amounts.length ||
            ![1, 2].includes(row.round) || !checks.includes(row.check) ||
            !["pass", "fail", "error"].includes(row.status))
          throw Error("Invalid observation");
        const address = coordinate(row.round, row.index, row.check);
        if (entries.has(address)) throw Error("Ambiguous observation");
        entries.set(address, row);
        if (!firstFail && row.status === "fail") firstFail = row;
        if (row.termination && (!Number.isInteger(row.termination.application) ||
            row.termination.application < 1 || !Array.isArray(row.actual) ||
            row.actual.length !== row.termination.application)) throw Error("Invalid stopped trace");
        if (row.status === "error" || row.actual == null || row.expected == null) incomplete = true;
        const length = bundle.scenarios?.[row.check]?.length ??
          ({ retries: bundle.applications || 10, invalidAfter: 4, interleaved: 7 })[row.check];
        if (!row.termination && length &&
            [row.actual, row.expected].some(v => !Array.isArray(v) || v.length !== length))
          incomplete = true;
      }
      const missing = entries.size !== required;
      incomplete ||= missing;
      sides.set(name, { entries, firstFail, missing });
    }
    const counts = Object.fromEntries(verdicts.map(v => [v, results.filter(t => t.verdict === v).length]));
    const summary = {
      key, version, runId: report.runId ?? null, kind: bundle.kind, timestamp,
      reviewer: reviewerName, review, candidates: results.length, verdicts: counts,
      evidence: incomplete ? "partial" : "available", warnings,
    };
    return { summary, checks, sides };
  }
  return { inspect, coordinate, identity };
})();
if (typeof module !== "undefined") module.exports = ReportView;
