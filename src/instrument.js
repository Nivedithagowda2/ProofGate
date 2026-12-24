// Installed only inside the generated Jest suite. Candidate exceptions occur
// before this matcher wrapper and cannot be inferred from their message.
function instrument() {
  const observations = new Map();
  afterAll(() => {
    require("node:fs").writeFileSync(
      __dirname + "/observations.json",
      JSON.stringify(Object.fromEntries(observations)),
    );
  });
  return (actual) => {
    function compare(method, expected) {
      const key = global.expect.getState().currentTestName;
      // One complete comparison per test. Never replace a prior observation.
      if (observations.has(key)) {
        observations.set(key, { status: "error" });
        throw Error("Duplicate comparison for " + key);
      }
      // Reserve one tag for an explicitly undefined scalar. Never let JSON
      // drop it, coerce it to null or confuse it with a candidate string.
      const entry = JSON.parse(JSON.stringify({ expected, actual }, (_, value) => {
        if (value === undefined) return { $undefined: true };
        if (typeof value === "bigint" || typeof value === "function" ||
            typeof value === "symbol" || (value && Object.hasOwn(value, "$undefined")) ||
            (typeof value === "number" && (!Number.isFinite(value) || Object.is(value, -0))))
          throw Error("Cannot record comparison losslessly");
        return value;
      }));
      observations.set(key, entry);
      try {
        global.expect(actual)[method](expected);
        entry.status = "pass";
      } catch (error) {
        if (error.matcherResult?.pass === false && error.matcherResult.name === method) {
          entry.status = "fail";
          // Large histories are already recorded. Keep Jest's stderr bounded.
          throw Error("Comparison failed for " + key);
        }
        throw error;
      }
    }
    return {
      toBe: (value) => compare("toBe", value),
      toEqual: (value) => compare("toStrictEqual", value),
    };
  };
}
module.exports = instrument;
