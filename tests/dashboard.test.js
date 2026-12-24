const { runInNewContext } = require("node:vm");
const fs = require("node:fs");

// Exercise the shipped inline script with a minimal DOM, without a browser.
test.each(["legacy", "ten", "hardened"])("dashboard navigates %s filenames, verdicts and the cart replay", async mode => {
  const dir = mode === "legacy" ? "evidence/sample/" : "evidence/v3/";
  const file = fs.readdirSync(dir).find(name => name.startsWith("run-"));
  const report = JSON.parse(fs.readFileSync(dir + file, "utf8"));
  report.runId = "synthetic-run";
  report.results.forEach(t => { t.filename = t.name + ".js"; });
  if (mode === "hardened") {
    Object.assign(report.bundle, require("../src/evidence").schedule("coupon"));
    report.results[0].diagnostics = {
      baseline: { reason: "Synthetic baseline" }, candidate: { reason: "Synthetic result" },
    };
  }
  const elements = {};
  function element() {
    return {
      children: [],
      append(child) { this.children.push(child); },
      replaceChildren() { this.children = []; },
      setAttribute(key, value) { this[key] = value; },
      set id(key) { elements[key] = this; },
    };
  }
  for (const id of ["pick", "view", "live", "amount", "form"])
    elements[id] = element();
  const document = {
    getElementById: key => elements[key],
    querySelector: key => elements[key],
    createElement: element,
  };
  const fetch = async url => ({
    ok: true,
    json: async () => url === "/api/runs" ? [report] :
      { first: 900, second: 810, expected: 900 },
  });
  const script = fs.readFileSync("public/index.html", "utf8").split("<script>")[1].split("</script>")[0];
  await runInNewContext(script, { document, fetch });
  expect(elements.pick.children[0].textContent).toContain("syntheti");
  const texts = e => [e.textContent, ...e.children.flatMap(texts)];
  const labels = texts(elements.view);
  expect(labels.includes("Uses 1–10")).toBe(mode === "ten");
  expect(labels.includes("Uses 1–20")).toBe(mode === "hardened");
  for (const check of ["JSON retry", "Invalid after use", "Interleaved carts"])
    expect(labels.includes(check)).toBe(mode === "hardened");
  for (const [i, result] of report.results.entries()) {
    const button = elements.tabs.children[i];
    expect(button.textContent).toBe(result.filename);
    button.onclick();
    if (i === 0 && mode === "hardened")
      expect(texts(elements.view)).toEqual(expect.arrayContaining(["Original · Synthetic baseline", "Candidate · Synthetic result"]));
    expect(elements.reason.textContent).toBe(result.reason);
    expect(elements.tabs.children[i]["aria-pressed"]).toBe("true");
  }
  elements.amount.value = "1000";
  await elements.form.onsubmit({ preventDefault() {} });
  expect(elements.live.textContent).toMatch(/900.*810.*900/);
});
