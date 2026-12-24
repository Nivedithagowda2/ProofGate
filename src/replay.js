// No imports of candidate or held-out implementations in this module.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { spawnSync } = require("node:child_process");
const hash = (data) => crypto.createHash("sha256").update(data).digest("hex");
const read = (name) => fs.readFileSync(name, "utf8");
const contracts = require("../fixtures/contracts.json");
const { schedule } = require("./evidence");

function plan(kind, spec = contracts[kind]) {
  if (!Object.hasOwn(contracts, kind)) throw Error("Unsupported contract kind");
  require("./contract").validateContract(kind, spec);
  return {
    kind,
    spec,
    ...schedule(kind, spec),
    original: read("fixtures/original.js"),
    timeout: 30000,
    jest: require("jest/package.json").version,
    harness: probe.toString(),
    runner: hash(JSON.stringify(["replay.js", "instrument.js", "contract.js",
      "contract.schema.json", "evidence.js", "verify.js", "author.js"].map(file => read("src/" + file)))),
    lock: hash(read("package-lock.json")),
  };
}

// Stringified into the frozen suite. Each test starts from fresh state.
function probe(step, kind, { amounts, expected }, applications, scenarios, classic) {
  // Inspect data properties without running getters or candidate serialization.
  const state = x => x && typeof x === "object" && !Array.isArray(x) &&
    Object.keys(x).length === 2 && Object.hasOwn(x, "value") && Object.hasOwn(x, "applied") &&
    Number.isSafeInteger(x.value) && x.value >= 0 && typeof x.applied === "boolean";
  const copy = x => {
    const snapshot = expect.snapshot(x);
    if (!state(snapshot)) expect.unverifiable();
    return snapshot;
  };
  amounts.forEach((value, i) => {
    for (const [check, calls] of Object.entries({ ...classic, ...scenarios })) {
      test(i + " " + check, () => {
        const ring = check === "interleaved" && scenarios && i < 17 ? Math.min(17, amounts.length) : amounts.length;
        const j = (i + 1) % ring;
        const fresh = () => ({ value, applied: false });
        const seed = fresh();
        const carts = {
          a: fresh(), b: { value: amounts[j], applied: false }, fresh: fresh(),
          spread: { ...seed }, json: JSON.parse(JSON.stringify(seed)),
        };
        const inputs = [], results = [], actual = [], wanted = [];
        const redeemed = { value: expected[i], applied: true };
        const other = { value: expected[j], applied: true };
        for (const [k, call] of calls.entries()) {
          const { op, valid, source } = call;
          const cart = source === "restored" ? JSON.parse(JSON.stringify(copy(results[0]))) : carts[source];
          const before = copy(cart);
          const result = expect.invoke(step, op, cart, valid);
          const output = expect.snapshot(result);
          actual.push({
            before, after: copy(cart), result: output,
            earlier: results.map(copy), inputs: inputs.map(copy),
          });
          const validReturn = Boolean(state(output));
          if (!validReturn)
            return expect.terminal(validReturn, actual, { application: k + 1, ...call });

          carts["result" + k] = result;
          inputs.push(cart);
          results.push(result);
          if (!scenarios?.[check]) continue;
          const index = source === "b" || source === "usedB" ? j : i;
          const used = source === "usedA" || source === "usedB";
          const initial = { value: used ? expected[index] : amounts[index], applied: used };
          const redeem = op === kind && valid;
          wanted.push({
            before: initial, after: before,
            result: redeem ? { value: expected[index], applied: true } : initial,
            earlier: wanted.map(frame => frame.result),
            inputs: wanted.map(frame => frame.after),
          });
          if (redeem && source === "a") carts.usedA = result;
          if (redeem && source === "b") carts.usedB = result;
        }
        if (scenarios?.[check]) return expect(actual).toEqual(wanted);
        // Retain the original projections and observation times on complete traces.
        const [one, two, three, four] = actual;
        switch (check) {
          case "control": return expect(one.result).toEqual(fresh());
          case "weak": return expect(two.result.value).toBe(one.result.value);
          case "retries":
            return expect(actual.map(f => f.result)).toEqual(Array(applications).fill(redeemed));
          case "invalidAfter":
            return expect([one.result, two.after, two.result, three.result]).toEqual(Array(4).fill(redeemed));
          case "interleaved":
            return expect([one.result, two.earlier[0], two.result, three.result,
              three.earlier[1], four.earlier[2], four.result])
              .toEqual([redeemed, redeemed, other, redeemed, other, redeemed, other]);
          case "first": case "repeat": case "reconstructed": case "independent":
            return expect(actual.at(-1).result).toEqual(redeemed);
          default: throw Error("Unknown comparison");
        }
      });
    }
  });
}

function execute(bundle, sources) {
  fs.mkdirSync(".proofgate", { recursive: true });
  const dir = fs.mkdtempSync(path.resolve(".proofgate/job-"));
  try {
    const body = ["const expect = (" + require("./instrument").toString() + ")();", "const probe = " + bundle.harness + ";"];
    const keys = Object.keys(sources);
    for (const source of Object.values(sources)) {
      try {
        require("node:vm").compileFunction(source, ["exports", "require", "module", "__filename", "__dirname"]);
      } catch {
        return { ms: 0, code: "syntax_error", error: "Cannot parse CommonJS source" };
      }
    }
    keys.forEach((key, i) => {
      fs.writeFileSync(path.join(dir, i + ".cjs"), sources[key]);
      for (let r = 0; r < bundle.repeats; r++)
        body.push(
          'describe("' +
            i +
            "-" +
            r +
            '",()=>{jest.resetModules();probe(require("./' +
            i +
            '.cjs"),' +
            JSON.stringify(bundle.kind) +
            "," +
            JSON.stringify(bundle.spec) +
            "," + bundle.applications +
            "," + JSON.stringify(bundle.scenarios) + "," + JSON.stringify(bundle.classic) +
            ")});",
        );
    });
    fs.writeFileSync(path.join(dir, "suite.test.js"), body.join("\n"));
    const args = [
      require.resolve("jest/bin/jest"),
      "--config",
      JSON.stringify({ rootDir: dir, transform: {}, testEnvironment: "node" }),
      "--no-cache",
      "--runInBand",
      "--json",
      "--outputFile=" + path.join(dir, "out.json"),
      "--runTestsByPath",
      path.join(dir, "suite.test.js"),
    ];
    const start = Date.now();
    const p = spawnSync(process.execPath, args, {
      timeout: bundle.timeout,
      encoding: "utf8",
      maxBuffer: 8000000,
    });
    const meta = {
      time: new Date().toISOString(),
      ms: Date.now() - start,
      node: process.version,
      exit: p.status,
      command:
        "jest --runInBand --no-cache --json --runTestsByPath suite.test.js",
    };
    const fault = (code, error) => ({ ...meta, code, error });
    if (p.error?.code === "ETIMEDOUT")
      return fault("timeout", "Jest exceeded " + bundle.timeout + " ms");
    if (p.error || ![0, 1].includes(p.status))
      return fault("execution_error", "Jest process failed " + (p.error?.code || p.signal || p.status));
    let data, observations;
    try {
      data = JSON.parse(read(path.join(dir, "out.json")));
      if (data?.numRuntimeErrorTestSuites)
        return fault("runtime_exception", "Suite failed during setup or teardown");
      observations = JSON.parse(read(path.join(dir, "observations.json")));
    } catch {
      return fault("missing_tests", "Missing or invalid execution evidence");
    }
    const assertions = data?.testResults?.[0]?.assertionResults;
    if (data?.testResults?.length !== 1 || !Array.isArray(assertions) ||
        assertions.length !== keys.length * bundle.repeats * bundle.spec.amounts.length * bundle.checks.length ||
        !observations || Array.isArray(observations) || Object.keys(observations).length > assertions.length)
      return fault("missing_tests", "Unexpected test count");
    const rows = Object.fromEntries(keys.map(k => [k, []]));
    const seen = new Set();
    for (const a of assertions) {
      const group = /^(0|[1-9]\d*)-(0|[1-9]\d*)$/.exec(a?.ancestorTitles?.[0]);
      const title = /^(0|[1-9]\d*) (\w+)$/.exec(a?.title);
      if (!group || !title || a.ancestorTitles.length !== 1 ||
          Number(group[2]) >= bundle.repeats || Number(title[1]) >= bundle.spec.amounts.length ||
          !bundle.checks.includes(title[2]) ||
          !keys[group[1]] || !["passed", "failed"].includes(a.status))
        return fault("missing_tests", "Unrecognized or skipped test");
      const key = group[0] + " " + a.title;
      if (seen.has(key) || a.fullName !== key)
        return fault("missing_tests", "Duplicate or inconsistent test title");
      seen.add(key);
      const obs = observations[key];
      const status = a.status === "passed" ? "pass" : "fail";
      if (status === "fail" && obs?.status === "error" &&
          ["runtime_exception", "unverifiable"].includes(obs.code))
        return fault(obs.code, "No completed comparison for " + key);
      if (obs?.status !== status || Object.keys(obs).length !== (Object.hasOwn(obs, "termination") ? 4 : 3) ||
          !Object.hasOwn(obs, "actual") || !Object.hasOwn(obs, "expected"))
        return fault("missing_tests", "No completed matching comparison for " + key);
      rows[keys[group[1]]].push({
        round: Number(group[2]) + 1, index: Number(title[1]), check: title[2], ...obs,
      });
    }
    const failed = assertions.some(a => a.status === "failed");
    if (p.status !== Number(failed) || data.success !== !failed)
      return fault("execution_error", "Jest exit disagrees with assertions");
    return { ...meta, rows };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
module.exports = { hash, read, plan, execute, contracts };
