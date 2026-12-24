const fs = require("node:fs");
const { hash, read, plan, execute } = require("./replay");
const home = ".proofgate";
fs.mkdirSync(home, { recursive: true });
function save(name, obj) {
  const file = home + "/" + name + ".json";
  fs.writeFileSync(file, JSON.stringify(obj, null, 2), { flag: "wx" });
  return file;
}
function draft(kind, spec) {
  const bundle = plan(kind, spec);
  const challenge = execute(bundle, {
    original: bundle.original,
    disabled: read("fixtures/disabled.js"),
  });
  if (challenge.error) throw Error(challenge.error);
  checkChallenge(bundle, challenge);
  const id = hash(JSON.stringify({ bundle, challenge }));
  save("draft-" + id, { bundle, challenge });
  console.log(JSON.stringify(bundle.spec, null, 2));
  console.table(
    Object.entries(challenge.rows).map(([variant, v]) => ({
      variant,
      weakFailures: v.filter((x) => x.check === "weak" && x.status === "fail")
        .length,
      firstFailures: v.filter((x) => x.check === "first" && x.status === "fail")
        .length,
      comparisons: v.length,
    })),
  );
  console.log(
    "Review .proofgate/draft-" +
      id +
      ".json including the strengthened harness.",
  );
  return id;
}
function load(prefix, id) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw Error("Expected full version ID");
  const obj = JSON.parse(read(home + "/" + prefix + "-" + id + ".json"));
  if (hash(JSON.stringify(obj)) !== id) throw Error("Version digest mismatch");
  return obj;
}
function checkChallenge(bundle, challenge) {
  const { issue, reproduces } = require("./evidence");
  const { original, disabled } = challenge.rows || {};
  const n = bundle.spec.amounts.length;
  if (challenge.error || issue(original, n, bundle) || issue(disabled, n, bundle) ||
      !reproduces(original, bundle.kind) || disabled.some(x =>
        x.status !== (["control", "weak"].includes(x.check) ? "pass" : "fail")))
    throw Error("Challenge incomplete or inconsistent");
}
function freeze(draftId, reviewer, example = false) {
  if (!reviewer?.trim()) throw Error("Reviewer required");
  const { bundle, challenge } = load("draft", draftId);
  if (JSON.stringify(plan(bundle.kind, bundle.spec)) !== JSON.stringify(bundle))
    throw Error("Draft settings changed. Review a fresh draft.");
  checkChallenge(bundle, challenge);
  const item = {
    bundle,
    draftId,
    reviewer,
    example,
    frozenAt: new Date().toISOString(),
  };
  const id = hash(JSON.stringify(item));
  save("frozen-" + id, item);
  return id;
}
module.exports = { draft, freeze, save, load };
