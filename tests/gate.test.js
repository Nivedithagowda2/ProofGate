const { decide } = require("../src/verify");
const { execute, plan } = require("../src/replay");
const fs = require("node:fs");
const { draft, freeze, load } = require("../src/author");
function rows(failed = []) {
  const a = { value: 900, applied: true };
  const b = { value: 810, applied: true };
  const control = { value: 1000, applied: false };
  let price = control.value;
  const history = Array.from({ length: 20 }, () => {
    price = Number(require("../src/contract").expectedValue("coupon", price));
    return { value: price, applied: true };
  });
  const comparisons = {
    first: [a, control], control: [control, a], repeat: [a, b], weak: [900, 810],
    independent: [a, control], retries: [Array(20).fill(a), history],
    reconstructed: [a, b], invalidAfter: [[a, a, a, a], [a, a, a, b]],
    interleaved: [Array(7).fill(a), [a, a, a, b, a, b, b]],
  };
  return [1, 2].flatMap(round => Object.entries(comparisons).map(([check, [expected, wrong]]) => {
    const fail = failed.includes(check);
    return { round, check, index: 0, expected, actual: fail ? wrong : expected,
      status: fail ? "fail" : "pass" };
  }));
}
const original = rows(["weak", "repeat", "retries", "reconstructed", "invalidAfter", "interleaved"]);
test.each([
  ["repair", original, rows(), "Checks passed"],
  ["disabled", original, rows(["first", "repeat"]), "Blocked"],
  ["unrelated failure", rows(["control"]), rows(), "Inconclusive"],
  ["no reproduction", rows(), rows(), "Inconclusive"],
  ["zero tests", original, [], "Inconclusive"],
  [
    "flaky",
    original,
    rows().map((r, i) => (i ? r : { ...r, status: "fail" })),
    "Inconclusive",
  ],
  [
    "runtime exception",
    original,
    rows().map((r) => ({ ...r, status: "error" })),
    "Inconclusive",
  ],
])("%s", (label, base, result, want) =>
  expect(decide(base, result, 1).verdict).toBe(want),
);
test("draft challenge, approval and edited freeze detection", () => {
  const d = draft("coupon");
  const challenge = load("draft", d).challenge;
  expect(
    challenge.rows.disabled
      .filter((r) => r.check === "weak")
      .every((r) => r.status === "pass"),
  ).toBe(true);
  expect(
    challenge.rows.disabled.filter(
      (r) => r.check === "first" && r.status === "fail",
    ),
  ).toHaveLength(8);
  expect(() => freeze(d, "")).toThrow("Reviewer");
  const id = freeze(d, "Automated test only", true);
  const file = ".proofgate/frozen-" + id + ".json";
  expect(load("frozen", id).bundle.spec.expected[0]).toBe(900);
  const readFile = fs.readFileSync;
  const mock = jest.spyOn(fs, "readFileSync").mockImplementation((name, ...args) =>
    name === file ? "{}" : readFile(name, ...args));
  try {
    expect(() => load("frozen", id)).toThrow("digest");
  } finally {
    mock.mockRestore();
  }
  fs.unlinkSync(file);
  fs.unlinkSync(".proofgate/draft-" + d + ".json");
}, 40000);
test("invalid syntax is never counted as reproduction", () => {
  expect(
    execute(plan("coupon"), { broken: "module.exports = !" }).error,
  ).toBeTruthy();
}, 40000);
test("shop endpoint reproduces duplicate coupon", async () => {
  const server = require("../src/server").listen(0, "127.0.0.1");
  try {
    await new Promise((resolve) => server.once("listening", resolve));
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/cart",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: 1000 }),
      },
    );
    expect(await response.json()).toEqual({
      first: 900,
      applied: true,
      second: 810,
      expected: 900,
    });
  } finally {
    server.close();
  }
});
