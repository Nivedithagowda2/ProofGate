const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");
const { contracts, plan } = require("./replay");
const { draft, freeze, save } = require("./author");
const { evaluate, decide, labels } = require("./verify");
const coupon = require("../fixtures/coupon-generalization.json");

function diagnostics(report) {
  const cases = [];
  for (const [name, change, pattern] of [
    ["extra field", { extra: true }, /additional properties/],
    ["duplicate input", { amounts: [1000, 1000] }, /duplicate/],
    ["fraction", { amounts: [1, 2.5] }, /integer/],
    ["blank rule", { rule: " " }, /pattern/],
    ["wrong arithmetic", { expected: [900, 1800, 675, 112] }, /expected.*113/],
    ["unequal lengths", { expected: [900, 1800] }, /one expected/],
  ]) {
    let actual = "accepted";
    try {
      plan("coupon", { ...contracts.coupon, ...change });
    } catch (e) {
      actual = pattern.test(e.message) ? "rejected" : "unexpected error";
    }
    cases.push({ name, expected: "rejected", actual });
  }
  const { original, correct } = report.run.rows;
  for (const [name, rows, expected] of [
    ["absent evidence", undefined, "missing_tests"],
    ["partial evidence", correct.slice(1), "missing_tests"],
    ["duplicate round", [correct[0], ...correct.slice(0, -1)], "missing_tests"],
    ["changed output", [{ ...correct[0], actual: null }, ...correct.slice(1)], "inconsistent_execution"],
    ...["reconstructed", "invalidAfter", "interleaved"].map(check =>
      ["missing " + check, correct.filter(r => r.check !== check), "missing_tests"]),
    ["truncated retry trace", correct.map(r => r.check === "retries"
      ? { ...r, actual: r.actual.slice(0, 10) } : r), "missing_tests"],
  ]) {
    const result = decide(original, rows, report.bundle.spec.amounts.length, {}, report.bundle);
    cases.push({ name, expected, actual: result.verdict === labels[2] ? result.code : result.verdict });
  }
  const mismatch = decide(correct, report.run.rows.eleven, coupon.amounts.length, {}, report.bundle);
  cases.push({ name: "baseline gate and candidate evidence", expected: "baseline_mismatch/assertion_failure",
    actual: mismatch.verdict === labels[2]
      ? mismatch.code + "/" + mismatch.diagnostics.candidate.code : mismatch.verdict });
  return cases;
}

module.exports = function benchmark() {
  const cases = [];
  let checks;
  for (const kind of Object.keys(contracts)) {
    const id = freeze(draft(kind, kind === "coupon" ? coupon : undefined), "Unapproved example", true);
    const dir = fs.mkdtempSync(path.resolve(".proofgate/evaluation-"));
    try {
      const files = {};
      for (const name of ["disabled", "constant", "correct", "broken"])
        files[name] = "fixtures/" + name + ".js";
      if (kind === "coupon")
        for (const name of ["identity", "shared", "reset", "eleven"])
          files[name] = "fixtures/evaluation/" + name + ".js";
      const variants = require("../fixtures/evaluation/catalog")(kind);
      for (const [name, source] of Object.entries(variants)) {
        files[name] = path.join(dir, name + ".js");
        fs.writeFileSync(files[name], source, { flag: "wx" });
      }
      const report = evaluate(id, files);
      if (kind === "coupon") checks = diagnostics(report);
      for (const t of report.results) {
        const expected = ["correct", "alternative"].includes(t.name) ? labels[0]
          : t.name === "broken" ? labels[2] : labels[1];
        const expectedCode = expected === labels[0] ? "passed" :
          expected === labels[2] ? "runtime_exception" : "assertion_failure";
        cases.push({ kind, ...t, expected, expectedCode, id, runId: report.runId });
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
  const summary = {
    total: cases.length,
    agreement: cases.filter(x => x.verdict === x.expected && x.code === x.expectedCode).length,
    weakFalseAccepts: cases.filter(x => x.expected === labels[1] && x.weak).length,
    falseAccepts: cases.filter(x => x.expected !== labels[0] && x.verdict === labels[0]).length,
    diagnostics: checks.length,
    diagnosticsPassed: checks.filter(x => x.expected === x.actual).length,
  };
  const file = save("benchmark-" + randomUUID(), {
    time: new Date().toISOString(), summary, cases, diagnostics: checks,
  });
  console.log(file, summary);
  if (summary.total !== 64 || summary.agreement !== summary.total ||
      summary.diagnostics !== 15 || summary.diagnosticsPassed !== summary.diagnostics)
    process.exitCode = 1;
};
