# ProofGate V3 performance audit

Baseline `46d4610b6e67af1ed5367e7b9b234d5d3a3078f5`. The initial Git status was clean. The dashboard sent **5,032,621 uncompressed JSON bytes for 9 saved runs**. In 15 measured loopback requests the median was **94.92 ms** and the nearest-rank p95 was **114.29 ms**. A seven-field navigation projection serialized to **2,250 bytes**, a **99.9553% listing payload reduction**. If the same default report opens immediately, the estimated reduction in combined JSON body bytes is **21.36%**.

## Environment and scope

Windows 11 Home Single Language x64, build 26200, Intel Core i5-12450H, 12 logical processors available to Node, 16,852,557,824 bytes of system RAM, Node v24.16.0 and npm 11.13.0. The package requires Node 22 or later and the README recommends Node 24. CI installs on Ubuntu using Node 24. `npm.cmd ci` installed 346 packages from the existing lockfile, exited 0 and printed deprecation warnings for two locked glob versions. Installed direct versions were Ajv 8.20.0, Express 5.3.0 and Jest 30.5.2. See [README.md:488](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/README.md#L488), [package.json:5](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/package.json#L5) and [checks.yml:13](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/.github/workflows/checks.yml#L13).

The baseline used only the shipped demo records in the server's configured roots. The initially absent `.proofgate` directory contained only ignored audit tooling during timing. The measurement preceded test execution, which generated additional ignored runtime records. Browser probes on the shipped collection used the three archive roots to keep the same nine-run dataset. Separate reliability probes pointed the unmodified route at temporary copies under `.proofgate/audit`. No verification report was edited.

## Data path

- The verifier loads a frozen bundle, executes the original and each candidate and saves one report with the contract, replay bundle, candidate verdicts, raw rows and job diagnostics. Evidence validation checks required observations, round consistency and comparisons. An execution or evidence failure can lead to Inconclusive, and a baseline reproduction failure can make the final verdict Inconclusive separately from the candidate diagnostic. [src/verify.js:79](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/verify.js#L79), [src/verify.js:117](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/verify.js#L117), [src/evidence.js:174](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/evidence.js#L174), [src/author.js:5](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/author.js#L5)
- On each listing request the Express handler scans `.proofgate`, `evidence/approved`, `evidence/v3` and `evidence/sample`, reads matching filenames synchronously, parses reports, applies shallow checks, deduplicates by run ID or filename, sorts by the stored timestamp string and serializes full reports in one response. [src/server.js:7](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/server.js#L7)
- The browser parses the response once at startup and keeps all records in the selection handler's closure. Changing runs draws locally. Changing inputs or rounds repeatedly searches arrays of rows. Download creates pretty-printed JSON for the selected report in a Blob. [public/index.html:89](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L89), [public/index.html:138](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L138), [public/index.html:152](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L152)
- The dashboard Jest suite executes the inline script with a stub DOM. The HTTP legacy test checks sample visibility and malformed **cart request** handling. The archived semver replay is a separate check with two locked local dependency copies. [tests/dashboard.test.js:4](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/tests/dashboard.test.js#L4), [tests/reliability.test.js:68](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/tests/reliability.test.js#L68), [examples/semver/replay.cjs:8](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/examples/semver/replay.cjs#L8)

## Measurement and reproduction

Load `src/server.js` as a module from the worktree root and call `app.listen(0, '127.0.0.1')` with the standard discovery roots and no generated run files in `.proofgate`. In a separate Node process use `http.get` for `/api/runs` with `agent: false` and `Accept-Encoding: identity`. Start `performance.now()` just before the call, consume the body and stop at the response `end` event. Run three sequential warm-ups, then 15 sequential samples. Count raw body bytes and check HTTP status and encoding. Parse only after timing. Sort measured durations for the median (eighth) and nearest-rank p95 (fifteenth). The local rerun helper is `.proofgate/audit/measure.cjs`; it writes the measurements file, so preserve this baseline before rerunning it.

All 18 requests returned HTTP 200, consistently 5,032,621 bytes with no Content-Encoding header. Measured minimum was 93.22 ms. Warm-up timings were 126.81, 100.25 and 101.41 ms. Raw durations and memory samples are in [PERFORMANCE-BASELINE.json](PERFORMANCE-BASELINE.json).

| Report filename hash prefix in response order | Contract | File bytes | Compact report bytes |
| --- | --- | ---: | ---: |
| d6ac7c45 | coupon | 11,696,425 | 3,955,489 |
| 9b74bef1 | coupon | 402,707 | 157,408 |
| 1395c2c6 | coupon | 402,708 | 157,409 |
| 04ef7e7f | coupon | 407,445 | 185,762 |
| 072af505 | stock | 131,193 | 115,959 |
| fc75dec9 | points | 131,306 | 116,072 |
| d3dda94c | shipping | 131,356 | 116,122 |
| 924f3ba5 | voucher | 127,389 | 112,203 |
| 20ca7a66 | coupon | 131,421 | 116,187 |

The individual compact sizes exclude array punctuation. The largest report accounts for 78.6% of the response. The nine files total 13,561,950 bytes. A separate untimed probe wrapped the existing filesystem and JSON parse methods for two additional requests. It recorded 8 directory scans, 18 matching file reads and 18 parse calls. Read volume here is file content returned to Node. Physical disk I/O and filesystem cache behavior were unmeasured.

Server process RSS was 61,321,216 bytes before requests and 111,992,832 bytes after the series. Observations received during the 15 measured requests ranged from 113,958,912 to 119,648,256 bytes RSS and 40,769,312 to 42,032,656 bytes of used heap. The client ran in another process. Server samples were triggered by client completion notices and can overlap a subsequent request. They include audit harness overhead. Peak memory, long-term retention, GC attribution and heap growth under load remain unmeasured.

## Metadata projection

The in-memory prototype serialized the existing response order with run identifier, contract kind, timestamp, reviewer, approval status, candidate count and verdict counts. Status is derived from the archived sample marker and reviewer metadata. For historical rows without a run ID the prototype used the same frozen-ID fallback as the current picker. A future detail route needs a stable canonical key that can distinguish multiple legacy runs for one frozen bundle.

| JSON body scenario | Bytes |
| --- | ---: |
| Current list of full reports | 5,032,621 |
| Metadata list only | 2,250 |
| Metadata plus smallest full detail | 114,453 |
| Metadata plus current default detail (largest) | 3,957,739 |
| Metadata plus all full details exactly once | 5,034,861 |

The detail estimate uses the corresponding compact report and excludes HTTP headers, conditional requests, compression and request overhead. Opening the default immediately would add a second request and still transfer 3,955,489 detail bytes. Opening every report once would transfer 2,240 more JSON bytes than the current listing. The projection demonstrates a size advantage for navigation. Timing, throughput, compression and page-speed improvements require an implemented design and fresh measurements.

## Confirmed engineering findings

### P-01 · High · Full-report listing repeats synchronous work

**Location and reproduction.** Request `/api/runs` twice with the shipped dataset and count directory scans, file reads and JSON parses. See [src/server.js:8](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/server.js#L8) and [public/index.html:153](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L153).

**Observation and impact.** A page visit fetches 5,032,621 bytes before offering any run selection, including every candidate's trace. Each request repeated four scans, nine reads, nine parses and full collection serialization. The synchronous path occupies the Node request thread. The median, p95, byte totals and memory observations above establish the local baseline.

**Correction and tests.** Serve metadata separately, load one detail by stable ID and cache validated metadata with explicit refresh or invalidation. Test listing bytes, detail and export equality, duplicate identity, file additions, removals and failed refreshes. Instrument reads and parses across repeated requests, and benchmark warm, cold and concurrent cases.

**Confidence and uncertainty.** High for repeated work and the serialized sizes. Concurrent request impact, cold storage behavior and deployed network throughput were unmeasured.

### R-01 · High · A failed run switch can export the previous run

**Location and reproduction.** Serve a valid reviewed report followed by a temporary copy with its own run ID and both `bundle.checks` and `bundle.harness` removed. Select the second report and activate Download JSON. See [src/server.js:18](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/server.js#L18) and [public/index.html:47](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L47), [public/index.html:140](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L140), [public/index.html:156](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L156).

**Observation and impact.** In both the Edge and DOM harness probes, the shipped script threw an `includes` error after clearing the view. The picker stayed on the malformed report and the browser downloaded `proofgate-e16b67d1-3fcd-465b-854e-96ec33f91b96.json` for the previous report. A developer can attach evidence for the wrong run.

**Correction and tests.** Validate the fields required for rendering, keep the displayed selection and export target in one state, and disable export while the selected run is unavailable. Test a valid → malformed → valid sequence and assert selected ID, displayed ID, error state and downloaded ID together.

**Confidence and uncertainty.** High for the synthetic failure path. The baseline's nine reports did not contain this malformed combination.

### R-02 · Medium · Empty, corrupt and failed requests can look identical

**Location and reproduction.** Use an empty discovery root, then a root containing only a matching file with body `{`. Separately give the shipped UI a synthetic HTTP 500 JSON error object. See [src/server.js:16](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/server.js#L16) and [public/index.html:152](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L152).

**Observation and impact.** Both discovery probes returned HTTP 200 with zero runs and the same showcase instruction. When a good file was present only that report was returned. The 500 response also showed the showcase instruction in the DOM harness because the UI checks array length without checking status or shape. Download remained enabled without a handler on initial empty/load failure. A developer cannot tell whether evidence is absent, unreadable or temporarily unreachable.

**Correction and tests.** Expose skipped-record counts or diagnostics, retain available results on a partial failure, distinguish empty and failed requests, and disable unavailable actions. Test an empty root, all-invalid root, mixed valid/invalid root, non-2xx JSON, network failure and retry.

**Confidence and uncertainty.** High on these inputs. Directory permissions and interrupted concurrent writes were not exercised.

### R-03 · Medium · Partial rows and invalid metadata pass discovery

**Location and reproduction.** Load one otherwise valid copy with empty `run.rows`. In a separate root, load a copy with timestamp `zz-invalid` and reviewer removed alongside a valid report. Load matching run IDs in two ordered roots, with the second report dated later. See [src/server.js:18](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/src/server.js#L18) and [public/index.html:51](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L51), [public/index.html:98](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L98).

**Observation and impact.** Empty rows produced 12 Unavailable cells while the imported candidate verdict was still displayed, without a report-level evidence warning. The invalid timestamp sorted ahead of the ISO timestamp and the banner said “Reviewed by undefined.” For the duplicate ID, the first root won before timestamp sorting. Silent precedence and ambiguous review metadata can obscure which evidence the user sees. The audit did not reinterpret imported verdicts or treat incomplete evidence as a reproduced bug.

**Correction and tests.** Validate metadata with explicit legacy handling, display evidence completeness separately from archived verdicts, and surface conflicting duplicate IDs with a documented precedence rule. Test missing observations, mismatched amounts, invalid timestamps and reviewer fields, identical duplicate copies, conflicting IDs, and legacy records without run IDs.

**Confidence and uncertainty.** High for the observed cases. Duplicate precedence may be intentional and the appropriate policy needs a product decision.

### P-02 · Low · Input changes repeatedly scan observation arrays

**Location and reproduction.** Open a V3 coupon report, select a candidate, and change input or round. Each table draw loops over checks and uses `find` over both the original and selected candidate arrays. See [public/index.html:89](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L89) and [public/index.html:92](https://github.com/Nivedithagowda2/ProofGate/blob/46d4610b6e67af1ed5367e7b9b234d5d3a3078f5/public/index.html#L92).

**Observation and impact.** Source inspection confirms up to two linear searches per check plus a separate first-failure lookup per candidate selection. The histories in expanded scenarios are already formatted on demand. The repeated table lookups grow with trace length, and their user-visible latency was not timed.

**Correction and tests.** Build a per-loaded-report index keyed by side, input, round and check. Verify legacy and expanded cell equality, absent rows, changed runs and selection updates, and profile representative large reports before assigning a latency target.

**Confidence and uncertainty.** High for the algorithmic finding. Its contribution to user-visible delays is unknown.

## First five changes to plan

1. Split metadata listing from report details and cache discovery metadata. Re-run the same baseline and add cold and concurrent tests.
2. Bind selection, displayed report and export to one validated run identity. Cover the stale-download reproduction.
3. Show differentiated empty, partial, malformed and request-failure states. Make missing evidence explicit alongside stored verdicts.
4. Add searchable, dated run navigation with clear review status and a visible canonical ID. Preserve access to legacy runs.
5. Open the exact failure's input and round and show its application and expected versus actual values beside the failed check. Add definitions for the three verdicts.

The optional observation index has a clear implementation path. Its urgency depends on profiling. Detailed workflow observations are in [USABILITY-FINDINGS.md](USABILITY-FINDINGS.md).

## Baseline validation and audit stages

| Command | Exit | Observed result |
| --- | ---: | --- |
| `npm.cmd ci` | 0 | 346 packages added |
| `npm.cmd test` | 0 | 8 suites, 125 tests passed, Jest reported 29.64 s |
| `npm.cmd run check:semver` | 0 | 48 observations matched archive. 6.3.2 passed 8/12 per round and 7.8.6 passed 12/12 per round |

Understand established the pinned checkout and scope. Plan fixed the requests, projection and probes. Build created only ignored audit tooling and the three requested assessment files. Test executed the measured series, independent reliability probes and validation commands. Review reconciled API totals, reproduction outputs and the source paths. Document recorded the counts, findings and limitations. Ship delivered the three files in the worktree. Automate used local scripts for repeatable measurements and probes. The eight actual tasks were recorded with src/log.js in the ignored .proofgate/audit/evidence/tasks.jsonl. Model, effort, tokens and duration were left unspecified.

This was a single Windows run with a small, archive-heavy dataset. No WAN throughput, browser rendering timings, production load, physical disk I/O or long-term memory measurements were taken. The synthetic failure probes establish reproducibility, and their prevalence in real saved runs remains unknown.

Navigation links were corrected after relocation. Source references now point to the pinned baseline revision.
