# ProofGate V3 verdict reliability

The public catalog kept all 64 verdicts and reason codes. Nine independent synthetic examples changed from Inconclusive to Blocked because the verifier could validate the return before a dependent call failed. A genuine retry exception remained Inconclusive. The [machine-readable summary](validation-summary.json) records the public identities, source digests, individual results, diagnostics, synthetic observations and pending draft.

## Scope and baseline

Work began at `4c7942a7c6498b01ff2a0c0ba0e658c80c21fcff`. The [previous validation summary](../generalization/validation-summary.json) supplies the test baseline and identifies the prior public benchmark. Comparisons used both public benchmark files and their linked run records. The separately reported evaluation of 23 defective implementations blocked, zero accepted, five correct implementations accepted and two inconclusive outcomes was not rerun. No external cases or labels were inspected. These measurements cannot attribute the two earlier outcomes to particular defects or predict their new verdicts.

## Findings and decisions

The previous harness read `first.value`, spread results, reconstructed JSON and passed unchecked returns back to the operation. Primitives could lose their identity during spread. Null could throw on property access. The matcher refused non-finite values and the evidence validator rejected malformed fields as unreliable observations. A dependent exception could then discard every comparison from that job, including earlier price discrepancies. JSON reconstruction could also turn a non-finite value into null.

A one-unit retry increase already failed reliably. Increasing by 100000000000000 on each retry eventually exceeded the safe range on large inputs. A subsequent input guard threw. This explained how two deterministic violations of idempotency could lead to different decisions.

The recorder now checks the returned state before reuse and stops the individual trace at a demonstrable invalid return. The verifier independently checks the prefix, operation and source bindings, typed representation, failed predicate and both rounds. It still requires every scheduled comparison and a reproducing original. An exception or missing observation cannot supply a return. The [verdict policy](../../docs/verdict-reliability.md) specifies the format, conservative exclusions and stock training history.

## Measurements

| Measure | Previous | Current |
| --- | ---: | ---: |
| Jest suites | 6 | 7 |
| Automated tests passed | 75 | 123 |
| Public candidate verdict and code agreement | 64/64 | 64/64 |
| Checks passed | 10 | 10 |
| Blocked | 49 | 49 |
| Inconclusive | 5 | 5 |
| False accepts under the full gate | 0 | 0 |
| Defective cases passing weak equality | 44 | 42 |
| Separate verifier diagnostics passed | 15/15 | 15/15 |

The final commands exited successfully on Node v24.16.0, npm 11.13.0 and Jest 30.5.2. Jest reported 37.692 seconds. The coupon schedule remains 20 inputs × 15 checks × 2 rounds, or 600 comparison records per completed implementation. A terminal comparison has a shorter call history. A failed job has no invented comparison count.

All public operation/name pairs, filenames, implementation digests, expected labels and expected codes matched. Five public `broken` cases, one per operation, threw before a completed comparison. Each retained `runtime_exception`. No public verdict required a change.

Two weak summaries moved from true to unknown. Coupon `flatDiscount` returned −99 on input 1 and had 18 stopped weak traces across the two rounds. Voucher `negativeBalance` returned −10 on input 40 and had two stopped weak traces. The prior harness could compare two equal negative totals. The new harness stops before the retry. Both already had Blocked full verdicts. No benchmark code, expectations or dependencies changed.

### Synthetic reproductions

Each example uses the same 20 coupon inputs and a guard that throws if an invalid state reaches the next call. The independent alternative uses integer arithmetic. The table covers all twelve sources in [synthetic-returns.js](../../tests/synthetic-returns.js).

| Retry behavior | Previous | Current | Evidence |
| --- | --- | --- | --- |
| Primitive, missing flag, null | Inconclusive | Blocked | The second return is observed before spreading, reading or reuse |
| NaN, Infinity, unsafe integer | Inconclusive | Blocked | Distinct canonical number tags survive JSON |
| Negative total or numeric flag | Inconclusive | Blocked | The return violates the field contract |
| Add one repeatedly | Blocked | Blocked | 900 becomes 901 and the history continues |
| Repeated increases past the safe range | Inconclusive | Blocked | The first invalid result ends the affected history |
| Throw on retry | Inconclusive | Inconclusive | No return to validate |
| Alternative implementation | Checks passed | Checks passed | Complete matching rounds |

Additional tests cover missing totals, extra properties, arrays, undefined, negative infinity, fractions, incorrect Boolean flags, a stopped first call, reserved tags, accessors, timeouts, mismatched exits, malformed prefixes, missing observations, divergent rounds, stock underflow, baseline gating, saved reports and archive display. These cases are engineering regressions. They provide no independent held-out accuracy estimate.

## Reproduction

From the repository root in PowerShell with Node 22 or newer, run the following commands. The benchmark freezes unapproved samples before loading its public catalog.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run benchmark
```

To repeat the twelve synthetic replays on the full contract, run the script below. Each implementation runs in a separate Jest process. For the before measurement, use the initial revision in a separate clean workspace with just the same synthetic helper added. Do not change an existing draft, frozen sample or historical report.

```powershell
@'
const { plan, execute } = require("./src/replay");
const { decide } = require("./src/verify");
const b = plan("coupon", require("./fixtures/coupon-generalization.json"));
const original = execute(b, { original: b.original });
for (const [name, sample] of Object.entries(require("./tests/synthetic-returns").samples)) {
  const job = execute(b, { sample });
  const result = decide(original.rows?.original, job.rows?.sample, b.spec.amounts.length,
    { original, candidate: job }, b);
  console.log(name, result.verdict, result.code, result.reason);
}
'@ | node
```

## Eight project stages

| Stage | Recorded work |
| --- | --- |
| Understand | Traced the return path through the replay, instrumentation, evidence validator and verdict gate. |
| Plan | Defined the stopped trace, mandatory evidence and independent comparison rules. |
| Build | Implemented return checks, safe snapshots, prefix verification, diagnostic categories and dashboard rendering. |
| Test | Ran the synthetic examples before and after the change, the automated suite and the public benchmark. |
| Review | Compared public source digests, identities, expectations and outcomes. Inspected the two changed weak summaries. This was engineering verification only. |
| Document | Recorded the format, reproduction steps, measurements and limitations. |
| Ship | Prepared a local draft for human review. No commit, push, approval or deployment was performed. |
| Automate | Integrated the new regressions with the existing Jest command and retained the separate benchmark diagnostics. |

## Human review required

The fresh draft was created in an isolated author workspace using the existing coupon generalization contract, runner and training inputs. Its digest and plan match the local copy. The original and disabled training jobs each recorded 300 comparisons in each round. The original had 30 failed weak comparisons and no first-use failures. The disabled fault had no weak failures and 40 first-use failures. The sample freezes used by tests and the benchmark do not authorize this draft.

Inspect the contract, both call schedules, harness, instrumentation, evidence validator and full challenge histories.

```powershell
node src/review.js --inspect b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39
Get-Content -LiteralPath src/instrument.js,src/evidence.js,src/verify.js
Get-Content -LiteralPath .proofgate/draft-b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39.json
```

Only after a human approves the inspected draft, the reviewer can run the following commands with their own name.

```powershell
$reviewer = Read-Host "Reviewer name"
node src/cli.js approve b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39 "$reviewer" --approve
```

The draft is unapproved. Any change to the runner, instrumentation, schema or arithmetic requires a fresh draft. The local `.proofgate` directory is ignored by Git. Preserve the exact draft for this review.
