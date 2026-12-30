async function startDashboard(draw) {
  const $ = id => document.getElementById(id);
  const pick = $("pick"), search = $("search"), view = $("view");
  const download = $("export"), copy = $("copy"), retry = $("retry");
  const status = $("status"), feedback = $("feedback");
  let summaries = [], generation = 0, controller, selectedKey = null;

  function disableExport() {
    download.disabled = true;
    download.onclick = null;
  }
  function begin(message) {
    generation++;
    controller?.abort();
    controller = new AbortController();
    disableExport();
    copy.disabled = true;
    copy.onclick = null;
    retry.hidden = true;
    retry.onclick = null;
    $("identity").textContent = feedback.textContent = "";
    view.replaceChildren();
    status.textContent = message;
    return generation;
  }
  function problem(message, again) {
    disableExport();
    status.textContent = message;
    retry.hidden = false;
    const ticket = generation;
    retry.onclick = () => {
      if (ticket === generation) return again();
    };
  }

  function label(s) {
    const date = s.timestamp ? s.timestamp.slice(0, 16).replace("T", " ") + " UTC" : "Invalid timestamp";
    const review = s.review === "Reviewed" ? "Reviewed by " + s.reviewer : s.review;
    return [s.kind, review, date, s.candidates + " patches", s.runId || s.key].join(" · ");
  }

  async function evidence(s, suffix, signal) {
    const url = "/api/runs/" + encodeURIComponent(s.key) + suffix + "?version=" + s.version;
    let response;
    try { response = await fetch(url, { signal }); }
    catch { throw Object.assign(Error(), { network: true }); }
    if (!response.ok) throw Object.assign(Error(), { status: response.status });
    const raw = await response.text();
    if (response.headers.get("X-Report-Version") !== s.version) throw Error();
    // Check the exact response bytes where Web Crypto is available (including loopback).
    if (!s.runId && !globalThis.crypto?.subtle) throw Object.assign(Error(), { legacy: true });
    if (globalThis.crypto?.subtle) {
      const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
      const hash = Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, "0")).join("");
      if (hash !== s.version) throw Error();
    }
    return raw;
  }

  async function select() {
    selectedKey = pick.value;
    const ticket = begin("Loading selected evidence…");
    const signal = controller.signal;
    const s = summaries.find(item => item.key === pick.value);
    if (!s) {
      status.textContent = pick.children.length ? "Choose a saved run." : "No matching runs. Change your search.";
      return;
    }
    const current = () => ticket === generation && pick.value === s.key;
    try {
      const raw = await evidence(s, "", signal);
      if (!current()) return;
      const report = JSON.parse(raw);
      const indexed = ReportView.inspect(report, s.version);
      if (indexed.summary.key !== s.key || indexed.summary.runId !== s.runId ||
          indexed.summary.kind !== s.kind || indexed.summary.timestamp !== s.timestamp)
        throw Error();
      draw(report, indexed);
      const id = s.runId || s.key;
      const type = s.runId ? "Run ID" : "Legacy report ID";
      $("identity").textContent = type + " · " + id;
      status.textContent = "";
      copy.disabled = false;
      copy.textContent = s.runId ? "Copy run ID" : "Copy legacy report ID";
      copy.onclick = async () => {
        if (!current()) return;
        try {
          await navigator.clipboard.writeText(id);
          if (current()) feedback.textContent = type + " copied.";
        } catch {
          if (current()) feedback.textContent = "Clipboard unavailable. Select and copy the ID above.";
        }
      };
      download.disabled = false;
      download.onclick = async function save() {
        if (!current() || download.disabled) return;
        disableExport();
        status.textContent = "Checking download…";
        try {
          const body = await evidence(s, "/download", signal);
          if (!current()) return;
          if (body !== raw) throw Error();
          const link = document.createElement("a");
          link.download = "proofgate-" + id + ".json";
          link.href = URL.createObjectURL(new Blob([body], { type: "application/json" }));
          try { link.click(); } finally { setTimeout(() => URL.revokeObjectURL(link.href), 1000); }
          status.textContent = "Download requested.";
          download.disabled = false;
          download.onclick = save;
        } catch {
          if (current()) problem("Download failed or evidence changed. Retry to reload this selection.", list);
        }
      };
    } catch (err) {
      if (!current()) return;
      view.replaceChildren();
      const message = err.network ? "Network failure while loading selected evidence." :
        err.legacy ? "Open on localhost or HTTPS to validate this legacy report." :
        err.status === 404 ? "Selected report is missing." :
        err.status === 409 ? "Report changed or has a conflicting identity. Refresh the list." :
        err.status === 422 ? "Invalid evidence. Refresh the list after repair." :
        err.status ? "Server could not supply the selected report." :
        "Cannot load selected evidence. Check the connection, report format and identity.";
      problem(message, [404, 409, 422].includes(err.status) ? list : select);
    }
  }

  function options() {
    const query = search.value.trim().toLowerCase();
    pick.replaceChildren();
    for (const s of summaries) {
      const text = label(s);
      if (!text.toLowerCase().includes(query)) continue;
      const option = document.createElement("option");
      option.textContent = text;
      option.value = s.key;
      pick.append(option);
    }
    pick.disabled = !pick.children.length;
  }
  function filter() {
    const previous = pick.value;
    options();
    if (Array.from(pick.children).some(o => o.value === previous)) {
      pick.value = previous;
      return;
    }
    // Filtering never implicitly opens a different record.
    pick.value = "";
    return select();
  }

  async function list() {
    const previous = selectedKey;
    const ticket = begin("Loading saved runs…");
    $("collection").textContent = "";
    try {
      const response = await fetch("/api/runs/summaries", { signal: controller.signal });
      if (!response.ok) throw Error();
      const data = await response.json();
      if (ticket !== generation) return;
      const { invalid, unreadable, conflicts, duplicates } = data.diagnostics;
      const { conflictingKeys = [] } = data;
      if (![invalid, unreadable, conflicts, duplicates].every(n => Number.isInteger(n) && n >= 0) ||
          !Array.isArray(conflictingKeys) || !conflictingKeys.every(key => typeof key === "string") ||
          !Array.isArray(data.summaries) || !data.summaries.every(s =>
            /^[a-f0-9]{64}$/.test(s.version) && s.key === (s.runId ? "run-" + s.runId : "legacy-" + s.version) &&
            !conflictingKeys.includes(s.key)) ||
          new Set(data.summaries.map(s => s.key)).size !== data.summaries.length) throw Error();
      summaries = data.summaries;
      const issues = [
        invalid && invalid + " invalid", unreadable && unreadable + " unreadable",
        conflicts && conflicts + " conflicting identities", duplicates && duplicates + " identical copies grouped",
      ].filter(Boolean);
      $("collection").textContent = issues.length ? "Collection · " + issues.join(" · ") : "";
      search.disabled = !summaries.length;
      search.value = "";
      options();
      if (previous && !summaries.some(s => s.key === previous)) {
        pick.value = "";
        const message = conflictingKeys.includes(previous) ?
          "Selected report has a conflicting identity. Resolve the conflicting files and retry." :
          "Previous selection unavailable. The report may have been removed. Retry or choose another saved run.";
        problem(message, list);
        return;
      }
      if (!summaries.length) {
        problem(issues.length ? "No usable evidence. Check the collection warnings." : "No saved runs. Add a local report and retry.", list);
        return;
      }
      pick.value = previous ?? summaries[0].key;
      return select();
    } catch {
      if (ticket === generation) problem("Could not load saved runs. Check the server or connection.", list);
    }
  }

  search.oninput = filter;
  pick.onchange = select;
  $("refresh").onclick = list;
  return list();
}
