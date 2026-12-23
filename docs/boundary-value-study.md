# What four missed discounts reveal

The supplementary coupon experiment used the same 12 synthetic implementations throughout. Increasing the input set from 12 to 30 exposed all four previously accepted defects. **One amount, 10000, is the only test that distinguishes the 500-unit cap.** Removing it would restore a false acceptance.

| Evaluation | Distinct amounts | Faults blocked | Faults accepted | Controls passed | Controls blocked | Inconclusive |
|---|---:|---:|---:|---:|---:|---:|
| Original coupon contract | 12 | 6/10 | 4/10 | 2/2 | 0 | 0 |
| Expanded automated sample | 30 | 10/10 | 0/10 | 2/2 | 0 | 0 |
| Expanded human-approved replay | 30 | 10/10 | 0/10 | 2/2 | 0 | 0 |

These are paired observations on a designed set. [The study script](../proofgate-study.cjs) specifies both the additional prices and candidate formulas. The approval repeats the same examples. Neither the replay nor the extra amounts establish performance on unseen patches. The [public benchmark](final-engineering-review.md) has its own 60 cases and denominators.

## Where the verdicts changed

Original amounts in execution order were 1000, 2000, 750, 125, 1, 5, 14, 16, 99, 101, 555 and 999. The expansion appended 2, 3, 4, 6, 7, 8, 9, 10, 49, 50, 100, 500, 1999, 2001, 4999, 5000, 5001 and 10000. The earlier amounts and expected totals were preserved.

The table counts distinct amounts with a failed first application in one round. Both rounds agreed. Each example gives input, expected total and observed total in that order.

| Candidate | Original misses of the expected total | Expanded misses | Example |
|---|---:|---:|---|
| minimum10 | 0 | 4 | 6 → 5, got 6 |
| cap250 | 0 | 4 | 4999 → 4499, got 4749 |
| cap500 | 0 | 1 | 10000 → 9000, got 9500 |
| ignoreAbove5000 | 0 | 2 | 5001 → 4501, got 5001 |
| minimum100 | 3 | 10 | 14 → 13, got 14 |
| floor | 6 | 11 | 125 → 113, got 112 |
| ceiling | 3 | 10 | 16 → 14, got 15 |
| roundedSaving | 3 | 3 | 125 → 113, got 112 |
| leftDigit | 9 | 21 | 125 → 113, got 108 |
| percentage | 10 | 21 | 1000 → 900, got 850 |
| normal | 0 | 0 | 125 → 113, got 113 |
| integer | 0 | 0 | 125 → 113, got 113 |

Every candidate guards against a second application. Weak equality passed for all 12, including every faulty formula. First-application checks alone separated these labels on the expanded set. This experiment measures price coverage, with no evidence of additional sensitivity from longer sequences here.

## Rounding and boundaries

For nonnegative integer prices the rule rounds the final total half up. The validator computes `(9n * x + 5n) / 10n` with BigInt. I cross-checked every expected total using `x - floor((x + 4) / 10)` on these small numbers. Rounding the saving instead gives 125 − 13 = 112 where 112.5 must become 113. All three tie inputs (5, 125, 555) already existed.

- At 1 through 5, correct rounding leaves the price unchanged. The first observable saving is at 6. Only 6 through 9 expose minimum10.
- At 4999, 5000 and 5001 the correct saving is 500. The strict cutoff breaks immediately above 5000. A 500 cap still agrees there.
- A cap of C first changes the answer at 10C + 6. The suite catches cap250 at 4999, 5000, 5001 and 10000 but skips 2505/2506 and 5005/5006. Those adjacent pairs would locate both transitions precisely.
- The schema permits zero and up to 30 examples. For a future separately reviewed contract, cover zero, the cap transitions and the upper numeric range. Keep the present freeze intact.

**Scope of the controls.** At the schema-valid input 9007199254740986, exact arithmetic gives 8106479329266887. Direct Node evaluation of both `Math.round(x * 0.9)` and `Math.floor((9 * x + 5) / 10)` gave 8106479329266888. The second expression also uses floating-point Number arithmetic. This separate calculation is outside the recorded runs. The two controls are correct on the study inputs only. The original uses the same floating-point multiplication, so an incorrect first total there would prevent isolation of the repeat defect and yield an inconclusive gate.

See the [execution and integrity record](../evidence/final-review.md) for the approval chain and replay method.
