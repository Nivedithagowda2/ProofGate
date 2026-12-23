const fs = require("node:fs");
const path = require("node:path");

const { draft, freeze, load } = require("./src/author");
const { evaluate } = require("./src/verify");

const frozenId =
"3445396c1abecbda41bc0b2c16383d2950fc85980d07fed52acfddf6ce1d5bfc";

const original = load("frozen", frozenId);

const amounts = [
  ...new Set([
    ...original.bundle.spec.amounts,
    2,3,4,6,7,8,9,10,49,50,100,500,
    1999,2001,4999,5000,5001,10000
  ])
];

const contract = {
  report: "Verify coupon behavior across 30 cart amounts",
  rule: "Apply 10 percent once, rounding half up",
  amounts,
  expected: amounts.map(x => Math.floor((x * 9 + 5) / 10))
};

const output = fs.mkdtempSync("evidence/price-study-");

fs.writeFileSync(
  path.join(output, "contract.json"),
  JSON.stringify(contract, null, 2)
);

const draftId = draft("coupon", contract);

const expandedId = freeze(
  draftId,
  "Automated study only",
  true
);

const base = "Math.round(x * 0.9)";

const candidates = {
  normal: base,
  integer: "Math.floor((x * 9 + 5) / 10)",
  minimum100: "x < 100 ? x : " + base,
  minimum10: "x < 10 ? x : " + base,
  cap250: "Math.max(x - 250, " + base + ")",
  cap500: "Math.max(x - 500, " + base + ")",
  floor: "Math.floor(x * 0.9)",
  ceiling: "Math.ceil(x * 0.9)",
  roundedSaving: "x - Math.round(x / 10)",
  ignoreAbove5000: "x > 5000 ? x : " + base,
  leftDigit: "Math.floor(x / 10) * 9",
  percentage: "Math.round(x * 0.85)"
};

const files = {};

for (const [name, expression] of Object.entries(candidates)) {

  const source = `
module.exports = (_, state, valid) => {
  if (!valid || state.applied) return state;
  const x = state.value;
  return {
    value: ${expression},
    applied: true
  };
};`;

  files[name] = path.join(output, name + ".js");

  fs.writeFileSync(files[name], source);
}

console.log("Running original 12-input evaluation...");

const before = evaluate(frozenId, files);

console.log("Running expanded 30-input evaluation...");

const after = evaluate(expandedId, files);

const valid = ["normal", "integer"];

const rows = before.results.map((r, i) => ({
  candidate: r.name,
  expected: valid.includes(r.name)
    ? "Checks passed"
    : "Blocked",
  baseline: r.verdict,
  expanded: after.results[i].verdict
}));

console.table(rows);

function score(key) {
  return {
    badAccepted: rows.filter(r =>
      r.expected === "Blocked" &&
      r[key] === "Checks passed"
    ).length,

    badBlocked: rows.filter(r =>
      r.expected === "Blocked" &&
      r[key] === "Blocked"
    ).length,

    goodPassed: rows.filter(r =>
      r.expected === "Checks passed" &&
      r[key] === "Checks passed"
    ).length,

    inconclusive: rows.filter(r =>
      r[key] === "Inconclusive"
    ).length
  };
}

const summary = {
  baseline: score("baseline"),
  expanded: score("expanded")
};

console.table(summary);

fs.writeFileSync(
  path.join(output, "summary.json"),
  JSON.stringify({
    timestamp: new Date().toISOString(),
    scope: "Supplementary synthetic evaluation",
    originalFrozenId: frozenId,
    expandedFrozenId: expandedId,
    summary,
    rows
  }, null, 2)
);

fs.writeFileSync(
  path.join(output, "baseline.json"),
  JSON.stringify(before, null, 2)
);

fs.writeFileSync(
  path.join(output, "expanded.json"),
  JSON.stringify(after, null, 2)
);

console.log("Evidence saved:", output);

console.log(
  "Human review command:",
  "npm run review -- " + output + "/contract.json"
);
