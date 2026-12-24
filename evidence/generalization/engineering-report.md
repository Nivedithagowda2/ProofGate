# ProofGate V3 behavioral verification

Work was performed on `improvement/heldout-generalization` at `c08c68babaf82fcc313c73fa4d91a9f41e646f6c`. The [validation summary](validation-summary.json) records the pending draft, public sample IDs, case identities, reason codes, counts and diagnostic outcomes. Local artifacts under `.proofgate` are ignored by Git.

## Before and after

| Measurement | Before | Final |
| --- | --- | --- |
| Jest | 60/60 in 5 suites, 20.01 s | 75/75 in 6 suites, 21.115 s |
| Coupon schedule | 17 × 9 × 2 = 306 | 20 × 15 × 2 = 600 |
| Valid unknown operation on fresh 125 | undefined value, applied true | 125, applied false |
| Public benchmark | No baseline run this session | 64/64 expected verdicts and codes |
| Verifier diagnostics | No baseline run this session | 15/15 matched |

Node v24.16.0, npm 11.13.0 and Jest 30.5.2 were used. PowerShell blocked the npm script wrapper, so commands used `npm.cmd`. The lockfile install was `npm.cmd ci --no-audit --no-fund`. Jest times are observed console measurements. Overall duration, model settings, usage and human review metadata remain unavailable.

## Eight stages

1. **Understand** — Read AGENTS.md and all four proposal files. Inspected the contract, generated Jest suite, instrumentation, evidence gate, approval, public sample benchmark and dashboard. Direct calls to original and correct independently reproduced the unsupported-operation defect with both proposed names on an unredeemed cart worth 125.
2. **Plan** — Retain the 17-input contract and select the additional behavior through an optional contract field. Keep the supplied nine comparisons, the old interleaving boundary and all 20 retry states. The [behavior notes](../../docs/behavior-generalization.md) explain the additional requirements introduced after the earlier evaluation.
3. **Build** — Guard unsupported operations in original and correct. Preserve the intentional duplicate discount. The public correct alternative had ignored its operation parameter, so it now guards its rule. Deliberately faulty catalog implementations and expected outcome mappings were left intact. The API accepts zero and now reports the first redemption flag. Its test checks the added field alongside all earlier totals.
4. **Test** — Run the baseline and final suites and the public benchmark. The first targeted test run produced one unexpected Inconclusive result because a synthetic delayed increment crossed the safe-integer limit. The test fault now clears a returned flag to isolate delayed mutation without invalid arithmetic. The validator retained its bounds. A final run included copied-input divergence and impossible same-reference histories.
5. **Review** — Engineering checks validated all 20 totals independently, the unchanged 17-pair prefix, draft integrity, exact training histories and matching rounds. The public samples were frozen as examples before catalog execution. This stage included no human approval.
6. **Document** — Record the schedule, evidence format, separate diagnostic results, limitations and exact review procedure here and in the linked files. Tasks were appended using `node src/log.js`.
7. **Ship** — Prepared the local review draft below. Human review is pending. No human-approved freeze, commit, push, merge or deployment occurred.
8. **Automate** — Added regression coverage to the existing Jest command and selected the expanded contract for the public coupon sample. The other four contract kinds still use 48 comparisons per complete implementation. No automatic approval or external evaluation was configured.

## Evidence and outcomes

The review draft was created with `node src/cli.js draft coupon fixtures/coupon-generalization.json`. Each training fixture produced 300 comparisons in each of two rounds. The original passed every first redemption and both original-state replay sequences. Its retry differed for 15 of 20 amounts per round. The five fixed points were 0, 1, 4, 5 and 6. At 1000 the first three observed totals were 900, 810 and 729. Only valid retries explain the baseline discrepancies. In both unsupported sequences the first five calls agreed and the last coupon retry diverged at the same 15 amounts. The disabled training fault passed weak equality on all 40 observations and failed all 40 first redemptions.

The final public report was `.proofgate/benchmark-a964c33a-c3a5-4390-90e4-97d2ccae9b5b.json`. Of 64 candidates, 10 passed, 49 were Blocked with `assertion_failure`, and the five throwing fixtures were Inconclusive with `runtime_exception`. No candidate departed from the existing expected verdict or code. A direct historical verdict comparison was not performed. Weak equality alone accepted 44 faulty cases. Full verification accepted zero expected failures. All 15 separate diagnostic cases matched.

The coupon run had 15 complete candidates with 600 comparisons each, plus the original with 600. The throwing candidate produced no complete evidence. Both correct implementations passed. These are known local regression cases. No independent generalization estimate was made and no external held-out data or historical predictions were used.

Historical reports remain available to the dashboard. Changed runner fingerprints require new drafts for fresh execution. Expanded reports are larger because they store complete reference histories. The dashboard was checked with the existing scripted DOM and HTTP tests. No manual visual review is claimed.

## Human decision

From the repository root, inspect the exact draft and the full histories in PowerShell.

```powershell
$draft = '9978e8c33fc78a21c598571e9f4a9f6a7d7c5b39dec69bc7a3ba223ee63806e4'
npm.cmd run review -- --inspect $draft
Get-Content -Raw -LiteralPath ".proofgate/draft-$draft.json" | Out-Host -Paging
```

Check the operation set, expected totals, input and result preservation, copy semantics, all scheduled calls, and training failure locations. If the reviewer accepts this exact draft, that person can run the following commands.

```powershell
$reviewer = Read-Host 'Reviewer name'
node src/cli.js approve $draft "$reviewer" --approve
```

If changes are needed, create a fresh draft and review its new ID. Leave previous records unchanged.
