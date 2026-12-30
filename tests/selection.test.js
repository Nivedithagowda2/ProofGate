const fs = require("node:fs");
const { dashboard, nodes, listing, response, summary } = require("./dashboard-harness");
const path = "evidence/v3/";
const a = JSON.parse(fs.readFileSync(path + fs.readdirSync(path).find(n => n.startsWith("run-9b74"))));
a.runId = "sameprefix-A";
const b = { ...a, runId: "sameprefix-B" };
const key = r => "run-" + r.runId;
const listURL = "/api/runs/summaries";
const text = root => nodes(root).map(n => n.textContent).join(" ");
const route = (reports, handler) => dashboard(async url =>
  url === listURL ? listing(reports) : handler(url));
function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}
function disabled(e) {
  expect(e.export.disabled).toBe(true);
  expect(e.export.onclick).toBeNull();
}

test("valid, malformed and valid selections keep the picker, rendered ID and export together", async () => {
  const bad = { ...b, bundle: { ...b.bundle, harness: undefined } };
  const page = route([a, b], url => url.includes(key(b)) ? response(bad) : response(a));
  const { elements: e, saved, select } = page;
  disabled(e);
  await page.ready;
  expect(e.identity.textContent).toContain(a.runId);
  const old = e.export.onclick;
  const loading = select(key(b));
  disabled(e);
  expect(e.view.children).toHaveLength(0);
  await loading;
  expect(e.status.textContent).toMatch(/format/);
  expect(e.pick.value).toBe(key(b));
  expect(e.identity.textContent).toBe("");
  disabled(e);
  await old();
  expect(saved).toHaveLength(0);
  await select(key(a));
  await e.export.onclick();
  expect(e.pick.value).toBe(key(a));
  expect(e.identity.textContent).toContain(a.runId);
  expect(saved[0].name).toBe("proofgate-" + a.runId + ".json");
  expect(JSON.parse(await saved[0].blob.text())).toEqual(a);
});

test("late successes and failures for rapid A-B-A-B selections cannot replace the newest view", async () => {
  const slowB = deferred(), slowA = deferred();
  const queue = [response(a), slowB.promise, slowA.promise, response(b), response(b)];
  const { ready, elements: e, select, saved } = route([a, b], () => queue.shift());
  await ready;
  const stale = select(key(b)), older = select(key(a));
  await select(key(b));
  slowA.resolve(response(a));
  slowB.resolve({ ok: false, status: 500 });
  await Promise.all([stale, older]);
  expect(e.identity.textContent).toContain(b.runId);
  expect(e.status.textContent).toBe("");
  await e.export.onclick();
  expect(JSON.parse(await saved[0].blob.text()).runId).toBe(b.runId);
});

test("switching during a download cancels the pending save", async () => {
  const slow = deferred();
  const { ready, elements: e, select, saved } = route([a, b], url =>
    url.includes("/download") ? slow.promise : response(url.includes(key(a)) ? a : b));
  await ready;
  const saving = e.export.onclick();
  disabled(e);
  await select(key(b));
  slow.resolve(response(a));
  await saving;
  expect(saved).toHaveLength(0);
  expect(e.identity.textContent).toContain(b.runId);
  expect(e.export.disabled).toBe(false);
});

test.each(["server", "different", "network"])("download failure (%s) disables export until successful reload", async mode => {
  let fail = true;
  const { ready, elements: e, saved } = route([a], url => {
    if (fail && url.includes("/download")) {
      if (mode === "network") throw Error();
      return mode === "server" ? { ok: false, status: 500 } : response(b, summary(a).version);
    }
    return response(a);
  });
  await ready;
  await e.export.onclick();
  disabled(e);
  expect(saved).toHaveLength(0);
  expect(e.status.textContent).toMatch(/Download failed/);
  fail = false;
  await e.retry.onclick();
  await e.export.onclick();
  expect(saved).toHaveLength(1);
});

test.each([404, 409, 500])("detail %i never substitutes another report and retry uses the selected ID", async status => {
  let fail = true;
  const { ready, elements: e, select } = route([a, b], url =>
    url.includes(key(a)) ? response(a) : fail ? { ok: false, status } : response(b));
  await ready;
  await select(key(b));
  disabled(e);
  expect(e.status.textContent).toMatch(({404:/missing/,409:/conflicting/,500:/Server/})[status]);
  fail = false;
  await e.retry.onclick();
  expect(e.identity.textContent).toContain(b.runId);
});

test("wrong identity in a detail response is rejected even with a matching digest", async () => {
  const { ready, elements: e } = dashboard(async url => url === listURL ?
    { ok: true, json: async () => ({ ...await listing([a]).json(),
      summaries: [{ ...summary(a), version: summary(b).version }] }) } : response(b));
  await ready;
  disabled(e);
  expect(e.view.children).toHaveLength(0);
});

test("HTTP errors, network failure, empty and partial collections offer distinct recovery", async () => {
  const replies = [() => ({ ok:false, status:500 }), () => { throw Error(); }, () => listing([]),
    () => listing([], { invalid:1 }), () => listing([a], { invalid:1, unreadable:1, conflicts:1 })];
  const { ready, elements: e } = dashboard(async url => url === listURL ? replies.shift()() : response(a));
  await ready;
  for (const state of [/server/, /connection/, /No saved runs/, /No usable evidence/]) {
    disabled(e);
    expect(e.status.textContent).toMatch(state);
    await e.retry.onclick();
  }
  expect(e.collection.textContent).toMatch(/invalid.*unreadable.*conflicting/);
  expect(e.export.disabled).toBe(false);
});

test("search distinguishes shared prefixes without silently switching and supports copying", async () => {
  const { ready, elements: e, select, copied } = route([a, b], url => response(url.includes(key(a)) ? a : b));
  await ready;
  const labels = e.pick.children.map(n => n.textContent);
  expect(labels[0]).toMatch(/Reviewed.*2026-12-23/);
  expect(new Set(labels).size).toBe(2);
  e.search.value = b.runId;
  await e.search.oninput();
  expect(e.pick.children).toHaveLength(1);
  disabled(e);
  await select(key(b));
  await e.copy.onclick();
  expect(copied).toEqual([b.runId]);
  expect(e.feedback.textContent).toMatch(/copied/);
  e.search.value = "no match";
  await e.search.oninput();
  disabled(e);
  expect(e.status.textContent).toMatch(/No matching/);
});

test("missing observations and invalid metadata warn alongside archived outcomes", async () => {
  const record = { ...a, reviewer: null, run: { time: "zz-invalid", rows: {} } };
  const { ready, elements: e } = route([record], () => response(record));
  await ready;
  const view = text(e.view);
  expect(view).toMatch(/Invalid timestamp.*Invalid reviewer/);
  expect(view).toMatch(/Incomplete archived evidence/);
  expect(view).toMatch(/Missing observations.*Unavailable/);
  expect(view).not.toMatch(/Reviewed by undefined/);
  expect(e.reason.textContent).toBe(record.results.find(t => t.name === "late").reason);
});

test("a legacy sample has a distinct copyable report ID and unchanged evidence", async () => {
  const dir = "evidence/sample/";
  const record = JSON.parse(fs.readFileSync(dir + fs.readdirSync(dir).find(n => n.startsWith("run-"))));
  const { ready, elements: e, copied, saved } = route([record], () => response(record));
  await ready;
  expect(e.identity.textContent).toMatch(/Legacy report ID · legacy-/);
  expect(text(e.view)).toMatch(/SAMPLE/);
  await e.copy.onclick();
  expect(copied).toEqual([summary(record).key]);
  await e.export.onclick();
  expect(JSON.parse(await saved[0].blob.text())).toEqual(record);
});

test("failure link restores exact input, second round, application and values", async () => {
  const record = structuredClone(a);
  const failure = record.run.rows.late.find(row => row.status === "fail");
  failure.round = 2;
  failure.index = 1;
  record.run.rows.late = [failure];
  const { ready, elements: e } = route([record], () => response(record));
  await ready;
  expect([e.input.value, e.round.value]).toEqual(["1", "2"]);
  expect(text(e.failure)).toMatch(/First failing application 3.*Expected.*900.*Observed.*810/);
  e.round.value = "1";
  e.input.value = "0";
  e.round.onchange();
  const jump = nodes(e.candidate).find(n => n.textContent?.startsWith?.("First failure"));
  jump.onclick();
  expect([e.input.value, e.round.value]).toEqual(["1", "2"]);
  expect(e.failure.focused).toBe(true);
  e.tabs.children[0].onclick();
  expect(e.tabs.children[0]["aria-label"]).toContain("Blocked");
  expect(text(e.candidate)).toMatch(/first and second totals matched/);
  expect(text(e.view)).toMatch(/original defect reproduced.*behavior mismatch.*insufficient or unreliable/);
});

test("failed refresh followed by removal never falls back to the first report", async () => {
  const replies = [listing([a,b]), { ok:false, status:500 }, listing([a])];
  const { ready, elements:e, select } = dashboard(async url =>
    url === listURL ? replies.shift() : response(url.includes(key(a)) ? a : b));
  await ready;
  await select(key(b));
  await e.refresh.onclick();
  disabled(e);
  await e.retry.onclick();
  disabled(e);
  expect(e.status.textContent).toMatch(/Previous selection unavailable/);
  expect(e.pick.value).toBe("");
  await select(key(a));
  expect(e.identity.textContent).toContain(a.runId);
});

test("a successful selection cannot be replaced by an earlier in-flight list", async () => {
  const slow = deferred();
  const replies = [slow.promise, listing([b])];
  const { ready, elements:e } = dashboard(async url =>
    url === listURL ? replies.shift() : response(b));
  await e.refresh.onclick();
  slow.resolve(listing([a]));
  await ready;
  expect(e.pick.value).toBe(key(b));
  expect(e.identity.textContent).toContain(b.runId);
});

test("a legacy response for another legacy record cannot borrow the selected version header", async () => {
  const record = { ...a };
  delete record.runId;
  const wrong = { ...record, reviewer: "another" };
  const { ready, elements:e } = route([record], () => response(wrong, summary(record).version));
  await ready;
  disabled(e);
  expect(e.identity.textContent).toBe("");
});

test("network failure loading detail stays recoverable", async () => {
  let offline = true;
  const { ready, elements:e } = route([a], () => {
    if (offline) throw Error();
    return response(a);
  });
  await ready;
  disabled(e);
  expect(e.status.textContent).toMatch(/Network failure/);
  offline = false;
  await e.retry.onclick();
  expect(e.identity.textContent).toContain(a.runId);
});

const changed = { ...b, reviewer: "updated reviewer" };
const detailURL = (report, suffix = "") =>
  "/api/runs/" + key(report) + suffix + "?version=" + summary(report).version;
const conflict = { ok: false, status: 409 };

test.each([b, changed])("HTTP 409 refreshes metadata and validates the selected version ($reviewer)", async report => {
  const metadata = deferred(), detail = deferred(), detailRequested = deferred();
  const requests = [];
  let refreshed = false;
  const { ready, elements: e, select, saved } = dashboard(async url => {
    requests.push(url);
    if (url === listURL) return refreshed ? metadata.promise : listing([a, b]);
    if (url === detailURL(a)) return response(a);
    if (!refreshed) return conflict;
    if (url === detailURL(report, "/download")) return response(report);
    expect(url).toBe(detailURL(report));
    detailRequested.resolve();
    return detail.promise;
  });
  await ready;
  await select(key(b));
  disabled(e);
  refreshed = true;
  const retrying = e.retry.onclick();
  disabled(e);
  expect(requests.slice(-2)).toEqual([detailURL(b), listURL]);
  metadata.resolve(listing([a, report]));
  await Promise.race([detailRequested.promise, retrying]);
  disabled(e);
  detail.resolve(response(report));
  await retrying;
  expect(requests.at(-1)).toBe(detailURL(report));
  expect(e.pick.value).toBe(key(b));
  expect(e.identity.textContent).toContain(b.runId);
  await e.export.onclick();
  expect(JSON.parse(await saved[0].blob.text())).toEqual(report);
});

test.each([
  ["removed", ["run-unrelated"], /report may have been removed/],
  ["conflicting", [key(b)], /conflicting identity/],
])("a %s selection stays unavailable until the same key returns", async (_state, keys, message) => {
  const replies = [listing([a, b]), listing([a], { conflicts: 1 }, keys), listing([a, changed])];
  const requests = [];
  const { ready, elements: e, select } = dashboard(async url => {
    requests.push(url);
    if (url === listURL) return replies.shift();
    if (url === detailURL(a)) return response(a);
    return url === detailURL(changed) ? response(changed) : conflict;
  });
  await ready;
  await select(key(b));
  await e.retry.onclick();
  expect(requests.slice(-2)).toEqual([detailURL(b), listURL]);
  expect(e.status.textContent).toMatch(message);
  expect(e.pick.value).toBe("");
  expect(e.identity.textContent).toBe("");
  disabled(e);
  await e.retry.onclick();
  expect(e.pick.value).toBe(key(b));
  expect(e.identity.textContent).toContain(b.runId);
  expect(e.export.disabled).toBe(false);
});

test("a download version conflict requires fresh detail validation before saving updated evidence", async () => {
  const detail = deferred();
  const replies = [listing([b]), listing([changed])];
  const { ready, elements: e, saved } = dashboard(async url => {
    if (url === listURL) return replies.shift();
    if (url === detailURL(b)) return response(b);
    if (url === detailURL(b, "/download")) return conflict;
    if (url === detailURL(changed, "/download")) return response(changed);
    expect(url).toBe(detailURL(changed));
    return detail.promise;
  });
  await ready;
  await e.export.onclick();
  disabled(e);
  const retrying = e.retry.onclick();
  disabled(e);
  expect(saved).toHaveLength(0);
  detail.resolve(response(changed));
  await retrying;
  expect(saved).toHaveLength(0);
  await e.export.onclick();
  expect(JSON.parse(await saved[0].blob.text())).toEqual(changed);
});

test("rapid selections supersede an in-flight recovery even if its response arrives after abort", async () => {
  const recovery = deferred();
  let lists = 0, fail = true, recoverySignal;
  const { ready, elements: e, select, saved } = dashboard(async (url, { signal }) => {
    if (url === listURL) {
      if (++lists === 1) return listing([a, b]);
      recoverySignal = signal;
      return recovery.promise;
    }
    if (url.includes(key(a))) return response(a);
    return fail ? conflict : response(b);
  });
  await ready;
  await select(key(b));
  const retrying = e.retry.onclick();
  disabled(e);
  expect(e.pick.children.map(option => option.value)).toEqual([key(a), key(b)]);
  fail = false;
  const first = select(key(a)), second = select(key(b));
  await Promise.all([first, second, select(key(a))]);
  expect(recoverySignal.aborted).toBe(true);
  recovery.resolve(listing([changed]));
  await retrying;
  expect(e.pick.value).toBe(key(a));
  expect(e.identity.textContent).toContain(a.runId);
  await e.export.onclick();
  expect(JSON.parse(await saved[0].blob.text())).toEqual(a);
});
