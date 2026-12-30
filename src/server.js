const express = require("express");
const { Readable } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const { createCatalog } = require("./reports");
const app = express();
const shop = require("../fixtures/original");
const { expectedValue } = require("./contract");
app.use(express.json({ limit: "2kb" }));
app.locals.runDirectories = [".proofgate", "evidence/approved", "evidence/v3", "evidence/sample"];
app.locals.catalog = createCatalog();
app.use("/api/runs", (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
const discover = () => app.locals.catalog.discover(app.locals.runDirectories);

app.get("/api/runs/summaries", async (_req, res) => {
  const { summaries, diagnostics, conflicts } = await discover();
  res.json(conflicts.size ? { summaries, diagnostics, conflictingKeys: [...conflicts] } : { summaries, diagnostics });
});

app.get(["/api/runs/:key", "/api/runs/:key/download"], async (req, res) => {
  const { key } = req.params;
  const { found, conflicts } = await discover();
  if (conflicts.has(key)) return res.status(409).json({ error: "Conflicting report identity" });
  const record = found.get(key);
  if (!record) return res.status(404).json({ error: "Report unavailable" });
  if (!record.summary) return res.status(422).json({ error: "Invalid evidence" });
  const { version, runId } = record.summary;
  if (req.query.version !== undefined && req.query.version !== version)
    return res.status(409).json({ error: "Report changed" });
  const body = await app.locals.catalog.bodyFor(record);
  if (req.path.toLowerCase().replace(/\/$/, "").endsWith("/download"))
    res.attachment("proofgate-" + (runId || key) + ".json");
  res.set("X-Report-Version", version).type("json").send(body);
});

// Compatibility for clients that explicitly request the entire collection.
app.get("/api/runs", async (_req, res) => {
  const { summaries, found } = await discover();
  async function* collection() {
    yield "[";
    for (const [i, { key }] of summaries.entries()) {
      if (i) yield ",";
      yield await app.locals.catalog.bodyFor(found.get(key));
    }
    yield "]";
  }
  res.type("json");
  await pipeline(Readable.from(collection()), res);
});

app.post("/api/cart", (req, res) => {
  const amount = req.body?.amount;
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 1000000)
    return res.sendStatus(400);
  const first = shop("coupon", { value: amount, applied: false }, true);
  res.json({
    first: first.value,
    applied: first.applied,
    second: shop("coupon", first, true).value,
    expected: Number(expectedValue("coupon", amount)),
  });
});
app.use(express.static("public"));
app.use((err, _req, res, _next) => {
  if (res.headersSent || res.destroyed) return res.destroy();
  res.status([400, 413].includes(err.status) ? err.status : 500)
    .json({ error: "Request could not be processed" });
});
if (require.main === module) {
  const port = Number(process.env.PORT || 4173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    console.error("PORT must be an integer from 1 to 65535");
    process.exitCode = 1;
  } else {
    app.listen(port, process.env.HOST || "127.0.0.1", (error) => {
      if (error) {
        console.error("Cannot start ProofGate on port", port, error.code);
        process.exitCode = 1;
      } else {
        console.log("ProofGate http://localhost:" + port);
      }
    });
  }
}
module.exports = app;
