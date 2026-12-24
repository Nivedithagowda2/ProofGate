const { plan, execute } = require("../src/replay");
const { decide } = require("../src/verify");
const { issue } = require("../src/evidence");
const { retry, samples } = require("./synthetic-returns");
const full = require("../fixtures/coupon-generalization.json");
const b = plan("coupon", { ...full, amounts: [1000, full.amounts[16]], expected: [900, full.expected[16]] });
const count = b.spec.amounts.length;
let base, rows;
const result = (candidate, jobs = {}, original = base) => decide(original, candidate, count, jobs, b);
const find = (source, check, index = 0) => rows[source].find(r => r.index === index && r.check === check);
const copy = x => JSON.parse(JSON.stringify(x));

beforeAll(() => {
  const { exception, ...cases } = samples;
  const job = execute(b, {
    original: b.original, ...cases,
    noTotal: retry("return {applied}"),
    extra: retry("return {value, applied, other:0}"),
    fraction: retry("return {value:1.25, applied}"),
    minusInfinity: retry("return {value:-Infinity, applied}"),
    array: retry("return [value,applied]"),
    absent: retry("return undefined"),
    wrongBoolean: retry("return {value, applied:false}"),
    invalidFirst: "module.exports = () => null",
  });
  expect(job.error).toBeUndefined();
  rows = job.rows;
  base = rows.original;
}, 60000);

test.each([
  ["primitive", 900], ["missing", {value:900}], ["noTotal", {applied:true}],
  ["extra", {value:900, applied:true, other:0}], ["nullState", null],
  ["array", [900, true]], ["absent", {$undefined:true}],
  ["nan", {value:{$number:"NaN"}, applied:true}],
  ["infinity", {value:{$number:"Infinity"}, applied:true}],
  ["minusInfinity", {value:{$number:"-Infinity"}, applied:true}],
  ["unsafe", {value:{$number:"9007199254740992"}, applied:true}],
  ["fraction", {value:{$number:"1.25"}, applied:true}],
  ["negative", {value:-1, applied:true}], ["flag", {value:900, applied:1}],
])("%s stops before the next dependent call and survives a JSON round trip", (name, output) => {
  const candidate = copy(rows[name]);
  expect(candidate).toHaveLength(60);
  expect(result(candidate)).toMatchObject({
    verdict:"Blocked", code:"assertion_failure", category:"behavior",
    reason:expect.stringMatching(/Invalid return.*round 1, application 2.*coupon.*900/),
  });
  for (const r of candidate.filter(x => x.check === "retries" && !x.index)) {
    expect(r.termination).toEqual({application:2, op:"coupon", source:"result0", valid:true});
    expect(r.actual).toHaveLength(2);
    expect(r.actual[1].before).toEqual({value:900, applied:true});
    expect(r.actual[1].result).toStrictEqual(output);
  }
});

test("invalid first calls include the real operation and request flag for every check", () => {
  expect(result(rows.invalidFirst).verdict).toBe("Blocked");
  for (const r of rows.invalidFirst) {
    expect(r.actual).toHaveLength(1);
    expect(r.termination).toEqual({application:1, ...(b.scenarios[r.check] || b.classic[r.check])[0]});
  }
});

test("a Boolean with the wrong meaning remains an ordinary comparison failure", () => {
  expect(find("wrongBoolean", "repeat")).toMatchObject({actual:{applied:false}, status:"fail"});
  expect(find("wrongBoolean", "repeat").termination).toBeUndefined();
  expect(result(rows.wrongBoolean).verdict).toBe("Blocked");
});

test("price increases remain observable, including overflow late in a retry history", () => {
  expect(find("increase", "retries").actual.map(s => s.value)).toEqual(Array.from({length:20}, (_, k) => 900 + k));
  expect(result(rows.increase)).toMatchObject({verdict:"Blocked", reason:expect.stringContaining("increased")});
  const r = find("overflow", "retries", 1);
  expect(r.termination.application).toBe(11);
  expect(r.actual.at(-1).result.value.$number).toBe(String(full.expected[16] + 1e15));
  expect(result(rows.overflow).verdict).toBe("Blocked");
});

test("an independently computed alternative with frozen results passes", () => {
  expect(result(rows.alternative)).toMatchObject({verdict:"Checks passed", code:"passed"});
});

function change(source, edit, check = "retries", round = 0) {
  return copy(rows[source]).map(r => {
    if (!r.index && r.check === check && (!round || r.round === round)) edit(r);
    return r;
  });
}
test.each([
  ["missing marker", r => delete r.termination],
  ["wrong operation", r => r.termination.op = "other"],
  ["wrong source", r => r.termination.source = "a"],
  ["wrong validity", r => r.termination.valid = false],
  ["off by one", r => r.termination.application++],
  ["extra key", r => r.termination.extra = true],
  ["wrong target", r => r.expected = false],
  ["wrong status", r => r.status = "pass"],
  ["missing output", r => delete r.actual[1].result],
  ["truncated", r => r.actual.shift()],
  ["continued", r => r.actual.push(r.actual[0])],
  ["wrong seed", r => r.actual[0].before.value++],
  ["broken link", r => r.actual[1].before.value++],
  ["wrong reference", r => r.actual[1].earlier[0].value++],
  ["missing snapshots", r => r.actual[1].inputs = []],
  ["valid terminal", r => r.actual[1].result = r.actual[0].result],
  ["earlier invalid output", r => r.actual[0].result = false],
  ["ambiguous tag", r => r.actual[1].result.value.extra = 0],
  ["unknown tag value", r => r.actual[1].result.value.$number = "invalid"],
  ["tagged valid number", r => r.actual[1].result.value.$number = "900"],
  ["raw nonfinite", r => r.actual[1].result.value = NaN],
])("matching corruption in both rounds cannot authorize a verdict (%s)", (_, edit) => {
  const candidate = change("nan", edit);
  expect(issue(candidate, count, b)).toBeTruthy();
  expect(result(candidate).verdict).toBe("Inconclusive");
});

test("missing observations, malformed ordinary records and unstable prefixes fail closed", () => {
  for (const candidate of [
    rows.nan.slice(1), rows.alternative.slice(1),
    change("alternative", r => { r.actual[0].value = -1; r.status = "fail"; }),
    change("alternative", r => { r.actual = null; r.status = "fail"; }, "first"),
    change("nan", r => r.actual[1].result.value.$number = "Infinity", "retries", 2),
    change("nan", r => r.actual[1].result = null, "retained", 1),
    change("nan", r => {
      delete r.termination;
      Object.assign(r, find("alternative", "retries"), {round:2});
    }, "retries", 2),
  ]) expect(result(candidate).verdict).toBe("Inconclusive");
});

test.each([
  ["runtime_exception", samples.exception],
  ["runtime_exception", 'module.exports = (op, x, valid) => { if (valid) return null; throw Error("bad control") }'],
  ["unverifiable", retry("return {$number:'NaN'}")],
  ["unverifiable", retry("return {get value(){return 900}, applied}")],
  ["timeout", samples.alternative, 1],
])("real job failure %s takes precedence over other outcomes", (code, source, timeout = b.timeout) => {
  const job = execute({...b, timeout}, {candidate:source});
  expect(job.code).toBe(code);
  for (const evidence of [rows.nan, rows.alternative, job.rows?.candidate])
    expect(result(evidence, {candidate:job})).toMatchObject({verdict:"Inconclusive", category:"execution", code});
}, 40000);

test("execution metadata and unrelated originals cannot masquerade as comparisons", () => {
  expect(result(rows.nan, {candidate:{exit:0}}).verdict).toBe("Inconclusive");
  expect(result(rows.alternative, {candidate:{exit:1}}).verdict).toBe("Inconclusive");
  for (const code of ["assertion_failure", "passed", "execution_error", "missing_tests"])
    expect(result(rows.nan, {candidate:{code, error:"runner failed"}}).verdict).toBe("Inconclusive");
  for (const original of [rows.nan, rows.alternative, undefined, base.slice(1)]) {
    const decision = decide(original, rows.nan, count, {}, b);
    expect(decision).toMatchObject({verdict:"Inconclusive", diagnostics:{candidate:{category:"behavior"}}});
  }
});

test("a stock underflow must follow the exact missing-guard history", () => {
  const stock = plan("stock");
  const job = execute(stock, {original:stock.original, alternative:require("../src/replay").read("fixtures/correct.js")});
  const {original, alternative} = job.rows;
  const verdict = source => decide(source, alternative, stock.spec.amounts.length, {}, stock);
  expect(verdict(original).verdict).toBe("Checks passed");
  const drift = copy(original);
  const stopped = drift.filter(r => r.termination && r.index === 2);
  expect(stopped.map(r => r.actual.map(f => f.result.value))).toEqual([[3,1,-1], [3,1,-1]]);
  for (const r of stopped) r.actual.at(-1).result.value = -2;
  expect(verdict(drift)).toMatchObject({verdict:"Inconclusive", code:"baseline_mismatch"});
}, 40000);

test("a saved invalid return has a readable location and no invented weak result", () => {
  const {draft, freeze} = require("../src/author");
  const {evaluate} = require("../src/verify");
  const fs = require("node:fs");
  const id = freeze(draft("coupon", b.spec), "Automated test only", true);
  const dir = fs.mkdtempSync(".proofgate/synthetic-");
  const file = dir + "/return.js";
  try {
    fs.writeFileSync(file, samples.nan, {flag:"wx"});
    const report = evaluate(id, {sample:file});
    expect(report.results[0]).toMatchObject({verdict:"Blocked", weak:null, category:"behavior"});
    expect(report.run.differences.sample["2/0/retries"]).toMatch(/round 2, application 2.*900.*NaN/);
    expect(report.run.jobs.sample.error).toBeUndefined();
  } finally {
    fs.unlinkSync(file);
    fs.rmdirSync(dir);
  }
}, 60000);
