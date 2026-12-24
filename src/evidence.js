const { isDeepStrictEqual } = require("node:util");
function schedule(kind) {
  const checks = ["control", "weak", "first", "repeat", "retries", "independent"];
  if (kind === "coupon") checks.push("reconstructed", "invalidAfter", "interleaved");
  return { checks, applications: kind === "coupon" ? 20 : 10 };
}

// Check the recorded targets against the frozen examples independently of
// the matcher. The weak target alone comes from the implementation itself.
function targets(spec, i, applications) {
  const a = { value: spec.expected[i], applied: true };
  const b = { value: spec.expected[(i + 1) % spec.amounts.length], applied: true };
  return {
    control: { value: spec.amounts[i], applied: false },
    first: a, repeat: a, independent: a, reconstructed: a,
    retries: Array(applications).fill(a), invalidAfter: [a, a, a, a],
    interleaved: [a, a, b, a, b, a, b],
  };
}

function issue(rows, count, { kind = "coupon", spec } = {}) {
  const { checks, applications } = schedule(kind);
  const lengths = { retries: applications, invalidAfter: 4, interleaved: 7 };
  if (!Number.isInteger(count) || count < 1 || !Array.isArray(rows) || rows.length !== count * 2 * checks.length)
    return "missing_tests";
  const pairs = new Map();
  const expected = spec?.amounts.map((_, i) => targets(spec, i, applications));
  for (const row of rows) {
    if (!row || !Number.isInteger(row.index) || row.index < 0 || row.index >= count ||
        !checks.includes(row.check) || ![1, 2].includes(row.round))
      return "missing_tests";
    if (row.status === "error") return "runtime_exception";
    if (!["pass", "fail"].includes(row.status) ||
        row.actual === undefined || row.expected === undefined)
      return "missing_tests";
    if (expected && row.check !== "weak" && !isDeepStrictEqual(row.expected, expected[row.index]?.[row.check]))
      return "inconsistent_execution";
    const length = lengths[row.check];
    if (length && [row.actual, row.expected].some(x => !Array.isArray(x) || x.length !== length))
      return "missing_tests";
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
  if (rows.some(r => (r.status === "pass") !== isDeepStrictEqual(r.actual, r.expected)))
    return "inconsistent_execution";
}

// Called only after issue() establishes two complete, identical rounds.
// A replay of the training defect can change a cart only on a valid retry.
function reproduces(rows, kind = "coupon") {
  const examples = [];
  for (const row of rows) {
    if (row.round === 1) (examples[row.index] ??= {})[row.check] = row;
  }
  return examples.some(e => e.repeat.status === "fail") && examples.every((e, i) => {
    if ([e.first, e.control, e.independent].some(x => x.status !== "pass") ||
        e.weak.status !== e.repeat.status || e.retries.status !== e.repeat.status)
      return false;
    const a = e.first.actual, retryA = e.repeat.actual;
    if (!a || !retryA || !isDeepStrictEqual(e.retries.actual.slice(0, 2), [a, retryA]) ||
        !isDeepStrictEqual(e.weak.actual, retryA.value) ||
        !isDeepStrictEqual(e.weak.expected, a.value)) return false;
    if (kind !== "coupon") return true;
    // Verify that every step, including later repeats, is explained by
    // the deliberate missing guard rather than an unrelated price change.
    const { expectedValue } = require("./contract");
    let value = e.control.actual?.value;
    if (!Number.isSafeInteger(value) || value < 0) return false;
    for (const state of e.retries.actual) {
      value = Number(expectedValue("coupon", value));
      if (!isDeepStrictEqual(state, { value, applied: true })) return false;
    }
    const next = examples[(i + 1) % examples.length];
    const b = next.first.actual, retryB = next.repeat.actual;
    return isDeepStrictEqual(e.reconstructed.actual, retryA) &&
      isDeepStrictEqual(e.invalidAfter.actual, [a, a, a, retryA]) &&
      isDeepStrictEqual(e.interleaved.actual, [a, a, b, retryA, b, retryA, retryB]);
  });
}
module.exports = { schedule, issue, reproduces };
