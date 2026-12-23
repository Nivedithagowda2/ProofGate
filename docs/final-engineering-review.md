# ProofGate V3 final engineering review

**Ready for a controlled demonstration. Package the supplementary evidence before relying on it in a repository submission.** The strongest result is a concrete explanation of why a repeat-only test can accept a broken fix. The most important qualification is that all measured candidates are synthetic and the evaluation design is public.

## Public benchmark

The fresh run agreed with the archived [60 cases](../evidence/v3/benchmark-b9a82472-ed26-4546-aea6-c9d09384e52b.json) on verdict and reason code in every case. Each of five operations contributes 12 candidates, using four amounts per operation. Two rounds of six checks schedule 48 comparisons per revision when execution completes.

| Expected class | Cases | Observed disposition |
|---|---:|---|
| Deliberately wrong | 45 | 45 blocked by completed assertions, 0 accepted |
| Correct controls | 10 | 10 passed, 0 rejected |
| Throwing fixtures | 5 | 5 inconclusive with runtime_exception |

Weak equality accepted 40/45 faulty cases (88.89%). The gate accepted 0/45. **Verifier diagnostics scored 10/10 separately** across six contract checks and four evidence checks. The 37 Jest tests are a third measure. No error counts as a reproduced bug.

The [supplementary study](boundary-value-study.md) varies one coupon contract across 12 fixed implementations. Four faulty formulas escaped on 12 prices and none escaped on 30. The approved run confirmed the expanded results. Pooling these outcomes with the public benchmark would double-count related behavior.

## What the evidence supports

The harness validates the first result against an arithmetic oracle, checks invalid input and fresh carts, and follows ten applications. The earlier [late fixture record](../evidence/v3/before.json) contains 120 passing comparisons. The V3 showcase observes 900, 900, 810 at the first three uses of a 1000 cart. The sequence check directly addresses a known gap. The late fixture is separate from the public catalog.

The proposal command prepares a prompt in a temporary directory. The author module challenges the original and disabled fixture before the benchmark loads the catalog for evaluation. Disabled is also scored in the benchmark, and the public catalog shares templates. Separation by code path supports repeatability. Historical context isolation and independent selection of faults remain unverified. Session 001 contains illustrative tests and six defect proposals. It does not establish the provenance of every final contract value.

## Challenge assessment

My engineering estimate is **79/100** under the supplied weights. No official judging or undocumented model choices are assumed.

| Criterion | Score | Basis and main deduction |
|---|---:|---|
| Lifecycle coverage and depth | 27/30 | All eight stages have records. Hosted execution and deployment revision lack linked evidence in the reviewed files. |
| Codex capability use and fit | 21/25 | Concrete proposals, CLI authoring path, regression design and recorded development tasks fit the problem. Traceability from a specific session to the final approved proposal is partial. |
| Model and reasoning-effort discipline | 9/20 | Session labels and one usage record exist. Most rationale describes availability. No measured comparison of effort settings, cost or quality by task. |
| Working result and engineering craft | 13/15 | Fresh tests, benchmark and exact replay succeeded. Local-only approval dependencies and large-number behavior limit reproducibility and scope. |
| Problem worth solving and originality | 9/10 | The disabled and delayed fixes demonstrate a recognizable review failure. Combining challenged tests, frozen criteria and explainable abstention is useful. Real patch utility remains unmeasured. |

## Lifecycle evidence

| Stage | Evidence and interpretation |
|---|---|
| Understand | README demonstrates how a disabled discount passes equality. |
| Plan | AGENTS.md and the implementation plan define trust boundaries, review and verdict criteria. |
| Build | CLI, validated contracts, Jest instrumentation, dashboard and review prompt implement the workflow. |
| Test | Unit, integration and simulated DOM checks plus the public benchmark and separate coupon study support the claims above. |
| Review | Archived approvals, digest checks and the third-use regression show concrete review outcomes. Local labels do not authenticate reviewers. |
| Document | README, evidence guides, session files and task records explain scope. Distinguish earlier approvals from the 30-amount run. |
| Ship | README links a deployment and the user reports it is deployed. Earlier logs describe local packaging. The reviewed artifacts do not tie a hosted deployment to this commit. |
| Automate | checks.yml configures Node 24, tests, showcase, benchmark, artifact upload and Docker smoke checks. It omits the supplementary study. No hosted or Docker run was verified here. |

For submission, include the [audit trail](../evidence/final-review.md), preserve original files and attach existing CI and deployment revision links if available. For future sessions record actual model selection, effort rationale and measured usage when exposed. The [limitations](final-limitations.md) explain why production safety, general accuracy and comprehensive model optimization would overstate the evidence.
