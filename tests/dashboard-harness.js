const fs = require("node:fs");
const { runInNewContext } = require("node:vm");
const { createHash, webcrypto } = require("node:crypto");
const { inspect } = require("../public/report");

const html = fs.readFileSync("public/index.html", "utf8");
const script = [...html.matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g)]
  .map(([, src, inline]) => src ? fs.readFileSync("public/" + src, "utf8") : inline).join("\n");
const digest = report => createHash("sha256").update(JSON.stringify(report)).digest("hex");
const summary = report => inspect(report, digest(report)).summary;
const response = (report, version = digest(report)) => ({
  ok: true, headers: { get: () => version }, text: async () => JSON.stringify(report),
});
const listing = (reports, issues = {}, conflictingKeys) => ({
  ok: true, json: async () => ({
    summaries: reports.map(summary),
    diagnostics: { invalid: 0, unreadable: 0, conflicts: 0, duplicates: 0, ...issues },
    ...(conflictingKeys && { conflictingKeys }),
  }),
});
const nodes = e => [e, ...e.children.flatMap(nodes)];

function dashboard(fetch) {
  const elements = {}, saved = [], copied = [];
  function element() {
    return {
      value: "", children: [],
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; this.value = ""; },
      setAttribute(key, value) { this[key] = value; },
      set id(key) { elements[key] = this; },
      focus() { this.focused = true; },
      click() { saved.push({ name: this.download, blob: this.href }); },
    };
  }
  for (const [, id] of html.matchAll(/ id="([^"]+)"/g)) elements[id] = element();
  const document = { getElementById: key => elements[key], createElement: element };
  const ready = runInNewContext(script, {
    document, fetch, AbortController, Blob, TextEncoder, crypto: webcrypto,
    navigator: { clipboard: { writeText: async id => copied.push(id) } },
    URL: { createObjectURL: b => b, revokeObjectURL() {} }, setTimeout: fn => fn(),
  });
  const select = key => {
    elements.pick.value = key;
    return elements.pick.onchange();
  };
  return { ready, elements, saved, copied, select };
}
module.exports = { dashboard, nodes, response, listing, summary };
