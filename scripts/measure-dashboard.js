// Run from the repository root. Send JSON to stdout or an unused output file.
const { fork } = require("node:child_process");
const { once } = require("node:events");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const { createHash } = require("node:crypto");
const roots = ["evidence/approved", "evidence/v3", "evidence/sample"];
const prefixes = ["d6ac7c45", "9b74bef1", "1395c2c6", "04ef7e7f", "072af505",
  "fc75dec9", "d3dda94c", "924f3ba5", "20ca7a66"];
const warmups = 3, samples = 15;

async function serve() {
  const app = require("../src/server");
  const { createCatalog } = require("../src/reports");
  app.locals.runDirectories = roots;
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  process.on("message", command => {
    if (command === "reset") app.locals.catalog = createCatalog();
    process.send({ work: app.locals.catalog.work, memory: process.memoryUsage() });
  });
  process.on("disconnect", () => server.close());
  process.send(server.address().port);
}

function request(port, path) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const start = performance.now();
    http.get({ host: "127.0.0.1", port, path, agent: false, headers: { "Accept-Encoding": "identity" } }, res => {
      res.on("data", chunk => chunks.push(chunk));
      res.on("error", reject);
      res.on("end", () => {
        const ms = performance.now() - start;
        if (res.statusCode !== 200 || res.headers["content-encoding"]) return reject(Error("Unexpected HTTP response"));
        const body = Buffer.concat(chunks);
        resolve({ ms, bytes: body.length, body });
      });
    }).on("error", reject);
  });
}

function stats(rows, name) {
  const elapsed = rows.slice(warmups).map(row => row[name].ms).sort((a,b) => a-b);
  return { bytes: rows[0][name].bytes, medianMs: elapsed[7], p95Ms: elapsed[Math.ceil(samples * .95) - 1] };
}

async function measure() {
  const child = fork(__filename, ["--server"]);
  const snapshot = async command => {
    const reply = once(child, "message");
    child.send(command);
    return (await reply)[0];
  };
  const result = {
    capturedAt: new Date().toISOString(), node: process.version, platform: process.platform, arch: process.arch,
    warmups, samples, roots, prefixes,
    method: "Dedicated server, fresh identity-encoded IPv4 loopback sockets. HTTP GET to body end. Combined sums two sequential transfers, excluding client parsing and IPC. Nearest rank p95. Cold resets application caches only.",
  };
  try {
    const [port] = await once(child, "message");
    for (const cold of [true, false]) {
      const rows = [];
      const before = await snapshot("reset");
      for (let i = 0; i < warmups + samples; i++) {
        const start = await snapshot(cold ? "reset" : "read");
        const meta = await request(port, "/api/runs/summaries");
        const { summaries, diagnostics } = JSON.parse(meta.body);
        assert.deepEqual(summaries.map(s => s.version.slice(0,8)), prefixes);
        assert.ok(Object.values(diagnostics).every(n => !n), "Unexpected collection");
        const first = summaries[0];
        const detail = await request(port, "/api/runs/" + first.key + "?version=" + first.version);
        const end = await snapshot("read");
        assert.equal(createHash("sha256").update(detail.body).digest("hex"), first.version);
        assert.equal(JSON.parse(detail.body).runId, first.runId);
        const combined = { bytes: meta.bytes + detail.bytes, ms: meta.ms + detail.ms };
        if (rows.length) assert.equal(combined.bytes, rows[0].combined.bytes);
        const work = Object.fromEntries(Object.keys(end.work).map(k => [k, end.work[k] - start.work[k]]));
        rows.push({ phase: i < warmups ? "warmup" : "measured",
          metadata: { bytes: meta.bytes, ms: meta.ms }, detail: { bytes: detail.bytes, ms: detail.ms },
          combined, work, serverMemoryBytes: end.memory });
      }
      result[cold ? "cold" : "warm"] = {
        metadata: stats(rows, "metadata"), detail: stats(rows, "detail"), combined: stats(rows, "combined"),
        serverMemoryBefore: before.memory, rows,
      };
    }
    // Separate untimed equivalence check against all nine compact archives.
    const all = await request(port, "/api/runs");
    const files = roots.flatMap(root => fs.readdirSync(root).filter(n => /^run-[a-f0-9]{64}\.json$/.test(n))
      .map(name => root + "/" + name));
    assert.equal(files.length, prefixes.length);
    const reports = JSON.parse(all.body);
    assert.equal(reports.length, files.length);
    for (const [i, report] of reports.entries()) {
      const hash = createHash("sha256").update(JSON.stringify(report)).digest("hex");
      const file = files.find(f => f.endsWith("run-" + hash + ".json"));
      assert.equal(hash.slice(0,8), prefixes[i]);
      assert.deepEqual(report, JSON.parse(fs.readFileSync(file)));
    }
    assert.equal(all.bytes, 5032621);
    result.compatibilityBytes = all.bytes;
    result.allOnceBytes = result.warm.metadata.bytes + all.bytes - (reports.length + 1);
    const output = JSON.stringify(result, null, 2) + "\n";
    if (process.argv[2]) fs.writeFileSync(process.argv[2], output, { flag: "wx" });
    else process.stdout.write(output);
  } finally {
    child.disconnect();
  }
}
(process.argv[2] === "--server" ? serve() : measure()).catch(err => {
  console.error(err);
  process.exitCode = 1;
});
