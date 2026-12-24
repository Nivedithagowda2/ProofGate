# ProofGate V3 engineering report

The four known fault files passed the earlier frozen verifier. Both updated **unapproved samples** blocked all four with completed assertion failures. Human review of the new draft is pending.

The starting checkout was clean at `aa532423cccc0362e6d5bc9de5eef12cd556c613`. The work ran locally on Windows with Node v24.16.0 and npm 11.13.0. The [baseline](baseline.json) and [updated results](results.json) identify the runs, revisions and local report files. Local run JSON lives under ignored `.proofgate/`. The results file preserves selected observations and diagnostics for readers without that directory.

## Measurements

| Measurement | Baseline | Updated working tree |
|---|---:|---:|
| Jest suites | 4/4 | 5/5 |
| Jest tests | 37/37 | 60/60 |
| Candidate verdict and reason agreement | 60/60 | 64/64 |
| Accepted controls | 10 | 10 |
| Blocked faults | 45 | 49 |
| Inconclusive runtime failures | 5 | 5 |
| Faults accepted by the weak comparison | 40/45 | 44/49 |
| Faults accepted by the full benchmark | 0/45 | 0/49 |
| Separate verifier diagnostics | 10/10 | 15/15 |

Both required commands exited 0 before and after. The original benchmark excluded the four new faults. Its coupon sample had four prices. The updated benchmark uses 17 coupon prices and includes the four regressions. All 60 previously named scenario and candidate pairs retained their verdict and reason code. The five runtime exceptions were expected Inconclusive outcomes. No execution error counted as reproduction.

### Paired coupon replay

The earlier frozen ID was `3445396c1abecbda41bc0b2c16383d2950fc85980d07fed52acfddf6ce1d5bfc`. The baseline run was `43ef16d4-a414-4aef-83e1-303dff4f44db`. The paired updated sample used the same 12 prices and the same four source hashes in run `dadb4ae8-9b03-4e0b-89db-76b491196d85`. The 17-input benchmark sample used run `5287f8f7-3e3b-47f5-9826-4a74287d43e7`. Its plan matches the staged draft. Each fixture passed the weak comparison in every run.

| Fixture | Earlier 12 inputs | Updated 12 inputs | Updated 17 inputs | Failing comparison |
|---|---|---|---|---|
| identity.js | Checks passed | Blocked | Blocked | reconstructed |
| shared.js | Checks passed | Blocked | Blocked | interleaved |
| reset.js | Checks passed | Blocked | Blocked | invalidAfter |
| eleven.js | Checks passed | Blocked | Blocked | retries, application 11 |

The measurements used 144, 216 and 306 comparison rows per completed revision respectively. The [trace guide](../../docs/verification-hardening.md) gives the direct operations, observed values and root causes. This is a known regression set. No independent study or reasoning-level comparison is claimed.

### Numeric controls

The previous `correct.js` and generated coupon alternative were recovered from the baseline revision into a temporary local directory. Both hashes matched the earlier benchmark. Both passed the 12-input sample. The old alternative passed all 17 inputs. The old `correct.js` failed three first-use comparisons on the 17-input sample. The current repair and alternative passed both rounds of the expanded benchmark.

| Input | BigInt total | Old original | Old correct.js | Current first use, both files |
|---:|---:|---:|---:|---:|
| 9007199254740985 | 8106479329266887 | 8106479329266887 | 8106479329266886 | 8106479329266887 |
| 9007199254740986 | 8106479329266887 | 8106479329266888 | 8106479329266888 | 8106479329266887 |
| 9007199254740991 | 8106479329266892 | 8106479329266892 | 8106479329266891 | 8106479329266892 |

## Engineering stages

1. **Understand** — Read AGENTS.md, verified the revision, inspected the contract, probe, Jest child, observations, verdict gate, approval path and report display. Recorded the baseline before verifier edits.
2. **Plan** — Kept the weak comparator and old same-price check. Chose full state traces, separate diagnostics and a coupon-specific schedule.
3. **Build** — Updated current arithmetic, replay, instrumentation, evidence validation, challenge, decisions, review defaults, showcase, benchmark and dashboard. Retained the original duplicate-use training defect and the independent oracle.
4. **Test** — Exercised ordinary amounts, small values, ties, large safe integers and the maximum. Checked both rounds, incomplete or unstable evidence, incorrect targets, an unrelated original failure, runtime errors and dashboard compatibility. The sample showcase exited 0.
5. **Review** — Compared prior controls and matched plan contents. Confirmed the old freeze was refused under changed settings. The new draft challenge contains only the original and disabled training fixture. Each supplied 306 comparisons. Original weak failures numbered 28 and first-use failures 0. Disabled weak failures numbered 0 and first-use failures 34. Human approval remains open.
6. **Document** — Captured baseline, updated summaries, the exact draft and [verification guide](../../docs/verification-hardening.md). Appended genuine entries with `node src/log.js`.
7. **Ship** — Prepared a local review handoff only. No commit, push, merge, deployment or dependency change.
8. **Automate** — Extended the existing Jest and benchmark commands. The benchmark now requires 64 verdict and reason matches and 15 separate diagnostics. Hosted CI was not run.

## Execution record and reproduction

The following commands summarize the actual PowerShell sequence. The temporary measurement scripts in `.proofgate/` belong to this workspace. They are not required by the product. The before script writes exclusively and must not be rerun over existing evidence.

```powershell
Get-Content -LiteralPath AGENTS.md
git rev-parse HEAD
git status --short
node -v
npm.cmd -v
npm.cmd ci --offline --no-audit --no-fund
npm.cmd test
npm.cmd run benchmark
node .proofgate/measure-before.cjs
# After implementation
npm.cmd test -- --silent
npm.cmd test
npm.cmd run benchmark
node .proofgate/paired.cjs
node .proofgate/stage-review.cjs
node .proofgate/controls.cjs
npm.cmd run showcase
node .proofgate/summarize.cjs
git diff --check
```

To reproduce the old decisions in a separate baseline checkout, use the original frozen file with the matching runner and the four unchanged regression sources. Run the verify loop below with the old frozen ID there. A checkout without the original freeze can use an explicitly unapproved sample with the earlier 12-price specification for comparison. Preserve the original ID and approval history. The current automated regression tests perform a new sample challenge and exercise the changed verifier. Neither path requires editing existing evidence.

## Human review

The [unfrozen draft](draft-006e37c5ce4e269182d19a065b76b8c652d8aaac1807b098dd58f2898d3c6c97.json) was created with a separate allowlist of runner files, lockfile, contracts, original and disabled training source. No evaluation fixtures or benchmark reports were copied into that directory. The local draft was checked against the current plan. Only its bytes were copied into this evidence folder.

Inspect the proposed rule, all totals, state traces, challenge rows, runner settings and harness. From the repository root in PowerShell, use

```powershell
$draft = '006e37c5ce4e269182d19a065b76b8c652d8aaac1807b098dd58f2898d3c6c97'
Get-Content -Raw ".proofgate/draft-$draft.json"
```

On a checkout without that local draft, copy the preserved file once using `node -e "const fs=require('node:fs'), f='draft-'+process.argv[1]+'.json'; fs.mkdirSync('.proofgate',{recursive:true}); fs.copyFileSync('evidence/hardening/'+f,'.proofgate/'+f,fs.constants.COPYFILE_EXCL)" $draft`. If settings differ, prepare and review a fresh draft.

Only a human who has reviewed and accepted the draft should run the next command.

```powershell
npm.cmd run gate -- approve $draft (Read-Host 'Reviewer name') --approve
```

Use the newly printed frozen ID for a reviewed replay.

```powershell
$frozen = Read-Host 'Frozen ID'
foreach ($name in 'identity','shared','reset','eleven') {
  npm.cmd run gate -- verify $frozen "fixtures/evaluation/$name.js"
}
npm.cmd run gate -- verify $frozen fixtures/correct.js
```

Exit 1 indicates Blocked, 0 indicates Checks passed and 2 indicates Inconclusive or a command error. Investigate missing runs and exceptions separately. No human-approved result exists for this draft. Twenty uses cannot establish correctness for unbounded retries. The tests cover selected deterministic traces, two rounds and trusted local fixtures. Dashboard coverage used simulated DOM and HTTP tests. No visual browser or hosted validation was performed.
