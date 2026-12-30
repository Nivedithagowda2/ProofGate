# ProofGate evidence guide

Try the [dashboard](https://proofgate-yi13.onrender.com/). Select the reviewed five-patch run beginning e16b67d1 for the historical demonstration. On a ₹1,000 cart, disabled.js never gives the discount. The repeat check passes because both totals are ₹1,000. With late.js, the first two totals are ₹900 and the third is ₹810.

## Dashboard update · PR #8

[Validation](performance/after/VALIDATION.md) records 166 passing tests across 10 suites, up from 125. In **Search runs**, enter `7b25e532` to find the reviewed coupon example. Choose **Download selected evidence** to export its report. Render may show a wake-up screen first.

The [recovery session record](performance/after/codex-usage.json) documents **GPT-6.2 Sol, medium effort** for conflict recovery and link corrections. It covers the work described in [task log](tasks.jsonl) rows 57–64 at `4cc7540`. The 27 tool calls and 49,809 tokens excluding cache apply to the whole session. The [earlier implementation log](performance/after/evidence/tasks.jsonl) has no verified model or effort attribution.

## Three different measurements

| Evaluation | Result | Interpretation |
|---|---|---|
| First unseen coupon evaluation | 20/25 defects detected, 5/5 controls accepted | Repeat-only caught 5/25. The generator supplied labels after predictions were saved. |
| Same candidates after corrections | 25/25 defects detected, 5/5 controls accepted | We had seen the missed cases. This is a regression result. |
| Public catalog | 64/64 verdicts and reason codes, 15/15 diagnostics | Includes 5 intentional runtime errors classified as inconclusive. |

The five initial misses involved mutation of an input, reuse of the same object, a zero balance and two unsupported operations. The generator assumed input immutability and unsupported-operation preservation. We made those requirements explicit in the revised contract. The three measurements above cover synthetic cases.

[Per-candidate comparison with hashes](../public/study.json) · [Approved regression summary](reliability/regression/summary-e640013a-9bff-4512-91e9-49fca6037e5b.json) · [Approval files](reliability/approved/)

The comparison extracts the original predictions and dataset labels from the separate study archive and joins them to the final regression by ID and SHA-256. The public summary omits raw execution histories. The candidate source files for this separate study are outside the repository. The frozen public sample and the dashboard's historical records use their own settings.

## Engineering trail

For the local dashboard changes, see the [selection and API guide](../docs/dashboard-reliability.md), [nine-report transfer comparison](performance/after/COMPARISON.md) and [validation scope](performance/after/VALIDATION.md). These checks cover the development workspace. The public deployment has its own history.

| Stage | Evidence |
|---|---|
| Understand | [Problem and acceptance goals](PLAN.md) |
| Plan | [Implementation plan](../docs/implementation-plan.md) |
| Build | [Behavioral contract](../fixtures/coupon-generalization.json) and [replay](../src/replay.js) |
| Test | [Automated suite](../tests/), [validation summary](reliability/validation-summary.json) and [semver replay](../examples/semver/README.md). The separate replay matched [48 archived observations](../public/semver-results.json) across two versions and two rounds. |
| Review | [Verdict policy](../docs/verdict-reliability.md) · [PR #1 — verifier](https://github.com/Nivedithagowda2/ProofGate/pull/1) · [PR #2 — dashboard](https://github.com/Nivedithagowda2/ProofGate/pull/2) · [PR #3 — independent repair](https://github.com/Nivedithagowda2/ProofGate/pull/3) · [PR #4 — reproducibility](https://github.com/Nivedithagowda2/ProofGate/pull/4) · [PR #5 — session evidence](https://github.com/Nivedithagowda2/ProofGate/pull/5) · [PR #6 — semver](https://github.com/Nivedithagowda2/ProofGate/pull/6) · [PR #7 — evidence guide](https://github.com/Nivedithagowda2/ProofGate/pull/7) · [PR #8 — dashboard](https://github.com/Nivedithagowda2/ProofGate/pull/8) |
| Document | [Reliability report](reliability/engineering-report.md) and [task records](tasks.jsonl) |
| Ship | [PR #8 merge](https://github.com/Nivedithagowda2/ProofGate/commit/4cc75402b37f2632b7800eef3c289da283cb6fbe) · [Live dashboard](https://proofgate-yi13.onrender.com/). Searching for `7b25e532` returned one reviewed run and the browser started its download. |
| Automate | [Workflow](../.github/workflows/checks.yml) · [Run 52649178711](https://github.com/Nivedithagowda2/ProofGate/actions/runs/52649178711) passed on `main` at `4cc7540`. |

[Codex session measurements](codex/actual-session-usage.json) and [effort experiment](reasoning-study/REASONING-STUDY.md) cover different sessions. One run per setting gives exploratory observations. Cached input counts are included in aggregate usage. Per-task settings and usage were sometimes unavailable. [Earlier index](INDEX.md) describes a development snapshot.

## Reproduce the independent repair

At revision `0d3cc9d`, the Windows x64 audit with Node 24.16.0 and npm 11.13.0 reported 125 Jest tests across eight suites and five separate repair tests passing. The public benchmark matched 64 expected verdicts and reason codes, including five expected inconclusive results. All 15 verifier diagnostics passed. These figures describe one local run.

The [repair author's report](independent-repair/repair-report.md) uses the original filename `repair.test.cjs`. The repository stores that test as [repair-checks.cjs](independent-repair/repair-checks.cjs). Use a fresh, trusted checkout. On Windows, `npm.cmd` works when PowerShell blocks `npm.ps1`. No execution policy change is needed.

```powershell
& {
    $ErrorActionPreference = 'Stop'
    npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE) { throw 'Installation failed' }
    npm.cmd test
    if ($LASTEXITCODE) { throw 'Jest failed' }
    npm.cmd run benchmark
    if ($LASTEXITCODE) { throw 'Benchmark failed' }
    node --test evidence/independent-repair/repair-checks.cjs
    if ($LASTEXITCODE) { throw 'Repair checks failed' }

    $id = 'ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d'
    $draft = 'b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39'
    New-Item -ItemType Directory -Force -Path .proofgate | Out-Null
    foreach ($name in @("draft-$draft.json", "frozen-$id.json")) {
        $source = Get-Item -LiteralPath "evidence/reliability/approved/$name"
        $target = Join-Path (Get-Item .proofgate).FullName $name
        if (!(Test-Path -LiteralPath $target)) {
            [System.IO.File]::Copy($source.FullName, $target, $false)
        }
        if ((Get-FileHash $target).Hash -ne (Get-FileHash $source.FullName).Hash) {
            throw "Existing file differs. Use a fresh checkout. $name"
        }
    }
    node src/cli.js verify $id evidence/independent-repair/candidate.js
    if ($LASTEXITCODE) { throw 'Review the verifier output above' }
}
```

The recorded repair passed 600 comparisons across 20 amounts, 15 checks and two rounds. The original failed 312 of its 600 comparisons. The audit reported matching identities, statuses and payloads for both sets. A new run receives its own ID and time. This check reuses the approved contract without approving a new draft. The install above skips npm's vulnerability audit.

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
# Use the approved files restored by the independent repair procedure above.
node src/review.js --inspect b1cea19b7bd70e5ee5fdc09a8bf6adcaec3a767fdb7f3acccf8c9e30746a2c39
npm run showcase -- ea984442e3fa5bd8180fbd20119a50b5e9128198ca21704ca51426a1aa93c14d
~~~

Refresh the dashboard. This runs five trusted demonstration fixtures using the approved settings. The study panel remains fixed. Local reviewer labels are unauthenticated. Child processes do not safely isolate untrusted code.

## Development history and attribution

The public repository began with a V3 import. The five short IDs in the first nine task rows refer to [earlier local Git records](early-commits.json) from a separate history. The supplied terminal record shows the history bundle fetch failed. These commits are not claimed as public ancestors. The six records include the later task-log commit. Git objects can be checked with `git hash-object -t commit --stdin` using each exact body. Tree contents are omitted.

The [session metadata](model-selection/session-evidence.json) was exported retrospectively from the two local logs. It contains no messages or tool arguments. The log digests allow comparison with the retained private files. Rows 53 and 54 of [the ledger](tasks.jsonl) use the actual append time. Their commit field identifies publication of the reports, not the earlier baseline evaluated. Counts cover whole sessions, including cached input. Reasoning is included within output. Do not add these counts again to the model report. Missing earlier per-task measurements remain unknown.
