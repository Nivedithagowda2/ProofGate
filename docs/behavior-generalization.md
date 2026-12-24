# Coupon behavior in ProofGate V3

The new [contract](../fixtures/coupon-generalization.json) opts into the six additional checks with `behavior: "coupon-preservation"`. This field selects the schedule explicitly. The report, rule, amounts and totals match the reviewed proposal. The previous 17-input file still selects nine checks. Other operation kinds keep six checks and a ten-application history.

## Scope added after the earlier evaluation

The earlier retry checks can miss a correct-looking total produced by mutating a caller, changing a past result or reusing hidden state. These are additional requirements for a new draft. They do not retroactively change any previous evaluation. Known public regression cases measure compatibility and regression coverage only.

The synchronous operation receives a plain cart with two enumerable fields, a nonnegative safe integer `value` and a Boolean `applied`. Valid coupon redemption sets the flag even at zero. Invalid requests, coupon retries and unsupported operations preserve both fields. Returning an unchanged reference is allowed. The fixtures recognize coupon, voucher, shipping, points and stock. The public alternative for each rule implements that one rule and preserves state for other operation names.

An original input must be reusable. Two calls on the same unchanged cart and calls on equivalent spread and JSON copies must agree with the oracle. An earlier result or an input must still have its original contents after later calls, including calls on another cart. Observations cover synchronous call boundaries. Temporary writes undone inside a call, hidden fields, asynchronous changes and nested state are outside this model.

## Arithmetic and scheduling

For each amount `x`, the contract validator computes `(9n * BigInt(x) + 5n) / 10n`. The regression test separately uses the quotient and remainder of the product divided by ten. The original and correct fixtures compute the saving with integer arithmetic. This avoids converting a large intermediate product to a Number.

The first 17 pairs retain their order. The appended pairs are 0 → 0, 4 → 4 and 9007199254740984 → 8106479329266886. The latter two complete the neighborhoods around the small and large half ties. The interleaved comparison preserves the old last-to-first pair. The retained comparison uses the entire 20-cart ring.

The original nine checks are control, weak, first, repeat, retries, independent, reconstructed, invalidAfter and interleaved. The weak check compares only the first and second totals. The retries comparison records every use from 1 through 20, including use 11.

| Additional check | Calls | Required behavior |
| --- | ---: | --- |
| immutable | 4 | Invalid then valid on the fresh cart, then invalid and valid on its redeemed result. Inputs remain unchanged. |
| replayValid | 4 | Same fresh reference twice, spread copy, JSON copy. All four redeem once. |
| replayInvalid | 4 | Same sequence with invalid requests. Every output remains fresh. |
| unsupported_unlisted | 6 | Both validity flags before redemption, redeem, both flags after redemption, then retry the coupon. |
| unsupported_unknown_action | 6 | Repeat that sequence with the other unrecognized operation. |
| retained | 7 | Redeem A, unlisted on B, invalid coupon on A, redeem B, unknown_action on A, retry B, retry A. |

The bundle binds the call order, source reference, operation and validity to its digest. Each scenario yields one ordered comparison per input per round. This contract yields 20 × 15 = 300 comparisons per round and 600 per completed implementation. The verifier derives the count from the schedule. Each row is identified by source, round, input index and check.

## Reading a failure

Open a history in the dashboard and inspect the first differing frame. Each frame contains the observed and expected states before the call, after the call, and on return. It also includes every earlier result and prior input in order. At zero-based frame k both lists have length k. Expected inputs use detached pre-call snapshots. Expected prior results use the contract. Unsupported results never become the input of later arithmetic.

An `after` difference indicates input mutation. Changes in `earlier` or `inputs` identify a write to an older object. Different outputs on equal unchanged replay inputs indicate inconsistent replay. Consistently wrong totals indicate an oracle mismatch. A failure inside an unsupported sequence may come from its final coupon retry. Check the operation on that frame before assigning a cause.

The recorder uses strict equality for structures and scalar identity for the weak check. An explicitly undefined value is encoded as `{"$undefined":true}`. Missing fields, null, a colliding tag in the source or an unsupported serialization cannot stand in for that value. The validator checks frame shapes, known reference relationships, expected targets, comparison status and agreement between rounds.

Only a complete original trace explained by reapplying the coupon on valid retries, with at least one observable retry discrepancy, authorizes a verdict. Fixed points need no spurious discrepancy. The disabled challenge must pass weak equality while failing first redemption, including at zero. Invalid evidence, runner errors, unstable rounds and invalid baselines are Inconclusive. Completed reproducible mismatches are Blocked. Candidate and baseline diagnostics remain separate.

## Review and compatibility

Use Node 22 or newer. From the repository root in PowerShell, run `npm.cmd ci`, `npm.cmd test` and `npm.cmd run benchmark` to repeat the local checks. The benchmark freezes only unapproved samples before loading the public catalog. Keep catalog files and benchmark reports out of author workspaces. The dashboard accepts existing archived reports without rewriting them. Runner fingerprints prevent reuse of old frozen bundles for new verification.

The [engineering report](../evidence/generalization/engineering-report.md) identifies the pending draft and gives the exact review commands. A reviewer must examine the full contract, call schedule, harness and training histories before approval. A change to the schema, arithmetic, instrumentation or runner requires a new draft. The command `node src/cli.js draft coupon fixtures/coupon-generalization.json` creates one without approving it.
