const { runInNewContext } = require("node:vm");
const fs = require("node:fs");

// Exercise the shipped inline script with a minimal DOM, without a browser.
test("dashboard navigates filenames, verdicts and the cart replay", async () => {
  const dir = "evidence/sample/";
  const file = fs.readdirSync(dir).find(name => name.startsWith("run-"));
  const report = JSON.parse(fs.readFileSync(dir + file, "utf8"));
  report.runId = "synthetic-run";
  report.results.forEach(t => { t.filename = t.name + ".js"; });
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
  for (const [i, result] of report.results.entries()) {
    const button = elements.tabs.children[i];
    expect(button.textContent).toBe(result.filename);
    button.onclick();
    expect(elements.reason.textContent).toBe(result.reason);
    expect(elements.tabs.children[i]["aria-pressed"]).toBe("true");
  }
  elements.amount.value = "1000";
  await elements.form.onsubmit({ preventDefault() {} });
  expect(elements.live.textContent).toMatch(/900.*810.*900/);
});
