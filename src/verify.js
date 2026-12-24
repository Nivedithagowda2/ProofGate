const { plan, execute, hash, read } = require("./replay");
const { save, load } = require("./author");
const labels = ["Checks passed", "Blocked", "Inconclusive"];
const { issue, reproduces } = require("./evidence");
const explanations = {
  missing_tests: "Required tests or comparison records are missing or duplicated.",
  runtime_exception: "Execution threw before a comparison completed.",
  timeout: "The replay exceeded its time limit.",
  syntax_error: "The module could not be parsed.",
  inconsistent_execution: "The two rounds produced different results.",
  execution_error: "The runner did not complete reliably.",
};
function candidateComparison(candidate) {
  const failureResult = reason => ({ code: "assertion_failure", reason });
  const failure = candidate.find(x => x.status === "fail");
  if (failure?.check === "retries" && Array.isArray(failure.actual)) {
    const pos = failure.actual.findIndex((state, i) =>
      !require("node:util").isDeepStrictEqual(state, failure.expected[i]));
    if (pos >= 0) return failureResult(
      "Application " + (pos + 1) + " on example " + (failure.index + 1) +
      " expected " + JSON.stringify(failure.expected[pos]) +
      ", received " + JSON.stringify(failure.actual[pos]));
  }
  if (failure)
    return failureResult(
      "Failed " + failure.check + " on example " + (failure.index + 1) +
      ("actual" in failure ? ". Expected " + JSON.stringify(failure.expected) +
        ", received " + JSON.stringify(failure.actual) : ""));
  return { code: "passed", reason: "All required candidate checks passed twice." };
}

function decide(base, candidate, count, jobs = {}, bundle) {
  function problem(side, rows) {
    const job = jobs[side];
    const code = job?.error ? job.code || "execution_error" : issue(rows, count, bundle);
    if (code) return { code, reason: side + " - " + explanations[code] +
      (job?.error ? " " + job.error : "") };
  }
  const baseline = problem("original", base) || (reproduces(base, bundle?.kind)
    ? { code: "reproduced", reason: "Repeat defect reproduced on original." }
    : { code: "baseline_mismatch", reason: "The original did not isolate the repeat defect." });
  const diagnostic = problem("candidate", candidate) || candidateComparison(candidate);
  const diagnostics = { baseline, candidate: diagnostic };
  if (baseline.code !== "reproduced")
    return { verdict: labels[2], ...baseline, diagnostics };
  const verdict = diagnostic.code === "passed" ? labels[0] :
    diagnostic.code === "assertion_failure" ? labels[1] : labels[2];
  return { verdict, ...diagnostic, diagnostics,
    reason: diagnostic.code === "passed" ? baseline.reason + " " + diagnostic.reason : diagnostic.reason };
}
function evaluate(id, files) {
  const frozen = load("frozen", id);
  const b = frozen.bundle;
  if (JSON.stringify(plan(b.kind, b.spec)) !== JSON.stringify(b))
    throw Error(
      "Original or evaluation settings changed. Review a fresh draft.",
    );
  if (!Object.keys(files).length || Object.keys(files).some(k =>
      !/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(k) || k === "original" || k in Object.prototype))
    throw Error("Supply distinct candidate names");
  const sources = { original: b.original };
  for (const [key, file] of Object.entries(files)) {
    if (!file) throw Error("Candidate filename required");
    sources[key] = read(file);
  }
  const run = { time: new Date().toISOString(), ms: 0, rows: {}, jobs: {} };
  for (const [key, source] of Object.entries(sources)) {
    const { rows, ...meta } = execute(b, { [key]: source });
    run.jobs[key] = meta;
    run.ms += meta.ms;
    if (rows) run.rows[key] = rows[key];
  }
  const revisions = Object.fromEntries(
    Object.entries(sources).map(([k, v]) => [k, hash(v)]),
  );
  const results = Object.keys(files).map((name) => {
    const rows = run.rows?.[name];
    return {
      name,
      filename: require("node:path").basename(files[name]),
      ...decide(run.rows.original, rows, b.spec.amounts.length, {
        original: run.jobs.original, candidate: run.jobs[name],
      }, b),
      weak: issue(rows, b.spec.amounts.length, b) ? null : rows
          ?.filter((x) => x.check === "weak")
          .every((x) => x.status === "pass") ?? null,
    };
  });
  const report = { runId: require('node:crypto').randomUUID(), id, ...frozen, revisions, results, run };
  const path = save("run-" + hash(JSON.stringify(report)), report);
  console.log(path);
  return report;
}
module.exports = { decide, evaluate, labels };
