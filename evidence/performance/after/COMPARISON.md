# Nine-report dashboard comparison

The dashboard now transfers **3,959,051 JSON bytes** to list the nine shipped records and display the same newest report, down **1,073,570 bytes (21.33%)**. The combined warm median was **11.41 ms** on this Windows loopback run. Cold application caches required **84.20 ms** at the median. These are HTTP transfer measurements. Neither browser rendering nor deployed performance was timed.

| Operation | JSON bytes | Median ms | Nearest-rank p95 ms | Report reads / parses |
| --- | ---: | ---: | ---: | ---: |
| Independent baseline, full listing in one request | 5,032,621 | 94.92 | 114.29 | 9 / 9 |
| Cold summaries | 3,562 | 74.99 | 83.08 | 9 / 9 |
| Default detail after cold listing | 3,955,489 | 9.22 | 28.51 | 0 / 0 |
| **Cold list + default detail** | **3,959,051** | **84.20** | **109.56** | **9 / 9** |
| Warm summaries | 3,562 | 2.24 | 3.44 | 0 / 0 |
| Warm default detail | 3,955,489 | 9.12 | 29.81 | 0 / 0 |
| **Warm list + default detail** | **3,959,051** | **11.41** | **31.77** | **0 / 0** |

The baseline supplied every detail in one response. The comparable initial task here is listing and opening `7b25e532-51bd-48e4-aad5-80c01f5c498e`. Each new paired sample sums its two sequential HTTP durations before calculating percentiles. Component percentiles need not add up. The baseline work counts come from the independent two-request probe, reproduced at 18 reads and 18 parses. The new work counters cover each pair. Cold discovery reads 13,561,950 file bytes and supplies the cached default body directly. Both routes still scan the collection.

## Costs and limitations

- The listing alone is 99.93% smaller than the former bulk response. The audit's 2,250-byte projection was a prototype. The delivered list costs 1,312 bytes more and includes versioned keys, availability, warnings and collection diagnostics.
- Opening all nine details once would transfer **5,036,173** body bytes with the listing, **3,552 more** than the old array, over ten requests. The compatibility route still returned 5,032,621 bytes. Switching now requires HTTP. Downloading requests the full evidence again to check identity. The old viewer exported from memory.
- The largest detail dominates the default transfer. Other selections and bodies beyond the cache limit may need fresh reads and parsing. The browser also parses, checks the digest and builds one row index. Header costs, client computation, extra network round trips, concurrent load, physical disk reads and user-perceived latency remain unmeasured.
- Samples reflect two separate local runs. The baseline used the standard four roots with no generated reports. This run explicitly used only the three archive roots, excluding unrelated working-directory reports. Results describe this fixed collection and host.

## Server memory observations

| Series | Measured RSS range, bytes | Measured heap used range, bytes |
| --- | ---: | ---: |
| Independent baseline | 113,958,912–119,648,256 | 40,769,312–42,032,656 |
| Cold pairs | 91,774,976–141,500,416 | 10,578,296–38,863,568 |
| Warm pairs | 105,713,664–106,323,968 | 12,864,256–15,495,512 |

The highest sampled cold RSS exceeded the baseline maximum by 21,852,160 bytes. Warm samples started after the cold series in the same server process. The new script samples after each pair. Baseline completion notices could overlap another request. These are process snapshots with harness overhead. They establish neither peak memory nor long-term retention.

## Reproduce

From the repository root with Node 22+ and the locked dependencies, run the following against the shipped archives.

```sh
npm ci --no-audit --no-fund
node scripts/measure-dashboard.js .proofgate/dashboard-repeat.json
```

Choose an unused output path with an existing parent directory, or omit it for standard output. The script refuses to overwrite a result. It checks the nine content hashes against archive filenames, the pinned order by prefix, the selected digest, the full array body size and the parsed archive contents. Unrelated local runs never enter the measured collection.

The client uses a dedicated server process, IPv4 loopback, fresh HTTP/1.1 sockets, identity encoding and request start through response end. Each series uses three warm-ups followed by 15 sequential measured pairs. Cold resets the application catalog before each pair. Warm resets once before warm-up. OS caches remain uncontrolled. Median is the eighth ordered value and p95 the fifteenth. The combined measurement excludes intervening metadata parsing and instrumentation IPC.

[Raw timings, server memory and counters](RESULTS.json) include all warm-ups and measured requests. The original [audit](../baseline/PERFORMANCE-AUDIT.md) and [raw baseline](../baseline/PERFORMANCE-BASELINE.json) describe revision `46d4610b6e67af1ed5367e7b9b234d5d3a3078f5`.
