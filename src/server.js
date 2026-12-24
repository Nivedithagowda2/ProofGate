const express = require("express");
const fs = require("node:fs");
const app = express();
const shop = require("../fixtures/original");
const { expectedValue } = require("./contract");
app.use(express.json({ limit: "2kb" }));
app.locals.runDirectories = [".proofgate", "evidence/approved", "evidence/v3", "evidence/sample"];
app.get("/api/runs", (_req, res) => {
  const runs = [];
  const seen = new Set();
  for (const dir of app.locals.runDirectories) {
    if (!fs.existsSync(dir)) continue;
    for (const name of fs
      .readdirSync(dir)
      .filter((n) => /^run-[a-f0-9]{64}\.json$/.test(n))) {
      try {
        const r = JSON.parse(fs.readFileSync(dir + "/" + name, "utf8"));
        if (typeof r?.id !== "string" || typeof r.run?.time !== "string" ||
            !Array.isArray(r.bundle?.spec?.amounts) || !Array.isArray(r.bundle.spec.expected) ||
            !Array.isArray(r.results) || !r.results.length || !r.run.rows ||
            !r.results.every(t => typeof t?.name === "string") ||
            !Object.values(r.run.rows).every(rows => Array.isArray(rows) && rows.every(Boolean)))
          continue;
        const key = r.runId || name;
        if (typeof key !== "string" || seen.has(key)) continue;
        seen.add(key);
        runs.push(r);
      } catch {
        /* Skip interrupted writes. */
      }
    }
  }
  res.json(runs.sort((a, b) => b.run.time.localeCompare(a.run.time)));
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
