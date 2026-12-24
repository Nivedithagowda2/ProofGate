# ProofGate evidence guide

Try the [dashboard](https://proofgate-yi13.onrender.com/). Select the reviewed five-patch run beginning e16b67d1 for the historical demonstration. On a ₹1,000 cart, disabled.js never gives the discount. The repeat check passes because both totals are ₹1,000. With late.js, the first two totals are ₹900 and the third is ₹810.

## Three different measurements

| Evaluation | Result | Interpretation |
|---|---|---|
| First unseen coupon evaluation | 20/25 defects detected, 5/5 controls accepted | Repeat-only caught 5/25. The generator supplied labels after predictions were saved. |
| Same candidates after corrections | 25/25 defects detected, 5/5 controls accepted | We had seen the missed cases. This is a regression result. |
| Public catalog | 64/64 verdicts and reason codes, 15/15 diagnostics | Includes 5 intentional runtime errors classified as inconclusive. |

The five initial misses involved mutation of an input, reuse of the same object, a zero balance and two unsupported operations. The generator assumed input immutability and unsupported-operation preservation. We made those requirements explicit in the revised contract. All results describe synthetic cases.

[Per-candidate comparison with hashes](../public/study.json) · [Approved regression summary](reliability/regression/summary-e640013a-9bff-4512-91e9-49fca6037e5b.json) · [Approval files](reliability/approved/)

The comparison extracts the original predictions and dataset labels from the separate study archive and joins them to the final regression by ID and SHA-256. The public summary omits raw execution histories. The candidate source files for this separate study are outside the repository. The frozen public sample and the dashboard's historical records use their own settings.

## Engineering trail

| Stage | Evidence |
|---|---|
| Understand | [Problem and acceptance goals](PLAN.md) |
| Plan | [Implementation plan](../docs/implementation-plan.md) |
| Build | [Behavioral contract](../fixtures/coupon-generalization.json) and [replay](../src/replay.js) |
| Test | [Automated suite](../tests/) and [validation summary](reliability/validation-summary.json) |
| Review | [Verdict policy](../docs/verdict-reliability.md) and [merged PR 1](https://github.com/Nivedithagowda2/ProofGate/pull/1) |
| Document | [Reliability report](reliability/engineering-report.md) and [task records](tasks.jsonl) |
| Ship | [Merge b412367](https://github.com/Nivedithagowda2/ProofGate/commit/b41236763133bd58f88f976a13840c35f2fbbdca) was reported deployed on Render. Later presentation changes require their own deployment. |
| Automate | [Workflow](../.github/workflows/checks.yml) and [prior PR run](https://github.com/Nivedithagowda2/ProofGate/actions/runs/51636644572) |

[Codex session measurements](codex/actual-session-usage.json) and [effort experiment](reasoning-study/REASONING-STUDY.md) cover different sessions. One run per setting gives exploratory observations. Cached input counts are included in aggregate usage. Per-task settings and usage were sometimes unavailable. [Earlier index](INDEX.md) describes a development snapshot.

## Reproduce locally

Use Node 24 and run these from the repository root in a trusted checkout.

~~~powershell
npm ci
npm test
npm run benchmark
npm run showcase
npm start
~~~

The showcase creates an automated sample. To inspect the archived human-approved settings, open a second PowerShell window at the repository root.

~~~powershell
New-Item -ItemType Directory -Force -Path .proofgate | Out-Null
Copy-Item .\evidence\reliability\approved\*.json .\.proofgate
node src/review.js --inspect b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39
npm run showcase -- ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d
~~~

Refresh the dashboard. This runs five trusted demonstration fixtures using the approved settings. The study panel remains fixed. Local reviewer labels are unauthenticated. Child processes do not safely isolate untrusted code.
