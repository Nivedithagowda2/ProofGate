# Integration plan for a new coupon draft

This restricted workspace contains the reference replay source but lacks its supporting modules, Jest project files and `src/log.js`. The following eight stages describe work and handoff for this proposal. Confirm the official stage names and record actual work with the project logger in the full environment. No project log entry was created here.

## 1. Establish scope

Read AGENTS.md, the local coupon contract, replay source, original and disabled training fixture. Keep the author isolated from evaluation materials. The four proposal files are unapproved. Preserve all historical artifacts.

## 2. Validate a new contract

Retain report, rule, amounts and expected. In a new version validate aligned arrays, 20 distinct nonnegative safe integer amounts for this sample, the unchanged 17-pair prefix and the three additions. Retain a maximum of 30 unique amounts for future drafts. Require safe integer expected values and recompute every entry using the final-total BigInt oracle in behavioral-requirements.md. Review schema bounds and any fixed text or sample restrictions before accepting the draft.

## 3. Register the probe

Use the proposed CommonJS export's `probe.toString()` as the draft harness with the existing four parameters and injected test and expect. Bind its exact source and contract to the draft. Require applications equal to 20 and two rounds. Preserve the nine existing names and append immutable, replayValid, replayInvalid, unsupported_unlisted, unsupported_unknown_action and retained for coupon only. Require one unique row per source, round, index and check, 300 per round and 600 per source. Reject duplicate, missing, skipped, out-of-range or unexpected rows even when counts match.

## 4. Record interpretable evidence

Retain the legacy scalar, object and history comparisons. Record a single completed toEqual comparison for each new scenario, including full actual and expected arrays and status. Bind frame positions to the documented operation, validity, cart and input origin in a versioned schedule. Validate frame counts of 4, 4, 4, 6, 6 and 7 in the order above. At zero-based frame k, earlier and inputs each have length k. Report the first differing frame and field alongside the complete evidence.

Independently derive expected starting states and results from the schedule and table. Verify expected after against actual before and expected inputs against prior actual before snapshots. Independently check each before against its prescribed state. Verify earlier against prior prescribed outputs. Recompute the comparison status using the recorded matcher semantics. Preserve undefined values distinctly from absent keys and null through a reviewed lossless encoding, especially for unknown results. Reject ambiguous or truncated evidence as a diagnostic. Check serialization, size and timeout limits with the full runner.

## 5. Check baselines

Local Node v24.16.0 smoke work checked the 17-pair prefix, uniqueness and all 20 oracle entries. A temporary in-memory test callback and Node deep strict comparison exercised the stringified probe once per supplied fixture. The initial experiment chained a malformed unknown result into arithmetic and threw. That exception was excluded from behavioral findings. The revised probe completed 300 unique comparisons per fixture, one per title. These are local observations, not Jest or instrumented replay results.

| Mismatching checks | Original, out of 20 each | Disabled, out of 20 each |
| --- | ---: | ---: |
| control, replayInvalid | 0 | 0 |
| weak | 15 | 0 |
| first, independent, replayValid | 0 | 20 |
| repeat, retries, reconstructed, invalidAfter, immutable | 15 | 20 |
| interleaved | 18 | 20 |
| both unsupported checks, retained | 20 | 20 |

Reproduce and review per-index histories in both real rounds before accepting a baseline. Require a demonstrated original retry discrepancy and the disabled fixture's weak pass with incorrect first redemption. Do not require a numerical retry difference at fixed points. An immutable failure on a retry alone does not prove input mutation. A disabled first redemption can fail an unsupported sequence even if its unknown calls preserve state. Validate the individual frames.

## 6. Classify results

Keep weak outcomes separate. Require all strong checks across all amounts and rounds for behavioral acceptance. Classify complete, reproducible strong mismatches by the observed field and step, distinguishing an incorrect total or flag, changed caller, changed earlier result, replay disagreement and unsupported transition. Consistently wrong replay totals violate the oracle without proving nondeterminism. Route round disagreements for stability review. Report syntax, exceptions, timeouts, runner inconsistencies and missing or invalid observations separately as diagnostics. Never count them as reproduced behavior or a pass. Confirm exact verdict names with the verifier owner.

## 7. Review and freeze gate

Human reviewers must confirm the operation set, state scope, numerical examples, trace semantics, baseline expectations and verdict mapping. In the full project test the new validator, recorder and runner with trusted fixtures, including missing evidence and exception paths. Use Node 22+, npm ci and npm test there after verifier changes. Only after human approval may a separate authorized process freeze a new sample with the relevant runner and dependency fingerprints. Schema, arithmetic, instrumentation or runner revisions require another draft.

## 8. Evaluate separately

After sample freezing, the evaluation owner runs npm run benchmark and the catalog outside the author workspace. Keep candidate verdicts separate from verifier diagnostics. Record actual commands, outcomes and review decisions only when they occur. No full replay, approval, freezing, evaluation or benchmark was performed here.
