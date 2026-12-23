# Synthetic evaluation results

Local runs on Node 24.16.0, npm 11.13.0 and Windows. The archived baseline and a fresh baseline run agreed.

| Measure | Original | Updated |
| --- | ---: | ---: |
| Jest tests passed | 10/10 | 35/35 |
| Candidate decisions matching labels | 20/20 | 60/60 |
| Correct candidates accepted | 5/5 | 10/10 |
| Faulty candidates blocked | 10/10 | 45/45 |
| Faulty candidates accepted by weak equality | 10/10 | 40/45 |
| Faulty candidates accepted by full gate | 0 | 0 |
| Runtime failures inconclusive | 5/5 | 5/5 |
| Separate verifier diagnostics | Unmeasured | 10/10 |

The **70 evaluations** comprise 60 candidate replays and ten diagnostics. The same 20 original decisions still agree. The new summary also requires matching reason codes. The five retry faults change totals on repeat and therefore fail weak equality. The other 40 incorrect cases pass it.

Each rule retains disabled, constant, correct and throwing implementations. Each adds an alternative, shared state, accepted invalid requests, unguarded retries and four domain faults.

| Rule | Domain faults |
| --- | --- |
| Coupon | Wrong percentage, truncation, flat saving, capped saving |
| Voucher | Negative balance, rejection of a small balance, wrong face value, double debit |
| Shipping | Double charge, free threshold, percentage fee, reversed fee |
| Points | Overwrite, zero balance exclusion, cap, tier multiplier |
| Stock | Wrong quantity, restocking, halving, minimum batch |

Six diagnostics cover extra fields, duplicate inputs, fractions, blank rules, incorrect arithmetic and unequal lengths. Four cover absent, partial, duplicated and changing evidence. The catalog and labels were reviewed in this engineering pass. No human approval or blind external evaluation is claimed.

The five recorded verification batches summed to 46,400 ms across 65 Jest jobs, excluding draft training and CLI overhead. Per-process startup and synchronous report reads are performance concerns. Keep revision isolation when optimizing. These timings describe one local run.

See the [machine report](../evidence/assessment/benchmark-c2e20424-1bb6-4f11-879c-d46296f1de85.json), [test results](../evidence/assessment/tests.json) and [local smoke record](../evidence/assessment/smoke.json).
