const { draft, freeze } = require("./author");
const { read } = require("./replay");
const [cmd, a, b, c] = process.argv.slice(2);
function sample(kind) {
  const id = freeze(draft(kind), "Unapproved example", true);
  const files = Object.fromEntries(
    ["disabled", "constant", "correct", "broken"].map((k) => [
      k,
      "fixtures/" + k + ".js",
    ]),
  );
  const report = require("./verify").evaluate(id, files);
  console.table(report.results);
  return report;
}
function main() {
  if (cmd === "draft")
    return console.log("Draft", draft(a, b ? JSON.parse(read(b)) : undefined));
  if (cmd === "approve" && c === "--approve")
    return console.log("Frozen", freeze(a, b));
  if (cmd === "verify") {
    const report = require("./verify").evaluate(a, { candidate: b });
    console.log("Run", report.runId);
    const result = report.results[0];
    console.log(result);
    process.exitCode = ["Checks passed", "Blocked", "Inconclusive"].indexOf(
      result.verdict,
    );
    return;
  }
  if (cmd === "demo") return sample("coupon");
  if (cmd === "benchmark") return require("./benchmark")();
  throw Error(
    'Use demo | benchmark | draft KIND [contract.json] | approve DRAFT_ID "Reviewer" --approve | verify FROZEN_ID candidate.js',
  );
}
try {
  main();
} catch (error) {
  const detail = error instanceof SyntaxError ? "Malformed JSON input or saved artifact"
    : error.code ? "File operation failed (" + error.code + ")" : error.message;
  console.error("Inconclusive:", detail);
  process.exitCode = 2;
}
