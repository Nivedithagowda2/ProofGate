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
      const entry = JSON.parse(JSON.stringify({ expected, actual }, (_, value) =>
        typeof value === "undefined" || typeof value === "bigint" ||
        (typeof value === "number" && !Number.isFinite(value))
          ? String(value) : value));
      observations.set(key, entry);
      try {
        global.expect(actual)[method](expected);
        entry.status = "pass";
      } catch (error) {
        if (error.matcherResult?.pass === false && error.matcherResult.name === method)
          entry.status = "fail";
        throw error;
      }
    }
    return {
      toBe: (value) => compare("toBe", value),
      toEqual: (value) => compare("toEqual", value),
    };
  };
}
module.exports = instrument;
