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
  // Encode immediately, before spreading, coercing or serializing any return.
  // Unsupported structures fail closed. Candidate data cannot supply our tags.
  function snapshot(x, depth = 0) {
    if (x === undefined) return { $undefined: true };
    if (typeof x === "number") {
      if (Object.is(x, -0)) throw Error("Unsupported signed zero");
      return Number.isSafeInteger(x) ? x : { $number: String(x) };
    }
    if (x === null || typeof x === "boolean" || typeof x === "string") return x;
    const array = Array.isArray(x);
    if (typeof x !== "object" || depth >= 8 || require("node:util").types.isProxy(x) ||
        (!array && ![Object.prototype, null].includes(Object.getPrototypeOf(x))))
      throw Error("Unsupported return representation");
    const keys = Reflect.ownKeys(x);
    if (array && keys.length !== x.length + 1) throw Error("Unsupported array");
    const out = array ? [] : {};
    for (const key of keys) {
      if (array && key === "length") continue;
      const d = Object.getOwnPropertyDescriptor(x, key);
      if (typeof key !== "string" || key === "$undefined" || key === "$number" ||
          !d.enumerable || !Object.hasOwn(d, "value") || (array && key !== String(out.length)))
        throw Error("Unverifiable property");
      Object.defineProperty(out, key, { enumerable: true, value: snapshot(d.value, depth + 1) });
    }
    return out;
  }

  function compare(method, received, expected, actual = received, termination) {
    const key = global.expect.getState().currentTestName;
    if (observations.has(key)) {
      observations.set(key, { status: "error" });
      throw Error("Duplicate comparison for " + key);
    }
    const entry = { expected, actual };
    if (termination) entry.termination = termination;
    observations.set(key, entry);
    try {
      global.expect(received)[method](expected);
      entry.status = "pass";
    } catch (error) {
      if (error.matcherResult?.pass === false && error.matcherResult.name === method) {
        entry.status = "fail";
        throw Error("Comparison failed for " + key);
      }
      throw error;
    }
  }
  const check = actual => ({
    toBe: value => compare("toBe", actual, value),
    toEqual: value => compare("toStrictEqual", actual, value),
  });
  function recordError(code, error) {
    const key = global.expect.getState().currentTestName;
    observations.set(key, { status: "error", code });
    throw error;
  }
  check.invoke = (step, op, cart, valid) => {
    try { return step(op, cart, valid); }
    catch (error) { recordError("runtime_exception", error); }
  };
  check.snapshot = x => {
    try { return snapshot(x); }
    catch (error) { recordError("unverifiable", error); }
  };
  check.unverifiable = () => recordError("unverifiable", Error("Invalid input or retained reference"));
  check.terminal = (valid, frames, location) => compare("toBe", valid, true, frames, location);
  return check;
}
module.exports = instrument;
