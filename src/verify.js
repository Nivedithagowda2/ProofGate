const { plan, execute, hash, read } = require("./replay");
const { save, load } = require("./author");
const labels = ["Checks passed", "Blocked", "Inconclusive"];
const { issue, reproduces } = require("./evidence");
const { isDeepStrictEqual: equal } = require("node:util");
const explanations = {
  missing_tests: "Required tests or comparison records are missing or duplicated.",
  runtime_exception: "Execution threw before a comparison completed.",
  unverifiable: "A value could not be recorded losslessly.",
  timeout: "The replay exceeded its time limit.",
  syntax_error: "The module could not be parsed.",
  inconsistent_execution: "Rounds, recorded comparisons or contract targets disagree.",
  execution_error: "The runner did not complete reliably.",
};
function invalidReturn(row) {
  const { application, op, valid, source } = row.termination;
  const { before, result } = row.actual.at(-1);
  const problem = !result || typeof result !== "object" || Array.isArray(result) ||
      Object.hasOwn(result, "$undefined") || Object.hasOwn(result, "$number")
    ? "Expected a state object"
    : !Object.hasOwn(result, "value") || !Object.hasOwn(result, "applied") ||
      Object.keys(result).length !== 2 ? "Expected exactly value and applied"
    : typeof result.applied !== "boolean" ? "The applied flag must be Boolean"
    : "The value must be a nonnegative safe integer";
  return (op !== "coupon" && row.check.startsWith("unsupported_") ? "Unsupported operation. " : "") +
    "Invalid return in " + row.check + " on example " + (row.index + 1) +
    ", round " + row.round + ", application " + application +
    " (" + op + ", valid=" + valid + ", " + source + "). Input " + JSON.stringify(before) +
    ", received " + JSON.stringify(result) + ". " + problem + ". Trace stopped.";
}
function difference(row, calls) {
  const k = row.actual.findIndex((frame, i) => !equal(frame, row.expected[i]));
  const got = row.actual[k], want = row.expected[k], call = calls[k];
  const field = ["before", "after", "earlier", "inputs", "result"].find(f => !equal(got[f], want[f]));
  const message = {
    before: "Unexpected starting state",
    after: "Input mutation",
    earlier: "Earlier returned state changed",
    inputs: "Earlier caller input changed",
  }[field];
  const replay = row.check === "replayValid" || row.check === "replayInvalid";
  const inconsistent = replay && row.actual.some(f =>
    equal(f.before, got.before) && !equal(f.result, got.result));
  const why = message || (call.op !== "coupon" ? "Unsupported operation changed state" :
    inconsistent ? "Inconsistent replay of unchanged input" :
    got.result.applied !== want.result.applied ? "Wrong redemption flag" : "Wrong coupon total");
  return why + " at call " + (k + 1) + " (" + call.op + ", valid=" + call.valid +
    ", " + call.source + "), " + field + " expected " + JSON.stringify(want[field]) +
    ", received " + JSON.stringify(got[field]);
}

function candidateComparison(candidate, bundle) {
  const failureResult = reason => ({ code: "assertion_failure", category: "behavior", reason });
  const failure = candidate.find(x => x.status === "fail");
  if (failure?.termination) return failureResult(invalidReturn(failure));
  if (failure?.check === "weak" && failure.actual > failure.expected)
    return failureResult("Retry increased the total on example " + (failure.index + 1) +
      ", round " + failure.round + ", application 2 (" + (bundle?.kind || "coupon") +
      "). Expected " + failure.expected + ", received " + failure.actual + ".");
  const calls = bundle?.scenarios?.[failure?.check];
  if (calls) return failureResult(failure.check + " on example " + (failure.index + 1) +
    ". " + difference(failure, calls));
  if (failure?.check === "retries" && Array.isArray(failure.actual)) {
    const pos = failure.actual.findIndex((state, i) =>
      !equal(state, failure.expected[i]));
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
    let code = job?.error || job?.code
      ? (Object.hasOwn(explanations, job.code) ? job.code : "execution_error")
      : issue(rows, count, { ...bundle, strict: true });
    if (!code && job && Object.hasOwn(job, "exit") &&
        job.exit !== Number(rows.some(row => row.status === "fail"))) code = "execution_error";
    if (code) return { code, category: "execution", reason: side + " - " + explanations[code] +
      (job?.error ? " " + job.error : "") };
  }
  const baseline = problem("original", base) || (reproduces(base, bundle?.kind, bundle?.spec)
    ? { code: "reproduced", reason: "Repeat defect reproduced on original." }
    : { code: "baseline_mismatch", reason: "The original did not isolate the repeat defect." });
  const diagnostic = problem("candidate", candidate) || candidateComparison(candidate, bundle);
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
  run.differences = {};
  for (const [name, rows] of Object.entries(run.rows)) {
    if (issue(rows, b.spec.amounts.length, b)) continue;
    const details = run.differences[name] = {};
    for (const row of rows)
      if (row.status === "fail" && (row.termination || b.scenarios?.[row.check]))
        details[[row.round, row.index, row.check].join("/")] = row.termination
          ? invalidReturn(row) : difference(row, b.scenarios[row.check]);
  }
  const results = Object.keys(files).map((name) => {
    const rows = run.rows?.[name];
    const weak = issue(rows, b.spec.amounts.length, b) ? null : rows.filter(x => x.check === "weak");
    return {
      name,
      filename: require("node:path").basename(files[name]),
      ...decide(run.rows.original, rows, b.spec.amounts.length, {
        original: run.jobs.original, candidate: run.jobs[name],
      }, b),
      // A stopped trace did not complete the scalar equality comparison.
      weak: !weak || weak.some(x => x.termination) ? null : weak.every(x => x.status === "pass"),
    };
  });
  const report = { runId: require('node:crypto').randomUUID(), id, ...frozen, revisions, results, run };
  const path = save("run-" + hash(JSON.stringify(report)), report);
  console.log(path);
  return report;
}
module.exports = { decide, evaluate, labels };
