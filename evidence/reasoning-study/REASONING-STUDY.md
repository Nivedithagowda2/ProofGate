# ProofGate V3 - Reasoning Effort Study

## Objective

Evaluate how reasoning effort affects the quality of
a bounded software verification assessment.

## Experimental design

Date: 24 December 2026

Source revision:
aa532423cccc0362e6d5bc9de5eef12cd556c613

Model: GPT-6.3 Astra

Three separate Codex sessions were conducted using
Low, Medium and High reasoning settings.

Each session received the same assessment task,
source revision, permitted files and read-only
engineering constraints.

Previous experiment findings were excluded from
the assessment instructions.

Low and Medium settings were confirmed through
session status screenshots. High was requested
through the CLI configuration.

## Recorded measurements

| Metric | Low | Medium | High |
|---|---:|---:|---:|
| Uncached input | 13875 | 18826 | 21053 |
| Cached input | 77363 | 156458 | 276571 |
| Output tokens | 6629 | 9776 | 10885 |
| Reasoning tokens | 22 | 195 | 1828 |
| Total excluding cache | 20504 | 28602 | 31938 |
| Total including cache | 97867 | 185060 | 308509 |
| Findings reported | 4 | 5 | 5 |
| Repository modifications | 0 | 0 | 0 |

Reasoning tokens are included within output tokens.
They are not added a second time.

Medium measurements were normalized from the recorded
session counters. Low and High measurements were
obtained from CLI usage summaries.

These measurements do not represent billing costs.

## Findings comparison

| Finding | Low | Medium | High |
|---|---|---|---|
| Correct fixture arithmetic | Yes | Yes | Yes |
| Original fixture arithmetic | Yes | Yes | Yes |
| Shared mutable cart state | Yes | Yes | Yes |
| Invalid request after redemption | No | Yes | Yes |
| Delayed eleventh application | No | Yes | No |
| Object identity dependent retries | No | No | Yes |

The table tracks explicitly identified findings in
the supplied assessments.

## Engineering interpretation

Low identified common arithmetic and state-management
issues using the fewest recorded noncached tokens.

Medium identified delayed application behavior and
invalid-request state preservation risks.

High contributed object-identity analysis and deeper
numerical investigation.

The sessions produced complementary findings.

## Reasoning effort selection

Low is a reasonable starting point for bounded
preliminary inspection.

Medium is appropriate for routine regression
investigation and implementation review.

High was selected for the subsequent engineering
hardening task because it involved interacting
verification components, numerical correctness,
state transitions and evidence integrity.

## Engineering outcomes

Four synthetic regression implementations exposed
verification weaknesses.

| Regression | Before | After |
|---|---|---|
| Identity-dependent retry | Accepted | Blocked |
| Shared mutable state | Accepted | Blocked |
| Invalid-request reset | Accepted | Blocked |
| Eleventh application | Accepted | Blocked |

## Validation

| Measurement | Before | After |
|---|---:|---:|
| Automated tests | 37 | 60 |
| Benchmark agreement | 60/60 | 64/64 |
| Diagnostics passed | 10/10 | 15/15 |
| Coupon checks per input | 6 | 9 |
| Retry applications | 10 | 20 |

The updated verification settings were reviewed
and frozen by the human reviewer.

Approved frozen identifier:

5b7e311105b6dc8707eaf772d1debb1779d5f363f19496bd157096791e347c83

## Limitations

- One assessment was performed per reasoning setting.
- The experiment is exploratory.
- Session context and caching may influence measurements.
- Reported finding counts do not independently establish quality.
- No universal model superiority is claimed.
- The four regression fixtures are known examples.
- Independent held-out evaluation remains separate.
- Historical frozen evidence was preserved.
- Raw session logs remain private.

## Conclusion

The experiment informed concrete engineering decisions
and resulted in stronger verification coverage.

Different reasoning settings contributed complementary
findings. Future reasoning-effort selection should
consider task complexity, validated findings and
resource consumption.
