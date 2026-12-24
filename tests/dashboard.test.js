const { runInNewContext } = require("node:vm");
const fs = require("node:fs");

// Exercise the shipped inline script with a minimal DOM, without a browser.
test.each(["legacy", "ten", "hardened", "behavior"])("dashboard navigates %s filenames, verdicts and the cart replay", async mode => {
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
  if (mode === "behavior") {
    const spec = require("../fixtures/coupon-generalization.json");
    Object.assign(report.bundle, { spec }, require("../src/evidence").schedule("coupon", spec));
    const name = report.results[0].name;
    report.run.rows[name] = [{
      check: "retries", index: 0, round: 1, status: "fail", expected: true,
      termination: {application: 1, op: "coupon", source: "a", valid: true},
      actual: [{before: {value: 1000, applied: false}, after: {value: 1000, applied: false},
        result: {value: {$number: "NaN"}, applied: true}, earlier: [], inputs: []}],
    }, {
      check: "immutable", index: 0, round: 1, status: "fail",
      actual: [{ after: { value: 900, applied: true } }],
      expected: [{ after: { value: 1000, applied: false } }],
    }];
    report.run.differences = { [name]: { "1/0/immutable": "Input mutation at call 1" } };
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
  expect(labels.includes("Uses 1–20")).toBe(["hardened", "behavior"].includes(mode));
  for (const check of ["JSON retry", "Invalid after use", "Interleaved carts"])
    expect(labels.includes(check)).toBe(["hardened", "behavior"].includes(mode));
  for (const [i, result] of report.results.entries()) {
    const button = elements.tabs.children[i];
    expect(button.textContent).toBe(result.filename);
    button.onclick();
    if (i === 0 && mode === "behavior") {
      expect(texts(elements.view)).toEqual(expect.arrayContaining([
        "Input mutation at call 1", "Replay valid coupon", "Replay invalid coupon",
        "Unsupported · unknown_action", "Unsupported · unlisted", "Preserve earlier carts", "4 calls",
      ]));
      expect(texts(elements.view)).not.toContain("[object Object]");
      expect(texts(elements.view)).toEqual(expect.arrayContaining([
        "Invalid return at application 1 (coupon)", "Stopped after 1 of 20 calls",
        expect.stringContaining('"$number": "NaN"'),
      ]));
    }
    if (i === 0 && mode === "hardened")
      expect(texts(elements.view)).toEqual(expect.arrayContaining(["Original · Synthetic baseline", "Candidate · Synthetic result"]));
    expect(elements.reason.textContent).toBe(result.reason);
    expect(elements.tabs.children[i]["aria-pressed"]).toBe("true");
  }
  elements.amount.value = "1000";
  await elements.form.onsubmit({ preventDefault() {} });
  expect(elements.live.textContent).toMatch(/900.*810.*900/);
});
