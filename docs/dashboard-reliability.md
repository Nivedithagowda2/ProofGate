# ProofGate V3 dashboard reliability

This change covers browsing saved reports. The verifier, runner, contracts, frozen records, catalog expectations and archived verdicts remain unchanged. The dashboard does no verification or approval.

## Finding a report

Run `npm start` from the repository root. Open the printed localhost address. Search by kind, UTC date, reviewer, sample status or identifier. Filtering keeps the current selection when possible and otherwise clears the view until a selection is made. Refresh rescans the collection. If the previous identity disappears, explicitly select another report.

For the five-patch historical example, search for `e16b67d1`. Choose the late candidate. The first failing comparison opens on the recorded input and round. On input 1000 the third application expected 900 and observed 810. Choose the disabled candidate to see why two unchanged totals can satisfy the weak check. Use **First failure** to return to the failing cell after changing the input or round. Buttons expose the selected state and verdict to assistive technology. The candidate list wraps on narrow screens.

Copy the displayed ID or use **Download selected evidence**. A legacy report ID identifies one payload. The frozen ID under **Frozen tests and run details** identifies its test bundle. Multiple reports can share a frozen ID. Review labels are unauthenticated metadata. The synthetic study, external semver archive and interactive coupon demonstration have independent inputs and do not change with selection.

## Confirmed baseline failures

On the pinned revision, two requests for the nine shipped reports read and parsed 18 files. The synchronous listing sent every trace. The browser retained the collection and searched both observation arrays again for each check.

In an isolated DOM reproduction, selecting a copy without checks or harness cleared the view and threw at the harness lookup. The old export closure still produced the previous reviewed report beginning `e16b67d1`. An HTTP 500 JSON object and an empty array both suggested running the showcase. Empty and malformed-only directories both returned an empty array. Discovery accepted an invalid timestamp, empty rows and missing reviewer and silently preferred the first duplicate. A synthetic round-two failure opened round one.

## Read-only HTTP interface

| GET route | Response |
| --- | --- |
| `/api/runs/summaries` | Object with `summaries`, aggregate `diagnostics` and `conflictingKeys` when conflicts exist. Each summary includes key, version, nullable runId, kind, timestamp, reviewer, review, candidates, verdicts, evidence and warnings. |
| `/api/runs/:key?version=:digest` | One compact JSON report with `X-Report-Version`. |
| `/api/runs/:key/download?version=:digest` | Same bytes with an attachment filename. |
| `/api/runs` | Compatibility array streamed in descending date order. Includes the same usable reports as discovery. Conflicting or structurally invalid records are excluded. Use summaries for diagnostics. |

Keys are `run-<runId>` for an explicit validated ID and `legacy-<digest>` only when the field is absent. A present malformed ID fails validation. The version is SHA-256 of the compact JSON serialization, including object key order. Whitespace differences disappear. This digest binds the representation to the selection and does not establish authorship. Consumers may omit the version for a current lookup. The dashboard always supplies it.

Discovery uses only configured local directories, regular files and matching report names. Requests index a map of discovered records. No request parameter becomes a path. An unknown or removed key gives 404, a conflict or stale version gives 409, and an identifiable invalid record gives 422. Unparseable files have no resolvable identity. Identical copies group. Different payloads claiming the same ID are withheld, even when a parsed copy fails the remaining validation. Invalid or unreadable files leave unrelated records available. Resolve conflicts by inspecting provenance outside the viewer and correcting the configured collection. Do not rewrite archived files.

Metadata, errors and download filenames omit local discovery paths. Complete records preserve their original fields, including old stack traces in legacy samples. Inspect the actual payloads before sharing. Keep private local reports away from any publicly served instance. Use trusted local fixtures and directories only.

## Consistency and cost

- Each list, detail and download rescans directory names and checks file identity, size, birth, modification and change times with asynchronous filesystem calls. Changed files are checked again after reading. Missing optional directories count as absent. Other scan errors contribute to unreadable totals. Invalid JSON is cached by file signature, while I/O errors are retried.
- The process keeps up to 256 metadata entries, including invalid entries, plus one compact body up to 5 MiB. Overflow records remain discoverable and are reread. A cold scan can retain the newest eligible payload for first display. A different detail can replace it. Full parsed reports and per-report row indexes are temporary on the server. An explicit full collection request streams one report at a time.
- The filesystem scan is not an atomic snapshot. Ordinary creation, removal and replacement become visible on the next scan. An edit preserving every observed filesystem attribute could defeat invalidation. Use stable local files. Large or simultaneous cold scans still spend CPU parsing, indexing, hashing and serializing changed records. Excessively large fixtures can require substantial transient memory.
- Every selection or list reload invalidates prior handlers, clears the view and cancels pending work. A monotonically increasing request number and key check guard late successes and errors, even when cancellation is ignored. The browser checks the version header and displayed identity, revalidates structure and verifies the response digest with Web Crypto when available. Legacy records require Web Crypto, normally available on localhost and HTTPS. A new download response must match the displayed JSON exactly before the browser receives a save request. Browser save completion is outside page control.
- The selected report is indexed by implementation, round, input index and check. Failure navigation follows the first recorded failed row. Stopped traces use the recorded application. Array comparisons locate the first differing element and map multi-snapshot checks to their call positions. Missing values stay absent. A historical error never becomes evidence of reproduction.
- The display contract checks structure and coverage. It does not run today's verifier over older evidence. Missing rows, unavailable values, errors and incomplete histories trigger a warning alongside stored verdicts. Empty, damaged, partially readable and failed collections have distinct messages. Invalid dates sort last. Review metadata problems never produce a default reviewer.
- Retry refreshes the list after a stale version, missing or invalid detail, or a failed download. It reloads and validates the current version for the same key before enabling export. If the key is unavailable or conflicted, the viewer clears the selection and reports the issue. The user can retry that key or explicitly choose another report. A network failure on a detail request can still retry the selected version directly.

See [measurements](../evidence/performance/after/COMPARISON.md) and [validation and reproduction](../evidence/performance/after/VALIDATION.md).
