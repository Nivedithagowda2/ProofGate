# ProofGate Dashboard Reliability Validation

## Baseline

Source revision:
46d4610b6e67af1ed5367e7b9b234d5d3a3078f5

## Validation environment

- Windows 11 x64
- Node.js v24.16.0
- Existing locked project dependencies

## Full local validation

The following results were recorded from the subsequent
full PowerShell validation of the modified working tree.

| Measurement | Result |
|---|---:|
| Automated test suites passed | 10/10 |
| Automated tests passed | 160/160 |
| Previous automated test count | 125 |
| Net additional tests | 35 |
| Public benchmark agreement | 64/64 |
| Verifier diagnostics | 15/15 |
| Weak false acceptances | 42 |
| Verifier false acceptances | 0 |
| External semver observations matched | 48/48 |

## Commands executed

- npm.cmd test
- npm.cmd run check:semver
- npm.cmd run benchmark
- git diff --check

## Performance measurements

| Measurement | Baseline | Updated |
|---|---:|---:|
| Listing JSON bytes | 5032621 | 3562 |
| Initial combined JSON bytes | 5032621 | 3959051 |
| Warm median HTTP duration | 94.92 ms | 11.41 ms |
| Warm p95 HTTP duration | 114.29 ms | 31.77 ms |
| Cold median HTTP duration | 94.92 ms | 84.20 ms |

The listing payload decreased by 99.93 percent.
The combined initial JSON transfer decreased by 21.33 percent.

## Evidence interpretation

The earlier implementation task log describes a filtered
test execution. The subsequent full local execution passed
160 tests across ten suites.

The earlier task records remain unchanged.

## Subsequent conflict-recovery validation

Node v24.16.0 ran the full Jest suite after the recovery changes. The existing
lockfile installed successfully with `npm.cmd ci` and reported two locked `glob`
deprecation warnings. The earlier performance measurements were retained.

| Command | Exit | Observed result |
|---|---:|---|
| `npm.cmd test` | 0 | 10 suites passed, 166 tests passed, 0 failed, 0 skipped. Six new regression cases cover selection and download recovery. |
| `npm.cmd run check:semver` | 0 | All 48 archived observations matched. Version 6.3.2 passed 8/12 per round and failed examples 1, 9, 10 and 11. Version 7.8.6 passed 12/12 per round. |
| `npm.cmd run benchmark` | 0 | Candidate verdict and reason-code agreement was 64/64. The weak check had 42 false acceptances. The verifier had zero. Separately, all 15 verifier diagnostics matched. |
| `git diff --check` | 0 | No whitespace errors in the tracked diff. |

The two relocated baseline reports contained 62 file-link occurrences. The 58
broken source references now use permanent GitHub links checked against the
local baseline commit and its source line numbers. The four relative links to
adjacent reports and raw evidence still resolve locally. The measurements and
raw JSON were preserved.

Across the dashboard documentation and added Markdown references, 81 link
occurrences were checked and zero were broken. Permanent GitHub targets were
verified locally against the pinned Git tree.

Subsequent task records are in the [project task log](../../tasks.jsonl).

## Limitations

- Measurements used nine historical demonstration reports.
- Performance measurements used Windows loopback HTTP.
- Browser rendering and deployed network speed were not timed.
- Cold-cache memory observations increased in some samples.
- Opening every report requires additional HTTP requests.
- CPU, concurrent load and long-term memory were not established.
- Browser mobile checks used emulated viewport dimensions.
- These results do not establish production performance.
- Hosted CI and deployment for this change remain pending.

## Supporting evidence

- [Performance comparison](COMPARISON.md)
- [Raw measurements](RESULTS.json)
- [Implementation task records](evidence/tasks.jsonl)
- [Independent baseline audit](../baseline/PERFORMANCE-AUDIT.md)
- [Baseline measurements](../baseline/PERFORMANCE-BASELINE.json)
- [Usability findings](../baseline/USABILITY-FINDINGS.md)
