const { plan, contracts, execute, read } = require("../src/replay");
const { issue } = require("../src/evidence");
const { decide } = require("../src/verify");
const { validateContract } = require("../src/contract");

test.each(Object.keys(contracts))("%s has an independent numerical oracle", kind => {
  const spec = contracts[kind];
  expect(() => validateContract(kind, spec)).not.toThrow();
  const expected = [...spec.expected];
  expected[0]++;
  expect(() => validateContract(kind, { ...spec, expected })).toThrow(/expected/);
});

test.each([
  { rule: "  " }, { report: 2 }, { script: "extra" }, { rule: {} },
  { amounts: [2, 2] }, { amounts: [-1, 2] }, { amounts: [1, "2"] },
  { amounts: [1, 2.5] }, { amounts: [1, 2 ** 53] }, { expected: [1] },
  { expected: [900, 1800, 675, 112] },
])("rejects malformed contract %j", change => {
  expect(() => plan("coupon", { ...contracts.coupon, ...change })).toThrow();
});

test("equal voucher results are valid, insufficient inventory is outside the rule", () => {
  const inputs = { amounts: [1, 2], expected: [0, 0] };
  expect(() => plan("voucher", { ...contracts.voucher, ...inputs })).not.toThrow();
  expect(() => plan("stock", { ...contracts.stock, ...inputs })).toThrow(/Stock/);
});

test("does not accept fabricated rounds or unstable failing outputs", () => {
  const rows = [1, 2].flatMap(round =>
    ["first", "repeat", "control", "weak", "independent", "retries", "reconstructed", "invalidAfter", "interleaved"].map(check => {
      const length = { retries: 20, invalidAfter: 4, interleaved: 7 }[check];
      return { check, round, index: 0, status: "fail",
        actual: length ? Array(length).fill(1) : 1,
        expected: length ? Array(length).fill(0) : 0 };
    }));
  expect(issue(rows, 1)).toBeUndefined();
  rows[0].round = 3;
  expect(issue(rows, 1)).toBe("missing_tests");
  rows[0].round = 1;
  rows[0].actual = 2;
  expect(issue(rows, 1)).toBe("inconsistent_execution");
});

test.each([
  ["syntax_error", "module.exports = !", 30000],
  ["runtime_exception", 'module.exports = () => { throw Error("expect(received).toBe(expected)") }', 30000],
  ["runtime_exception", 'throw Error("cannot load")', 30000],
  ["timeout", "module.exports = () => {}", 1],
])("%s cannot reproduce the bug", (code, source, timeout) => {
  const job = execute({ ...plan("coupon"), timeout }, { original: source });
  expect(job.code).toBe(code);
  expect(decide(undefined, [], 4, { original: job })).toMatchObject({
    verdict: "Inconclusive", code,
  });
}, 40000);

test("records comparison values for both rounds", () => {
  const job = execute(plan("coupon"), { training: read("fixtures/disabled.js") });
  const rows = job.rows.training.filter(r => r.index === 0 && r.check === "first");
  expect(rows).toHaveLength(2);
  for (const row of rows) expect(row).toMatchObject({
    status: "fail", actual: { value: 1000, applied: false },
    expected: { value: 900, applied: true },
  });
}, 40000);

test("dashboard serves legacy samples and handles bad JSON", async () => {
  const app = require("../src/server");
  const previous = app.locals.runDirectories;
  // Keep this HTTP test independent of the developer's large, private replay history.
  app.locals.runDirectories = ["evidence/sample"];
  const server = app.listen(0, "127.0.0.1");
  try {
    await new Promise(resolve => server.once("listening", resolve));
    const url = "http://127.0.0.1:" + server.address().port;
    const html = await (await fetch(url)).text();
    expect(html).toContain("t.filename");
    const runs = await (await fetch(url + "/api/runs")).json();
    expect(runs.some(r => r.example && !r.runId)).toBe(true);
    const bad = await fetch(url + "/api/cart", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: "{",
    });
    expect(bad.status).toBe(400);
    expect(await bad.json()).toEqual({ error: "Request could not be processed" });
  } finally {
    app.locals.runDirectories = previous;
    await new Promise(resolve => server.close(resolve));
  }
});
