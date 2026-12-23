const { isDeepStrictEqual } = require("node:util");
const checks = ["control", "weak", "first", "repeat", "independent", "retries"];
function issue(rows, count) {
  if (!Number.isInteger(count) || count < 1 || !Array.isArray(rows) || rows.length !== count * 2 * checks.length)
    return "missing_tests";
  const pairs = new Map();
  for (const row of rows) {
    if (!row || !Number.isInteger(row.index) || row.index < 0 || row.index >= count ||
        !checks.includes(row.check) || ![1, 2].includes(row.round))
      return "missing_tests";
    if (row.status === "error") return "runtime_exception";
    if (!["pass", "fail"].includes(row.status)) return "missing_tests";
    const key = row.index + "/" + row.check;
    const previous = pairs.get(key);
    if (!previous) pairs.set(key, row);
    else if (previous.round === row.round || previous.paired) return "missing_tests";
    else if (previous.status !== row.status ||
        !isDeepStrictEqual(previous.actual, row.actual) ||
        !isDeepStrictEqual(previous.expected, row.expected))
      return "inconsistent_execution";
    else pairs.set(key, { paired: true });
  }
  if (pairs.size !== count * checks.length) return "missing_tests";
}
function reproduces(rows) {
  const failures = rows.filter(x => x.status === "fail");
  return failures.length > 0 && failures.every(x =>
    ["repeat", "weak", "retries"].includes(x.check) &&
    ["repeat", "weak", "retries"].every(check =>
      failures.some(y => x.index === y.index && x.round === y.round && y.check === check)));
}
module.exports = { issue, reproduces };
