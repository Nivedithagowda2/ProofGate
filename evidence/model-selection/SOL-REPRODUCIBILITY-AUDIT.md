# ProofGate V3 reproducibility audit

The requested clean-worktree checks reproduced the public benchmark and the archived independent repair at `0d3cc9d32f07cf7b8607354dde8219ac856b7233`. Jest passed 125 tests across 8 suites. All 1,200 repair comparison records matched the archive.

## Environment and installation

The initial Git status was `## HEAD (no branch)`, with no changed or untracked files and no `node_modules`. No pre-existing ignored ProofGate records were observed in the initial check. This run used Windows x64 build 10.0.26200, PowerShell 5.1.26100.8737, Node v24.16.0, npm 11.13.0, and Jest 30.5.2. The package declares Node 22 or newer and the evidence guide uses Node 24. Installation requires the tracked lockfile and access to the configured npm registry or cache. [Package manifest](../../package.json) · [Lockfile](../../package-lock.json) · [Evidence guide](../../evidence/START-HERE.md)

PowerShell blocked the `npm.ps1` shim. The commands below used `npm.cmd` without changing execution policy. Installation added 346 packages. npm reported deprecation warnings for `glob@10.5.0` and `glob@13.0.7`. Installation had zero failures. The install disabled npm audit and funding output, and dependency versions stayed fixed.

## Commands and measurements

Elapsed times are local wall-clock measurements. Jest separately reported 61.988 seconds and the Node test runner reported 153.8462 milliseconds.

| Command or step | Exit | Elapsed | Outcome |
| --- | ---: | ---: | --- |
| `npm.cmd ci --no-audit --no-fund` | 0 | 35.344 s | 346 packages added |
| `npm.cmd test` | 0 | 63.883 s | 8 suites passed, 125 tests passed, 0 failed |
| `npm.cmd run benchmark` | 0 | 137.595 s | 64 candidate agreements and 15 successful verifier diagnostics |
| `node --test evidence/independent-repair/repair-checks.cjs` | 0 | 0.277 s | 5 passed, 0 failed, 0 skipped, 0 suites reported |
| Restore and hash both approved files | 0 | 0.477 s | Both copies matched the archived files byte for byte |
| `node src/cli.js verify ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d evidence/independent-repair/candidate.js` | 0 | 6.093 s | Checks passed |

## Public benchmark

**Candidates.** All 64 verdicts and reason codes matched expectations. The verifier passed 10, blocked 49 and classified 5 intentional runtime exceptions as inconclusive. There were zero verifier false acceptances and 42 weak-check false acceptances. All 64 source digests, verdicts, reason codes and weak-check flags matched the tracked reliability summary by contract kind and candidate name.

**Verifier diagnostics.** All 15 diagnostic cases produced the expected outcomes. All 15 diagnostic records matched the tracked summary. The benchmark generated its own unapproved samples before catalog evaluation, as implemented by the benchmark command. [Historical validation summary](../../evidence/reliability/validation-summary.json) · Local benchmark output (local execution artifact: `.proofgate/benchmark-bed9ddac-24e0-484b-a6e5-b3532b88f6c4.json`)

## Independent repair

From the repository root, I followed the evidence guide's restoration procedure by copying the two tracked approved files into ignored `.proofgate`. I checked both destination paths first, used exclusive copies and confirmed matching file hashes. No new approval or freeze was performed for the repair. The draft hash matched its filename and the frozen record's draft reference. The frozen record's computed identity was `ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d`. Both run bundles matched the approved bundle. [Restoration guide](../../evidence/START-HERE.md#reproduce-locally) · [Approved draft](../../evidence/reliability/approved/draft-b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39.json) · [Frozen contract](../../evidence/reliability/approved/frozen-ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d.json)

| Measurement | Archived | Observed |
| --- | --- | --- |
| Inputs | 20 | 20 |
| Rounds | 2 | 2 |
| Behavioral checks per input per round | 15 | 15 |
| Applications in the retry scenario | 20 | 20 |
| Comparisons per implementation | 600 | 600 |
| Original failures | 312 | 312 |
| Candidate failures | 0 | 0 |
| Verdict and reason code | Checks passed / `passed` | Checks passed / `passed` |
| Worker time | 3.250 s | 5.442 s |

The archived and observed candidate SHA-256 was `4a7c06e48befca4980f9c2563786bcb426cd18a42fce55323267a1c4dba5750a`. The original SHA-256 was `758ab7170532ac6b3b6ceb23c950f8d0438374502ea078c505bbb1f996849803`. Direct hashes of the tracked candidate and both original source copies agreed with the run records. [Candidate](../../evidence/independent-repair/candidate.js) · [Archived original source](../../evidence/independent-repair/original.js) · [Verifier original source](../../fixtures/original.js)

Joining rows by implementation, round, input index and check produced 600 matches for each implementation. There were no duplicate, missing or added identities, changed statuses or changed row payloads. The failure detail and verdict records also matched. The archived run was `0e4075e1-66f2-4beb-927a-e009777e67ff` at `2026-12-24T18:31:44.514Z`. The new run was `ce131e69-888c-4dde-818d-4a666797d4e5` at `2026-12-25T13:34:52.126Z`. [Archived run](../../evidence/independent-repair/run-59c15335cd914684c1f77e2a7a348445d0abb60c41efcd258c1fb1db9b3fb52f.json) · Local run (local execution artifact: `.proofgate/run-3232370ecaf6b93d4903615a7a9e83b6621754739bc35a76144e01842bfb374c.json`)

## Findings and limitations

- **Confirmed documentation defects.** The archived repair report names `repair.test.cjs`, which is absent. The tracked `evidence/independent-repair/repair-checks.cjs` ran successfully. The evidence guide's bare `npm` commands encounter the PowerShell execution policy on this host. [Repair report](../../evidence/independent-repair/repair-report.md) · [Tracked tests](../../evidence/independent-repair/repair-checks.cjs) · [Evidence guide](../../evidence/START-HERE.md#reproduce-locally)
- **Dependencies, files and local state.** No required dependency or tracked file was missing for the successful commands. The verifier expects restored approved files under ignored `.proofgate`. The guide documents that step for the showcase. The two raw historical benchmark files referenced by the validation summary are absent from the checkout. The tracked summary preserves the case and diagnostic records used here. [Ignore rules](../../.gitignore) · [Validation summary](../../evidence/reliability/validation-summary.json)
- **Recorded versus observed.** The earlier reliability summary records 7 suites and 123 tests. Commit `105e18d` added a study suite and updated the reliability tests, and the audited revision yielded 8 suites and 125 tests. Earlier timing and this run's timings are separate observations. Benchmark and repair outcomes agreed with the archived records at the granularity described above. [Study suite](../../tests/study.test.js) · [Reliability suite](../../tests/reliability.test.js)
- **Recommendations.** Add the full repair reproduction command and no-overwrite restoration procedure to the repair guide. Include the `npm.cmd` variant and label test totals with their tested revision.
- **Scope.** This was one local Windows x64 run on Node 24. Node 22, other platforms, cold-cache installation, hosted CI, deployment, dashboard operation and the separate external study were outside scope. Restoring and checking hashes establishes artifact identity. Reviewer identity was outside scope. No model settings or token usage were measured. [Workflow](../../.github/workflows/checks.yml) · [Study scope](../../evidence/START-HERE.md)

## Lifecycle and final Git status

Understand and Plan covered the baseline and evidence scope. Build consisted of lockfile installation and approved-file restoration. Test covered Jest, the catalog, the repair tests and frozen verification. Review compared archived and observed records. Document produced this report and the machine-readable results. Ship delivered the reports locally. Automate used the existing commands and automated artifact comparisons. Task records were written through the repository logger in the ignored runtime directory. Task log (local execution artifact: `.proofgate/reproducibility-audit/evidence/tasks.jsonl`) · [Machine-readable results](SOL-REPRODUCIBILITY-RESULTS.json)

```text
## HEAD (no branch)
?? SOL-REPRODUCIBILITY-AUDIT.md
?? SOL-REPRODUCIBILITY-RESULTS.json
```
