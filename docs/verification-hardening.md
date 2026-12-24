# Coupon verification hardening in ProofGate V3

The original 12-price verifier accepted four known faulty implementations. The updated harness blocked the same four files at the same prices. The [engineering report](../evidence/hardening/engineering-report.md) separates those measurements from the larger sample and from human approval, which remains pending.

## What the old suite missed

Start a cart at 1000 with `applied: false`. Apply a valid coupon once. Each fixture returned 900 with the flag set. The original weak check compared only the first two totals. The stronger checks also missed these cases.

| Fixture under `fixtures/evaluation/` | How to reproduce after first use | Observed fault | Gap in the original probe |
|---|---|---|---|
| `identity.js` | Serialize the returned cart to JSON, parse it and apply again | 810 | Every retry reused the returned object. A WeakSet masked the missing state check. |
| `shared.js` | Keep cart A, process a fresh 2000 cart B and read A again | A became 1800 | The probe discarded the first result and reused the same price. Both carts could share one result object. |
| `reset.js` | Send an invalid request using the redeemed cart | 900 with the flag cleared | The invalid control only used a fresh cart. |
| `eleven.js` | Continue valid applications through use 11 | 810 on use 11 | The trace ended after use 10. |

Each operation should leave A at 900 with `applied: true`. The recorded [before measurements](../evidence/hardening/baseline.json) include hashes, observations and reason codes. These are synthetic engineering regressions. No independent held-out evaluation was performed.

## Arithmetic

The schema accepts nonnegative safe integers. Multiplication by 0.9 can round a fractional intermediate prematurely. Multiplication by 9 can also leave the exact integer range before division. Check the counterexample in Node with

```powershell
node -e "const x=9007199254740986n; console.log((9n*x+5n)/10n, x-(x+4n)/10n, Math.round(Number(x)*0.9))"
```

The two exact forms yield 8106479329266887. The floating-point expression yields 8106479329266888. The independent contract oracle computes the rounded final amount using BigInt. The live original and repair subtract the integer saving `(BigInt(value) + 4n) / 10n`. A half tie rounds the saving down, which rounds the total up. Only the bounded whole-unit saving converts back to Number. Neither fixture imports the oracle. The original still ignores redemption on a valid retry.

The [proposed contract](../fixtures/coupon-hardening.json) retains the 12 earlier prices and adds 6, 15, 9007199254740985, 9007199254740986 and 9007199254740991. Prices such as 1 and 5 verify the flag even when the price stays unchanged. The shop endpoint keeps its existing 1–1000000 limit.

## Reading a current report

The frozen plan records check names and application count. Each input gets one comparison per check in each of two rounds. The coupon plan schedules 17 × 9 × 2 = 306 comparisons per revision. Voucher, shipping, points and stock retain six checks and ten uses.

| Check | Evidence for one coupon input |
|---|---|
| `control` | Fresh state after an invalid request |
| `weak` | Second total compared with the first observed total |
| `first`, `repeat` | Full state after one and two valid applications respectively |
| `independent` | A second fresh cart at the same price |
| `retries` | Snapshots of uses 1 through 20, including application 11 |
| `reconstructed` | Retry of the JSON-serialized and parsed first result |
| `invalidAfter` | State before invalid use, prior reference after that call, returned state, then valid retry |
| `interleaved` | A, then A and B after processing B, then both after retrying A, then both after retrying B. B uses the next distinct input with wraparound. |

Each trace uses a single matcher to preserve every snapshot. Instrumentation rejects duplicate comparisons. The runner matches Jest outcomes to observations and checks the exit status. Evidence validation checks paired rounds, trace lengths, operands, status agreement and contract targets. Only the weak target comes from the observed first total.

The original must reproduce the duplicate application reliably. Failed weak, repeat and retry checks must coincide by input. The coupon baseline must also match the repeated arithmetic at every step and preserve both carts except for valid duplicate applications. An unrelated failure, a missing comparison, an exception or an unstable original leaves the verdict **Inconclusive**. Inspect `diagnostics.baseline` and `diagnostics.candidate` separately. A candidate mismatch can still be reported when the baseline prevents a block.

The dashboard uses the saved schedule and falls back to five or six checks for historical runs. Older plans stay readable. Attempting to evaluate with a stale freeze requires a fresh draft.

## Running and reviewing

Use trusted local fixtures with Node 22 or later. Run from the repository root.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run benchmark
npm.cmd run showcase
```

The benchmark freezes unapproved samples before reading the catalog. The automated tests and showcase also use explicit samples. For a fresh interactive review run `npm.cmd run review -- fixtures/coupon-hardening.json`. For the exact staged draft, follow the [review commands](../evidence/hardening/engineering-report.md#human-review). Keep evaluation files, labels and reports outside any test-author workspace.

Testing through application 20 cannot prove unlimited retry correctness. The traces cover a finite set of prices, adjacent pairs and request sequences. Two matching rounds can miss intermittent faults. JSON reconstruction covers plain cart data. This local runner does not sandbox untrusted programs or authenticate a reviewer.
