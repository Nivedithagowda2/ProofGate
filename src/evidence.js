const { isDeepStrictEqual } = require("node:util");
// Each source names a live reference in the probe. Copies are made from a
// detached seed. usedA and usedB refer to the first results of redemption.
function scenarios() {
  const call = (source, valid = true, op = "coupon") => ({ source, valid, op });
  const replay = valid => ["a", "a", "spread", "json"].map(s => call(s, valid));
  const unknown = op => [
    call("a", true, op), call("a", false, op), call("a"),
    call("usedA", true, op), call("usedA", false, op), call("usedA"),
  ];
  return {
    immutable: [call("a", false), call("a"), call("usedA", false), call("usedA")],
    replayValid: replay(true),
    replayInvalid: replay(false),
    unsupported_unlisted: unknown("unlisted"),
    unsupported_unknown_action: unknown("unknown_action"),
    retained: [
      call("a"), call("b", true, "unlisted"), call("usedA", false),
      call("b"), call("usedA", true, "unknown_action"), call("usedB"), call("usedA"),
    ],
  };
}

function schedule(kind, spec) {
  const checks = ["control", "weak", "first", "repeat", "retries", "independent"];
  if (kind === "coupon") checks.push("reconstructed", "invalidAfter", "interleaved");
  const config = { checks, applications: kind === "coupon" ? 20 : 10, repeats: 2 };
  if (kind === "coupon" && spec?.behavior === "coupon-preservation") {
    config.scenarios = scenarios();
    checks.push(...Object.keys(config.scenarios));
  }
  return config;
}

function neighbor(i, n, expanded) {
  return (i + 1) % (expanded && i < 17 ? Math.min(17, n) : n);
}

// Check the recorded targets against the frozen examples independently of
// the matcher. The weak target alone comes from the implementation itself.
function targets(spec, i, applications) {
  const a = { value: spec.expected[i], applied: true };
  const b = { value: spec.expected[neighbor(i, spec.amounts.length, spec.behavior)], applied: true };
  return {
    control: { value: spec.amounts[i], applied: false },
    first: a, repeat: a, independent: a, reconstructed: a,
    retries: Array(applications).fill(a), invalidAfter: [a, a, a, a],
    interleaved: [a, a, b, a, b, a, b],
  };
}

// For candidate targets, preservation is relative to each observed input.
// For the training baseline, simulate only the missing guard, never using
// observations to explain an unexpected input, flag or retained reference.
function trace(calls, a, b, actual) {
  const carts = { a, b, spread: a, json: a, usedA: a, usedB: b };
  const frames = [];
  for (const { op, source, valid } of calls) {
    const cart = carts[source];
    const used = source === "usedA" || source === "usedB";
    const before = used ? cart.first : cart.fresh;
    const result = op !== "coupon" || !valid ? before :
      used && !actual ? cart.retry : cart.first;
    frames.push({
      before, after: actual ? actual[frames.length].before : before, result,
      earlier: frames.map(frame => frame.result),
      inputs: frames.map(frame => frame.after),
    });
  }
  return frames;
}

function fields(record, names) {
  return record && typeof record === "object" && !Array.isArray(record) &&
    Object.keys(record).length === names.length && names.every(k => Object.hasOwn(record, k));
}
function scalar(value) {
  return Number.isSafeInteger(value) || (fields(value, ["$undefined"]) && value.$undefined === true);
}
function state(value) {
  return fields(value, ["value", "applied"]) && scalar(value.value) && typeof value.applied === "boolean";
}
function list(values, n, valid) {
  return Array.isArray(values) && values.length === n && Object.keys(values).length === n &&
    Array.from(values).every(valid);
}
function frame(f, k) {
  return fields(f, ["before", "after", "result", "earlier", "inputs"]) &&
    state(f.before) && state(f.after) && state(f.result) &&
    list(f.earlier, k, state) && list(f.inputs, k, state);
}

// A supplied reference can change, but all simultaneous snapshots of that
// same reference must agree. Never infer identity from equal cart values.
function coherent(calls, frames, targets) {
  const sources = new Map();
  for (const [k, { source, op, valid }] of calls.entries()) {
    const current = frames[k];
    const binding = sources.get(source);
    const previous = frames[k - 1];
    let before = targets[k].before;
    if (binding) {
      const { index, result } = binding;
      if (result) before = index === k - 1 ? previous.result : previous.earlier[index];
      else before = index === k - 1 ? previous.after : previous.inputs[index];
    }
    if (!isDeepStrictEqual(current.before, before)) return false;
    for (const [j, input] of current.inputs.entries()) {
      if (calls[j].source === source && !isDeepStrictEqual(current.after, input)) return false;
    }
    if (binding?.result && !isDeepStrictEqual(current.after, current.earlier[binding.index])) return false;
    if (!binding) sources.set(source, { index: k, result: false });
    if (op === "coupon" && valid && (source === "a" || source === "b"))
      sources.set(source === "a" ? "usedA" : "usedB", { index: k, result: true });
  }
  return true;
}

function issue(rows, count, bundle = {}) {
  const { kind = "coupon", spec } = bundle;
  const config = schedule(kind, spec);
  const { checks, applications, repeats, scenarios } = config;
  const lengths = { retries: applications, invalidAfter: 4, interleaved: 7 };
  if (!Number.isInteger(count) || count < 1 || !Array.isArray(rows) ||
      rows.length !== count * repeats * checks.length ||
      (spec && (!Array.isArray(spec.amounts) || !Array.isArray(spec.expected) ||
        spec.amounts.length !== count || spec.expected.length !== count)) ||
      (scenarios && !bundle.scenarios) ||
      Object.keys(config).some(k => Object.hasOwn(bundle, k) && !isDeepStrictEqual(bundle[k], config[k])))
    return "missing_tests";
  const pairs = new Map();
  const expected = spec?.amounts.map((_, i) => targets(spec, i, applications));
  for (const row of rows) {
    if (!fields(row, ["index", "round", "check", "status", "actual", "expected"]) ||
        !Number.isInteger(row.index) || row.index < 0 || row.index >= count ||
        !checks.includes(row.check) || !Number.isInteger(row.round) || row.round < 1 || row.round > repeats)
      return "missing_tests";
    if (row.status === "error") return "runtime_exception";
    if (!["pass", "fail"].includes(row.status) ||
        row.actual === undefined || row.expected === undefined)
      return "missing_tests";
    const length = lengths[row.check];
    if (length && [row.actual, row.expected].some(x => !Array.isArray(x) || x.length !== length))
      return "missing_tests";
    const calls = scenarios?.[row.check];
    if (calls) {
      if (![row.actual, row.expected].every(x => list(x, calls.length, frame))) return "missing_tests";
      const cart = i => ({ fresh: expected[i].control, first: expected[i].first });
      const target = trace(calls, cart(row.index), cart((row.index + 1) % count), row.actual);
      if (!isDeepStrictEqual(row.expected, target) || !coherent(calls, row.actual, target))
        return "inconsistent_execution";
    } else if (expected) {
      if (row.check === "weak") {
        if (!scalar(row.expected) || !scalar(row.actual)) return "inconsistent_execution";
      } else if (!isDeepStrictEqual(row.expected, expected[row.index][row.check]) ||
          !(length ? list(row.actual, length, state) : state(row.actual)))
        return "inconsistent_execution";
    }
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
function reproduces(rows, kind = "coupon", spec) {
  const expanded = schedule(kind, spec).scenarios;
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
    if (expanded) {
      const cart = x => ({ fresh: x.control.actual, first: x.first.actual, retry: x.repeat.actual });
      const other = examples[(i + 1) % examples.length];
      for (const [name, calls] of Object.entries(expanded))
        if (!isDeepStrictEqual(e[name].actual, trace(calls, cart(e), cart(other)))) return false;
    }
    const next = examples[neighbor(i, examples.length, expanded)];
    const b = next.first.actual, retryB = next.repeat.actual;
    return isDeepStrictEqual(e.reconstructed.actual, retryA) &&
      isDeepStrictEqual(e.invalidAfter.actual, [a, a, a, retryA]) &&
      isDeepStrictEqual(e.interleaved.actual, [a, a, b, retryA, b, retryA, retryB]);
  });
}

// The disabled training fault returns its input unchanged on every call.
// A failure anywhere in a long comparison alone cannot establish this.
function disabledChallenge(rows, bundle) {
  const { spec, scenarios } = bundle;
  function cart(i) {
    const fresh = { value: spec.amounts[i], applied: false };
    return { fresh, first: fresh, retry: fresh };
  }
  return rows.every(row => {
    const pass = ["control", "weak", "replayInvalid"].includes(row.check);
    if (row.status !== (pass ? "pass" : "fail")) return false;
    const a = cart(row.index);
    if (row.check === "weak") return row.actual === a.fresh.value;
    if (row.check === "first") return isDeepStrictEqual(row.actual, a.fresh);
    const calls = scenarios?.[row.check];
    return !calls || isDeepStrictEqual(row.actual, trace(calls, a, cart((row.index + 1) % spec.amounts.length)));
  });
}
module.exports = { schedule, issue, reproduces, disabledChallenge };
