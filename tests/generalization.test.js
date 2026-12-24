const { draft, freeze, load } = require("../src/author");
const { execute, plan, read } = require("../src/replay");
const { decide } = require("../src/verify");
const { issue } = require("../src/evidence");
const spec = require("../fixtures/coupon-generalization.json");
const previous = require("../fixtures/coupon-hardening.json");
const count = spec.amounts.length;

test("the 20 exact totals preserve the 17 examples and bracket both ties", () => {
  expect(spec.amounts).toEqual([...previous.amounts, 0, 4, 9007199254740984]);
  expect(spec.expected).toEqual([...previous.expected, 0, 4, 8106479329266886]);
  for (const [i, x] of spec.amounts.entries()) {
    const numerator = BigInt(x) * 9n;
    const rounded = numerator / 10n + BigInt(numerator % 10n >= 5n);
    expect(BigInt(spec.expected[i])).toBe(rounded);
  }
  expect(plan("coupon", previous).checks).toHaveLength(9);
  expect(() => plan("shipping", spec)).toThrow(/coupon/i);
});

test.each(["original", "correct"])("%s preserves unsupported calls and handles all five operations", name => {
  const step = require("../fixtures/" + name);
  for (const applied of [false, true]) {
    const cart = Object.freeze({ value: 125, applied });
    for (const op of ["unlisted", "unknown_action", "toString", "__proto__", "somethingElse"])
      for (const valid of [true, false])
        expect(step(op, cart, valid)).toStrictEqual(cart);
  }
  for (const [op, value] of Object.entries({ coupon: 113, voucher: 75, shipping: 185, points: 150, stock: 123 }))
    expect(step(op, { value: 125, applied: false }, true)).toStrictEqual({ value, applied: true });
  expect(step("coupon", { value: 0, applied: false }, true)).toStrictEqual({ value: 0, applied: true });
});

test("non-coupon replay retains six checks and ten uses", () => {
  const b = plan("points");
  const { rows } = execute(b, { original: b.original, disabled: read("fixtures/disabled.js") });
  expect(rows.original).toHaveLength(4 * 6 * 2);
  expect(rows.original.find(x => x.check === "retries").actual).toHaveLength(10);
  expect(decide(rows.original, rows.disabled, 4, {}, b)).toMatchObject({ verdict: "Blocked" });
}, 40000);

describe("expanded sample replay", () => {
  let b, base, rows;
  const verdict = (candidate, original = base) => decide(original, candidate, count, {}, b);
  const find = (source, check, index = 0) => rows[source].find(x => x.index === index && x.check === check);

  beforeAll(() => {
    const id = freeze(draft("coupon", spec), "Automated test only", true);
    const frozen = load("frozen", id);
    expect(frozen.example).toBe(true);
    b = frozen.bundle;
    base = load("draft", frozen.draftId).challenge.rows.original;
    // Unit regressions enter the runner only after the unapproved sample freezes.
    const correct = read("fixtures/correct.js");
    const wrap = body => correct + "\nconst good = module.exports; let last; const seen = new WeakSet();" +
      "module.exports = (op, input, valid) => { const out = good(op, input, valid);" + body + "};";
    const job = execute(b, {
      correct,
      mutate: wrap("return Object.assign(input, out)"),
      replay: wrap("if (seen.has(input) && !input.applied) return input; if (valid) seen.add(input); return out"),
      copy: wrap("const wrong = last === input.value && !seen.has(input); last = seen.has(input) && !input.applied && valid ? input.value : null; seen.add(input); return wrong ? input : out"),
      invalid: wrap("if (!valid && seen.has(input)) return {...input, applied:true}; if (!valid) seen.add(input); return out"),
      unsupported: wrap("return op === 'unlisted' ? {value:undefined, applied:true} : out"),
      delayed: wrap("if (last && op === 'unlisted' && !input.applied) last.applied = false; last = out; return out"),
    });
    expect(job.error).toBeUndefined();
    rows = job.rows;
  }, 90000);

  test("all checks run twice, including fixed points, original pair and full ring", () => {
    expect(b.checks).toHaveLength(15);
    for (const source of [base, rows.correct]) {
      expect(source).toHaveLength(600);
      for (const round of [1, 2])
        expect(source.filter(x => x.round === round)).toHaveLength(300);
    }
    expect(verdict(rows.correct)).toMatchObject({ verdict: "Checks passed" });
    const zero = { value: 0, applied: true };
    expect(find("correct", "retries", 17).actual).toEqual(Array(20).fill(zero));
    expect(find("correct", "interleaved", 16).actual[2].value).toBe(900);
    expect(find("correct", "retained", 16).actual[3].result).toEqual(zero);
    expect(find("correct", "replayValid").actual.map(f => f.result.value)).toEqual([900,900,900,900]);
    expect(find("correct", "replayInvalid").actual.map(f => f.result.value)).toEqual([1000,1000,1000,1000]);
    expect(base.find(x => x.index === 0 && x.check === "retries").actual.slice(0,3).map(x=>x.value))
      .toEqual([900, 810, 729]);
  });

  test.each([
    ["mutate", "immutable", "Input mutation"],
    ["replay", "replayValid", "Inconsistent replay"],
    ["copy", "replayValid", "Inconsistent replay"],
    ["invalid", "replayInvalid", "Inconsistent replay"],
    ["unsupported", "unsupported_unlisted", "Unsupported operation"],
    ["delayed", "retained", "Earlier returned state changed"],
  ])("%s is a reproducible behavioral failure", (name, check, explanation) => {
    expect(find(name, check).status).toBe("fail");
    expect(verdict(rows[name])).toMatchObject({
      verdict: "Blocked", code: "assertion_failure", reason: expect.stringContaining(explanation),
    });
    if (name === "unsupported")
      expect(find(name, check).actual[0].result.value).toEqual({ $undefined: true });
    if (name === "copy")
      expect(find(name, check).actual.map(f => f.result.value)).toEqual([900, 900, 1000, 900]);
  });

  test("missing, duplicate, skipped and malformed observations are inconclusive", () => {
    const target = find("correct", "retained");
    for (const change of [
      () => undefined, () => rows.correct[0], r => ({...r, index: count}),
      r => ({...r, round: 3}), r => ({...r, check: "unknown"}), r => ({...r, status: "skipped"}),
      r => ({...r, status: "fail"}), r => ({...r, extra: true}),
      r => ({...r, actual: r.actual.slice(1)}),
      r => ({...r, actual: r.actual.map(f => ({...f, earlier: []}))}),
      r => ({...r, actual: r.actual.map(f => ({...f, result: {value: null, applied: true}}))}),
    ]) {
      const changed = rows.correct.map(r => r === target ? change(r) : r).filter(Boolean);
      expect(issue(changed, count, b)).toBeTruthy();
      expect(verdict(changed).verdict).toBe("Inconclusive");
    }
  });

  test("consistent fabricated targets and unrelated original corruption cannot authorize a verdict", () => {
    const change = (source, field) => source.map(r => {
      if (r.index || r.check !== "unsupported_unknown_action") return r;
      const frames = JSON.parse(JSON.stringify(r[field]));
      frames[0].result.applied = true;
      return { ...r, [field]: frames, status: "fail" };
    });
    expect(verdict(change(rows.correct, "expected"))).toMatchObject({
      verdict: "Inconclusive", code: "inconsistent_execution",
    });
    expect(verdict(rows.mutate, change(base, "actual"))).toMatchObject({
      verdict: "Inconclusive", code: "baseline_mismatch",
      diagnostics: { candidate: { code: "assertion_failure" } },
    });
  });

  test("two matching rounds cannot legitimize impossible reference histories", () => {
    const impossible = rows.correct.map(r => {
      if (r.index || r.check !== "replayValid") return r;
      const actual = JSON.parse(JSON.stringify(r.actual));
      actual[1].inputs[0].applied = true; // Same object as frame 1's unchanged input.
      return { ...r, actual, status: "fail" };
    });
    expect(verdict(impossible)).toMatchObject({ verdict: "Inconclusive", code: "inconsistent_execution" });
  });
});
