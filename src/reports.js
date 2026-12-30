const fs = require("node:fs/promises");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { inspect, identity } = require("../public/report");

async function stamp(file) {
  const s = await fs.lstat(file, { bigint: true });
  if (!s.isFile()) throw Error("Expected regular file");
  return [s.dev, s.ino, s.size, s.birthtimeNs, s.mtimeNs, s.ctimeNs].join("/");
}

function createCatalog(limit = 256, bodyLimit = 5 * 1024 * 1024) {
  const metadata = new Map();
  const work = { reads: 0, parses: 0, bytesRead: 0 };
  let recent;
  function remember(record) {
    // A sequential scan one file larger than a FIFO cache would miss every time.
    if (metadata.size < limit || metadata.has(record.file)) metadata.set(record.file, record);
  }

  async function read(file, signature) {
    const bytes = await fs.readFile(file);
    work.reads++;
    work.bytesRead += bytes.length;
    if (await stamp(file) !== signature) throw Error("File changed");
    const record = { file, signature };
    let body;
    try {
      work.parses++;
      const report = JSON.parse(bytes.toString("utf8"));
      body = Buffer.from(JSON.stringify(report));
      const version = createHash("sha256").update(body).digest("hex");
      // Reserve a readable identity even when the remainder fails validation.
      record.key = identity(report, version);
      record.summary = inspect(report, version).summary;
    } catch {
      record.invalid = true;
    }
    remember(record);
    return { record, body };
  }

  async function discover(directories) {
    const found = new Map(), conflicts = new Set(), files = new Set();
    let newest;
    const diagnostics = { invalid: 0, unreadable: 0, conflicts: 0, duplicates: 0 };
    for (const dir of directories) {
      let names;
      try {
        names = await fs.readdir(dir);
      } catch (err) {
        if (err.code !== "ENOENT") diagnostics.unreadable++;
        continue;
      }
      // Sequential reads keep the number of large parsed objects in flight bounded.
      for (const name of names) {
        if (!/^run-[a-f0-9]{64}\.json$/.test(name)) continue;
        const file = path.resolve(dir, name);
        files.add(file);
        let record = metadata.get(file);
        try {
          const signature = await stamp(file);
          if (record?.signature !== signature) {
            const loaded = await read(file, signature);
            record = loaded.record;
            // Reuse the newest compact payload on the first detail request.
            if (record.summary && loaded.body.length <= bodyLimit &&
                (!newest || (record.summary.timestamp || "") > (newest.timestamp || ""))) {
              const { key, version, timestamp } = record.summary;
              newest = { key, version, timestamp, body: loaded.body };
            }
          }
        } catch {
          metadata.delete(file);
          diagnostics.unreadable++;
          continue;
        }
        if (record.invalid) diagnostics.invalid++;
        if (!record.key) continue;
        const prior = found.get(record.key);
        if (!prior) found.set(record.key, record);
        else if (record.summary && prior.summary?.version === record.summary.version)
          diagnostics.duplicates++;
        else conflicts.add(record.key);
      }
    }
    for (const file of metadata.keys()) if (!files.has(file)) metadata.delete(file);
    for (const key of conflicts) found.delete(key);
    diagnostics.conflicts = conflicts.size;
    if (recent && found.get(recent.key)?.summary?.version !== recent.version) recent = null;
    const summaries = [...found.values()].filter(r => r.summary).map(r => r.summary)
      .sort((a, b) => (b.timestamp || "").localeCompare(a.timestamp || "") || a.key.localeCompare(b.key));
    if (newest && newest.version === summaries[0]?.version) recent = newest;
    return { summaries, diagnostics, found, conflicts };
  }

  async function bodyFor(record) {
    const { key, version } = record.summary;
    if (recent?.version === version) return recent.body;
    const loaded = await read(record.file, record.signature);
    if (loaded.record.summary?.version !== version) throw Error("Evidence changed");
    if (loaded.body.length <= bodyLimit) recent = { key, version, body: loaded.body };
    return loaded.body;
  }
  return { discover, bodyFor, work };
}

module.exports = { createCatalog };
