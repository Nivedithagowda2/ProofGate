const { draft, freeze, load } = require("../src/author");
const { decide, evaluate } = require("../src/verify");
const { issue } = require("../src/evidence");
const { expectedValue, validateContract } = require("../src/contract");
const spec = require("../fixtures/coupon-hardening.json");
const count = spec.amounts.length;

test.each([
  [1, 1], [5, 5], [6, 5], [15, 14], [125, 113], [1000, 900],
  [9007199254740985, 8106479329266887],
  [9007199254740986, 8106479329266887],
  [Number.MAX_SAFE_INTEGER, 8106479329266892],
])("exact half-up coupon for %i", (value, total) => {
  expect(expectedValue("coupon", value)).toBe(BigInt(total));
  for (const file of ["original", "correct"]) {
    const step = require("../fixtures/" + file);
    const first = step("coupon", { value, applied: false }, true);
    expect(first).toEqual({ value: total, applied: true });
    const retry = step("coupon", first, true);
    const second = file === "correct" ? total : Number(expectedValue("coupon", total));
    expect(retry).toEqual({ value: second, applied: true });
  }
});

test("rejects the imprecise price at the schema-valid boundary", () => {
  const expected = [...spec.expected];
  expected[spec.amounts.indexOf(9007199254740986)] = 8106479329266888;
  expect(() => validateContract("coupon", { ...spec, expected })).toThrow(/8106479329266887/);
});

describe("known coupon regressions on an unapproved sample", () => {
  let report, rows;
  beforeAll(() => {
    const id = freeze(draft("coupon", spec), "Automated test only", true);
    expect(load("frozen", id).example).toBe(true);
    report = evaluate(id, {
      identity: "fixtures/evaluation/identity.js",
      shared: "fixtures/evaluation/shared.js",
      reset: "fixtures/evaluation/reset.js",
      eleven: "fixtures/evaluation/eleven.js",
      correct: "fixtures/correct.js",
    });
    rows = report.run.rows;
  }, 90000);

  test.each([
    ["identity", "reconstructed", null, { value: 810, applied: true }],
    ["shared", "interleaved", 1, { value: 1800, applied: true }],
    ["reset", "invalidAfter", 2, { value: 900, applied: false }],
    ["eleven", "retries", 10, { value: 810, applied: true }],
  ])("%s fails only %s with matching evidence in both rounds", (name, check, position, actual) => {
    const result = report.results.find(r => r.name === name);
    expect(result).toMatchObject({ weak: true, verdict: "Blocked", code: "assertion_failure" });
    expect(result.reason).toContain(name === "eleven" ? "Application 11" : check);
    expect(issue(rows[name], count)).toBeUndefined();
    expect(new Set(rows[name].filter(r => r.status === "fail").map(r => r.check))).toEqual(new Set([check]));
    const examples = rows[name].filter(r => r.index === 0 && r.check === check);
    expect(examples.map(r => r.round)).toEqual([1, 2]);
    for (const row of examples) {
      expect(row.status).toBe("fail");
      expect(position === null ? row.actual : row.actual[position]).toEqual(actual);
      expect(position === null ? row.expected : row.expected[position]).toEqual({ value: 900, applied: true });
      if (name === "eleven") {
        expect(row.actual).toHaveLength(20);
        expect(row.actual.slice(0, 10)).toEqual(row.expected.slice(0, 10));
      }
    }
  });

  test("all 17 inputs pass for the correct implementation", () => {
    expect(rows.correct).toHaveLength(17 * 9 * 2);
    expect(report.results.find(r => r.name === "correct")).toMatchObject({
      verdict: "Checks passed", diagnostics: { baseline: { code: "reproduced" } },
    });
  });

  test.each(["reconstructed", "interleaved", "invalidAfter", "retries"])(
    "missing, duplicated or unstable %s evidence cannot pass", check => {
      const target = rows.correct.find(r => r.check === check);
      for (const replacement of [[], [target, target], [{ ...target, actual: target.expected, status: "fail" }]]) {
        const changed = rows.correct.flatMap(r => r === target ? replacement : [r]);
        expect(decide(rows.original, changed, count).verdict).toBe("Inconclusive");
      }
    });

  test("an unrelated original failure cannot authorize a block", () => {
    const base = rows.original.map(r => r.check === "invalidAfter"
      ? { ...r, status: "fail", actual: [r.actual[0], r.actual[1], { value: 0, applied: false }, r.actual[3]] }
      : r);
    expect(decide(base, rows.eleven, count)).toMatchObject({
      verdict: "Inconclusive", code: "baseline_mismatch",
      diagnostics: { candidate: { code: "assertion_failure", reason: expect.stringContaining("Application 11") } },
    });
    expect(decide(rows.correct, undefined, count, {
      candidate: { code: "runtime_exception", error: "synthetic exception" },
    })).toMatchObject({
      verdict: "Inconclusive", code: "baseline_mismatch",
      diagnostics: { candidate: { code: "runtime_exception" } },
    });
  });

  test("consistent but incorrect targets or unexplained original retries invalidate a decision", () => {
    const shifted = rows.correct.map(r => r.check === "reconstructed"
      ? { ...r, expected: { value: 0, applied: true }, actual: { value: 0, applied: true } } : r);
    expect(decide(rows.original, shifted, count, {}, report.bundle)).toMatchObject({
      verdict: "Inconclusive", code: "inconsistent_execution",
    });
    const drift = rows.original.map(r => r.index === 0 && r.check === "retries"
      ? { ...r, actual: [...r.actual.slice(0, 19), { value: 0, applied: true }] } : r);
    expect(decide(drift, rows.correct, count)).toMatchObject({
      verdict: "Inconclusive", code: "baseline_mismatch",
    });
  });
});
