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
function probe(step, kind, { amounts, expected }, applications, scenarios) {
  amounts.forEach((value, i) => {
    const apply = (state) => step(kind, state, true);
    const fresh = () => ({ value, applied: false });
    test(i + " control", () =>
      expect(step(kind, fresh(), false)).toEqual(fresh()),
    );
    test(i + " weak", () => {
      const first = apply(fresh());
      const initial = first.value;
      expect(apply(first).value).toBe(initial);
    });
    test(i + " first", () =>
      expect(apply(fresh())).toEqual({ value: expected[i], applied: true }),
    );
    test(i + " repeat", () =>
      expect(apply(apply(fresh()))).toEqual({
        value: expected[i],
        applied: true,
      }),
    );
    test(i + " retries", () => {
      let state = fresh();
      const history = [];
      for (let n = 1; n <= applications; n++) {
        state = apply(state);
        history.push({ ...state });
      }
      expect(history).toEqual(Array.from({ length: applications }, () => ({
        value: expected[i], applied: true,
      })));
    });
    test(i + " independent", () => {
      apply(fresh());
      expect(apply(fresh())).toEqual({ value: expected[i], applied: true });
    });
    if (kind !== "coupon") return;
    const redeemed = { value: expected[i], applied: true };
    test(i + " reconstructed", () => {
      const restored = JSON.parse(JSON.stringify(apply(fresh())));
      expect(apply(restored)).toEqual(redeemed);
    });
    test(i + " invalidAfter", () => {
      const first = apply(fresh());
      const before = { ...first };
      const invalid = step(kind, first, false);
      // Snapshot both references before a retry can repair a mutated flag.
      const history = [before, { ...first }, { ...invalid }, apply(invalid)];
      expect(history).toEqual([redeemed, redeemed, redeemed, redeemed]);
    });
    test(i + " interleaved", () => {
      // Keep the original 17th-to-first cart pair in the expanded schedule.
      const j = (i + 1) % (scenarios && i < 17 ? Math.min(17, amounts.length) : amounts.length);
      const other = { value: expected[j], applied: true };
      const a = apply(fresh());
      const history = [{ ...a }];
      const b = apply({ value: amounts[j], applied: false });
      history.push({ ...a }, { ...b });
      const retryA = apply(a);
      history.push({ ...retryA }, { ...b });
      const retryB = apply(b);
      history.push({ ...retryA }, { ...retryB });
      expect(history).toEqual([redeemed, redeemed, other, redeemed, other, redeemed, other]);
    });
    if (!scenarios) return;
    for (const [name, calls] of Object.entries(scenarios)) {
      test(i + " " + name, () => {
        const j = (i + 1) % amounts.length;
        const seed = fresh();
        const carts = {
          a: fresh(), b: { value: amounts[j], applied: false },
          spread: { ...seed }, json: JSON.parse(JSON.stringify(seed)),
        };
        const copy = state => ({ ...state });
        const inputs = [], results = [], actual = [], wanted = [];
        for (const { op, valid, source } of calls) {
          const cart = carts[source];
          const before = copy(cart);
          const result = step(op, cart, valid);
          actual.push({
            before, after: copy(cart), result: copy(result),
            earlier: results.map(copy), inputs: inputs.map(copy),
          });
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
          inputs.push(cart);
          results.push(result);
        }
        expect(actual).toEqual(wanted);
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
            "," + JSON.stringify(bundle.scenarios) +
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
      if (obs?.status !== status || Object.keys(obs).length !== 3 ||
          !Object.hasOwn(obs, "actual") || !Object.hasOwn(obs, "expected"))
        return fault(a.status === "failed" ? "runtime_exception" : "missing_tests",
          "No completed matching comparison for " + a.title);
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
