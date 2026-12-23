# ProofGate V3 limitations and priorities

## Before submitting the supplementary result

1. **Package the evidence.** At review start, Git showed [proofgate-study.cjs](../proofgate-study.cjs) and [the study directory](../evidence/price-study-viFJUB/) as untracked. The script calls load on an existing baseline freeze in ignored `.proofgate/`. A checkout of the reviewed HEAD lacks that prerequisite. Include the study files and selected original draft and freeze JSONs identified in the [review record](../evidence/final-review.md) in the submission package. Preserve their bytes and explain the local lookup path. Do not publish the entire working directory.
2. **Label approvals precisely.** The README links an earlier archive in evidence/approved. The V3 showcase includes a separate 12-price approval. The supplementary 30-price approval is in the study directory. The server scans neither that directory nor files named approved-run-*. A local run-* copy may appear. Avoid promising the hosted UI contains the supplementary result without checking the deployed data.
3. **Limit the claims.** No clean-context transcript establishes independence across the full development history. The study co-locates input choices and fault formulas, and repeats the same candidates. Avoid claims of unseen accuracy, general superiority to regression suites, authenticated review, or measured model efficiency.

## Where the gate can be wrong

| Risk | Mechanism | Recommended follow-up |
|---|---|---|
| False acceptance | A lookup table, a defect on use 11, invalid requests after success or interleaved carts can escape the fixed traces. The independent check uses two fresh states at one amount. | In future separately reviewed work, preselect unseen faults and varied state sequences, then evaluate once after freezing. |
| False rejection | A valid implementation under a broader API may return additional metadata, use fractional currency or follow another tie policy. Exact expected object comparisons and the fixed arithmetic can disagree with that API. | Agree the state shape, units, rounding point and numeric range before interpreting a block. The rule text is checked for content, not parsed into semantics. |
| Inconclusive outcome | A non-reproducing original, timeout, exception or incomplete evidence cannot support a verdict. Two identical rounds do not rule out intermittent behavior. | Preserve failure codes and investigate the runner or baseline separately. Never count these as detections. |
| Numeric range | The schema accepts safe integer inputs whose intermediate products lose precision in Number implementations. Additive rules can exceed the allowed output range. The public cart endpoint has a narrower 1–1000000 range. | Define per-rule bounds and review exact arithmetic before extending the claims. See [measured counterexample](boundary-value-study.md). |

## Execution, integrity and dependencies

- Candidate evaluation uses separate synchronous Jest children, temporary directories, a 30-second job timeout and an output buffer limit. Both rounds share a child with module resets. Draft challenge variants also share a child. Filesystem, environment and network access are not isolated by these controls. Restrict execution to trusted local synthetic code. For wider use, isolate privileges, network, secrets and resource limits.
- The runner cross-checks Jest results, captured comparisons, counts and exits. Serialization converts some exceptional values to strings. The decision helper trusts the supplied status, and the dashboard checks structure without recomputing report hashes. Keep the raw records and independently verify digests before relying on an exported report.
- The freeze binds the original, harness, runner files, lockfile, Jest version and settings. Node version is recorded per job. OS and installed package contents are outside the freeze. A local reviewer string and a content digest cannot prove identity or prevent replacement of an entire evidence chain. Preserve a separately trusted manifest for future releases.
- [Archived npm audit](../evidence/v3/audit.log) reports **18 moderate findings** involving glob and minimatch dependency paths. This is historical evidence. Offline installation also warned about glob 10.5.0 and 13.0.7. All 377 lock entries with resolved URLs used the npm registry over HTTPS and carried integrity metadata. Integrity checks do not establish vulnerability status. No fresh advisory query or dependency change was made.
- Jest is a runtime dependency of the verifier. Assess reachable dependency paths, review compatible fixes and rerun verification before broader use. CI uses read-only contents permission and disables checkout credential persistence, but references actions by major tags. Consider immutable action revisions and reviewing uploaded records for sensitive content. The Docker smoke step limits networking only for that step.

Any future change to arithmetic, schema, instrumentation or runner requires fresh drafts and review. Preserve all current freezes.
