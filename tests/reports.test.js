const fs = require("node:fs");
const { once } = require("node:events");
const { createHash } = require("node:crypto");
const app = require("../src/server");
const { createCatalog } = require("../src/reports");

const previous = { ...app.locals };
const archive = "evidence/sample/";
const legacy = JSON.parse(fs.readFileSync(archive + fs.readdirSync(archive).find(n => n.startsWith("run-"))));
const report = { ...legacy, runId: "alpha" };
let server, url, root;
const get = path => fetch(url + "/api/runs" + path);
const list = async () => (await get("/summaries")).json();
const file = i => root + "/run-" + String(i).padStart(64, "0") + ".json";
const put = (i, data) => fs.writeFileSync(file(i), typeof data === "string" ? data : JSON.stringify(data));

beforeAll(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port;
});
beforeEach(() => {
  fs.mkdirSync(".proofgate", { recursive: true });
  root = fs.mkdtempSync(".proofgate/dashboard-");
  app.locals.runDirectories = [root];
  app.locals.catalog = createCatalog();
});
afterEach(() => fs.rmSync(root, { recursive: true, force: true }));
afterAll(async () => {
  Object.assign(app.locals, previous);
  server.close();
  await once(server, "close");
});

test("lightweight list describes all nine shipped records and preserves the full array", async () => {
  app.locals.runDirectories = ["evidence/approved", "evidence/v3", "evidence/sample"];
  const { summaries } = await list();
  expect(summaries).toHaveLength(9);
  expect(Buffer.byteLength(JSON.stringify(summaries))).toBeLessThan(10000);
  expect(summaries[0]).toMatchObject({
    kind: "coupon", runId: "7b25e532-51bd-48e4-aad5-80c01f5c498e",
    review: "Reviewed", reviewer: "Niveditha", candidates: 5,
    timestamp: "2026-12-24T18:19:09.285Z", evidence: "partial",
    verdicts: { "Checks passed": 1, Blocked: 3, Inconclusive: 1 },
  });
  const all = await (await get("")).json();
  expect(all).toHaveLength(9);
  for (const [i, s] of summaries.entries()) {
    const bytes = JSON.stringify(all[i]);
    expect(s.version).toBe(createHash("sha256").update(bytes).digest("hex"));
    expect(await (await get("/" + s.key)).text()).toBe(bytes);
  }
});

test("detail and attachment carry the same selected version", async () => {
  put(1, report);
  const [s] = (await list()).summaries;
  for (const suffix of ["", "/download"]) {
    const res = await get("/" + s.key + suffix + "?version=" + s.version);
    expect(res.headers.get("x-report-version")).toBe(s.version);
    expect(res.headers.get("cache-control")).toBe("no-store");
    if (suffix) expect(res.headers.get("content-disposition")).toContain("proofgate-alpha.json");
    expect(await res.json()).toEqual(report);
  }
});

test("no matches, damaged JSON, unreadable entries and mixed collections are distinct", async () => {
  expect(await list()).toEqual({ summaries: [], diagnostics: { invalid: 0, unreadable: 0, duplicates: 0, conflicts: 0 } });
  put(1, "{");
  fs.mkdirSync(file(2));
  expect(await list()).toMatchObject({ summaries: [], diagnostics: { invalid: 1, unreadable: 1 } });
  put(3, report);
  const mixed = await list();
  expect(mixed.summaries).toHaveLength(1);
  expect(JSON.stringify(mixed)).not.toContain(root);
  expect(mixed.diagnostics).toMatchObject({ invalid: 1, unreadable: 1 });
});

test.each(["/run-missing", "/..%2Fpackage.json", "/%5Cwindows%5Cfile/download", "/run-alpha%2Fdownload"])(
  "only discovered identities are addressable via %s", async path => {
    put(1, report);
    const res = await get(path);
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Report unavailable" });
  });

test("cache hits, creation, same-size replacement, stale versions, corruption, recovery and deletion", async () => {
  put(1, report);
  const [s] = (await list()).summaries;
  await list();
  expect(app.locals.catalog.work).toMatchObject({ reads: 1, parses: 1 });
  await get("/run-alpha");
  const reads = app.locals.catalog.work.reads;
  await get("/run-alpha/download");
  expect(app.locals.catalog.work.reads).toBe(reads);
  put(2, legacy);
  expect((await list()).summaries).toHaveLength(2);
  put(3, { ...report, reviewer: "x".repeat(report.reviewer.length) });
  fs.renameSync(file(3), file(1));
  expect((await get("/run-alpha/download?version=" + s.version)).status).toBe(409);
  expect((await (await get("/run-alpha")).json()).reviewer).not.toBe(report.reviewer);
  put(1, "{");
  expect((await list()).diagnostics.invalid).toBe(1);
  const failed = app.locals.catalog.work.parses;
  await list();
  expect(app.locals.catalog.work.parses).toBe(failed);
  put(1, report);
  expect((await list()).diagnostics.invalid).toBe(0);
  fs.unlinkSync(file(1));
  expect((await get("/run-alpha")).status).toBe(404);
});

test("metadata and body budgets evict without losing records", async () => {
  app.locals.catalog = createCatalog(1, 0);
  put(1, report);
  put(2, legacy);
  await list();
  expect((await list()).summaries).toHaveLength(2);
  expect(app.locals.catalog.work.reads).toBeGreaterThan(2);
  await get("/run-alpha");
  const reads = app.locals.catalog.work.reads;
  await get("/run-alpha");
  expect(app.locals.catalog.work.reads).toBeGreaterThan(reads);
});

test("identical copies group, conflicts fail closed and unrelated evidence remains available", async () => {
  put(1, report);
  put(2, JSON.stringify(report, null, 2));
  put(3, legacy);
  expect((await list()).diagnostics.duplicates).toBe(1);
  put(2, { ...report, reviewer: "different" });
  const data = await list();
  expect(data.diagnostics.conflicts).toBe(1);
  expect(data.conflictingKeys).toEqual(["run-alpha"]);
  expect(data.summaries.map(s => s.runId)).toEqual([null]);
  expect((await get("/run-alpha")).status).toBe(409);
  expect((await get("/run-alpha/download")).status).toBe(409);
  expect(await (await get("")).json()).toEqual([legacy]);
  fs.unlinkSync(file(2));
  expect((await get("/run-alpha")).status).toBe(200);
});

test("legacy keys remain distinct for two reports of one frozen bundle", async () => {
  put(1, legacy);
  put(2, { ...legacy, run: { ...legacy.run, time: "2024-01-01T00:00:00.000Z" } });
  const { summaries } = await list();
  expect(summaries).toHaveLength(2);
  expect(summaries[0].key).not.toBe(summaries[1].key);
  for (const s of summaries) {
    expect(s.key).toBe("legacy-" + s.version);
    const body = await (await get("/" + s.key + "/download")).json();
    expect(body.id).toBe(legacy.id);
    expect(body.runId).toBeUndefined();
    expect(body.run.time).toBe(s.timestamp);
  }
});

test("reject malformed schedules, inputs, observations, IDs and candidate ambiguity", async () => {
  const bad = [
    { bundle: { ...report.bundle, harness: undefined } },
    { bundle: { ...report.bundle, spec: { ...report.bundle.spec, expected: [] } } },
    { run: { ...report.run, rows: { original: [null] } } },
    { runId: "../path" }, { runId: null },
    { results: [report.results[0], report.results[0]] },
  ];
  bad.forEach((change, i) => put(i, { ...report, runId: "r" + i, ...change }));
  expect(await list()).toMatchObject({ summaries: [], diagnostics: { invalid: bad.length } });
  expect((await get("/run-r0")).status).toBe(422);
});

test("invalid metadata sorts last and missing rows preserve stored verdicts", async () => {
  put(1, report);
  const damaged = { ...report, example: false, reviewer: null, runId: "other", run: { time: "zz-invalid", rows: {} } };
  put(2, damaged);
  const { summaries } = await list();
  expect(summaries[1]).toMatchObject({ runId: "other", review: "Unknown", timestamp: null,
    warnings: ["Invalid timestamp", "Invalid reviewer"], evidence: "partial" });
  expect(await (await get("/run-other")).json()).toEqual(damaged);
});

test("archived semver and study downloads remain independently accessible", async () => {
  const page = await (await fetch(url)).text();
  for (const name of ["semver-results.json", "study.json"]) {
    expect(page).toContain('href="' + name + '" download');
    const res = await fetch(url + "/" + name);
    expect(res.ok).toBe(true);
    expect(await res.json()).toEqual(require("../public/" + name));
  }
  expect(require("../public/semver-results.json").runs.flatMap(r => r.observations)).toHaveLength(48);
});

test("full row coverage and missing values affect availability only", async () => {
  const base = "evidence/v3/";
  const r = JSON.parse(fs.readFileSync(base + fs.readdirSync(base).find(n => n.startsWith("run-9b74"))));
  r.results = r.results.filter(t => t.name === "correct");
  put(1, r);
  const [complete] = (await list()).summaries;
  expect(complete.evidence).toBe("available");
  r.run.rows.correct.find(row => row.check === "retries").actual.pop();
  put(1, r);
  const [incomplete] = (await list()).summaries;
  expect(incomplete.evidence).toBe("partial");
  expect(incomplete.verdicts).toEqual(complete.verdicts);
});

test("another malformed copy cannot claim a usable report's ID", async () => {
  put(1, report);
  put(2, { ...report, results: [] });
  expect((await list()).diagnostics).toMatchObject({ conflicts: 1, invalid: 1 });
  expect((await get("/run-alpha/download")).status).toBe(409);
});
