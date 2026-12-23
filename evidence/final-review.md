# Final review evidence · 23 December 2026

Reviewed checkout HEAD `23e6f2f682558803224df3df9dfe72500e9a2391` plus the untracked study script and [study files](price-study-viFJUB/). Windows, PowerShell, Node v24.16.0, npm 11.13.0, Jest 30.5.2. This review created no project release or approval.

## Commands and outcomes

I read AGENTS.md first, then inspected README.md, src, tests, fixtures, proofgate-study.cjs, the task ledger, Codex proposal records, V3 archive, study reports, local approval files and GitHub workflow. I used Get-Content, Get-ChildItem, git status, git ls-files --eol, git rev-parse HEAD, node -v and npm.cmd -v.

I copied src, tests, fixtures, public, both package manifests and evidence/{sample,approved} to a fresh temporary directory with Copy-Item. From that directory I ran the following commands. The benchmark produced its own disposable sample artifacts there.

```powershell
npm.cmd ci --offline --no-audit --no-fund
npm.cmd test
npm.cmd run benchmark
```

| Measurement | Observed |
|---|---|
| Offline clean install | 346 packages added, glob deprecation warnings |
| Test command | Exit 0, 4/4 suites, 37/37 tests, Jest reported 13.151 s |
| Benchmark command | Exit 0, 60/60 verdict and code matches, 45 blocked, 10 passed, 5 runtime exceptions inconclusive |
| Weak vs gate false accepts | 40/45 vs 0/45 |
| Separate diagnostics | 10/10 |
| Temporary benchmark file | benchmark-f5fe2683-2b8b-4979-b90d-292f165625a4.json |

Using Node strict assertions I compared the fresh cases with [the archived benchmark](v3/benchmark-b9a82472-ed26-4546-aea6-c9d09384e52b.json) after removing only id and runId from each case. Cases and diagnostics matched exactly. The V3 draft, freeze and two run files with digest names also matched their JSON digests. The existing archive test covers evidence/approved separately.

## Supplementary approval chain

Identifiers below refer only to the 12-candidate experiment. SHA-256 of compact JSON.stringify output is used for structured artifacts. Source hashes use UTF-8 source as read.

| Record | Baseline | Expanded sample | Approved expansion |
|---|---|---|---|
| Reviewer | Niveditha | Automated study only | Niveditha |
| example | false | true | false |
| Frozen UTC | 15:10:45.236 | 17:27:03.239 | 17:44:28.574 |
| Run start UTC | 17:27:03.282 | 17:27:15.063 | 17:45:13.163 |
| Recorded job ms, summed | 11590 | 14340 | 16970 |
| Comparisons including original | 1872 | 4680 | 4680 |
| Original failed comparisons | 60 | 144 | 144 |
| Faults blocked / accepted | 6 / 4 | 10 / 0 | 10 / 0 |
| Controls passed / inconclusive results | 2 / 0 | 2 / 0 | 2 / 0 |

All times in the table are from 2026-12-23. The expanded sample was frozen before the baseline evaluation began. The human approval followed both automated evaluations. The script alone does not produce that approval.

### [Baseline](price-study-viFJUB/baseline.json)

- Draft `3ebc194ee341465122828288ffbd2b38dfa8fff1b4fa122b2dfda24145922c93`
- Freeze `3445396c1abecbda41bc0b2c16383d2950fc85980d07fed52acfddf6ce1d5bfc`
- Run ID `92c93712-22cd-4e49-a863-73f3ceb400e5`
- Run digest `c2b00e616905b17b2932b6c16af5cd32c489cc44ef402746cca38035ccf341e6`

### [Expanded sample](price-study-viFJUB/expanded.json)

- Draft `af55b15566170f7e09b3f11d5fb76b763bdec274b25e5263a285fb073a68c773`
- Freeze `aa39b4aacdbb69e6703be803e6d695eb885a4ca730f485851a4ab5755bc49a1e`
- Run ID `2a7da76b-5747-4864-b981-ee227fbc7bd3`
- Run digest `5036a581a9b3cc8c9ce550e7332b24b92a3e043be541dcba3a18cee12830c571`

### [Human-approved expansion](price-study-viFJUB/approved-run-5740dacb-0eec-4006-8378-31d5e4468b7d.json)

- Draft `4d74543c51ad3a6dffeaebcecc6196d0c5814d1b5dd04c5fb93e5a6217e4f4ca`
- Freeze `54f476a47a57c83dde35dee7246484962171d848425902e310019039d30f5b19`
- Run ID `5740dacb-0eec-4006-8378-31d5e4468b7d`
- Run digest `fc562144edd720943de7bd2ef72f2953bc4046368d8c56c82ff3ba9992b072ac`

The [approved summary](price-study-viFJUB/approved-summary-5740dacb-0eec-4006-8378-31d5e4468b7d.json) agrees on reviewer, identifiers, dimensions, 12/12 agreement, 10 blocked, 2 passed, zero false accepts and zero inconclusive. The label supports local approval. There is no identity authentication.

## Independent checks and replay

I ran inline Node programs through PowerShell using `node -` and `node -e`. I did not run the study generator, which would write a new draft and freeze.

1. Rebuilt each freeze from bundle, draftId, reviewer, example and frozenAt in that order. Matched its digest and original .proofgate/frozen-<id>.json content. Checked the linked draft digest, bundle, challenge timestamps, disabled training behavior, original rows and local run-<digest>.json. Rebuilding plan from current files matched each bundle.
2. Compared all revision maps by name. **12/12 candidate files and the original matched across all three reports**, including 36 candidate source-to-report hash comparisons. Full maps are under revisions in each linked run.
3. Recomputed expected totals using the complementary saving formula in the [boundary analysis](../docs/boundary-value-study.md). Checked six comparisons per price per round, paired observations, status against actual and expected, job exits, Node version and summed job durations. All 39 jobs had usable results. Original failures were limited to weak, repeat and retries. Candidate codes matched completed assertions. Cross-checked candidate verdicts against summary.json by name.
4. Called src/replay.execute separately for the original and 12 candidates for each distinct bundle, with temporary job output. **26/26 fresh jobs matched archived rows and exits** across 6552 comparisons. The expanded and approved bundles, revision maps, results and all 4680 rows were deeply equal. The approved record was checked against the same replay without issuing a new approval.

### Repeatable source and freeze check

Run this read-only subset from the repository root in PowerShell with the study files present. It verifies the embedded freezes and prints the candidate digests. The separate draft checks above also require the ignored local originals.

```powershell
@'
const fs = require('node:fs'), assert = require('node:assert/strict')
const dir = 'evidence/price-study-viFJUB/'
const hash = s => require('node:crypto').createHash('sha256').update(s).digest('hex')
const files = ['baseline', 'expanded', 'approved-run-5740dacb-0eec-4006-8378-31d5e4468b7d']
const reports = files.map(f => JSON.parse(fs.readFileSync(dir + f + '.json', 'utf8')))
for (const r of reports) {
  const {bundle, draftId, reviewer, example, frozenAt} = r
  assert.equal(hash(JSON.stringify({bundle, draftId, reviewer, example, frozenAt})), r.id)
  assert.deepEqual(r.revisions, reports[0].revisions)
  assert.equal(Object.keys(r.revisions).length, 13)
  for (const [name, digest] of Object.entries(r.revisions)) {
    const path = (name === 'original' ? 'fixtures/' : dir) + name + '.js'
    assert.equal(hash(fs.readFileSync(path)), digest)
  }
  console.log(r.id, r.runId, hash(JSON.stringify(r)))
}
assert.deepEqual(reports[1].run.rows, reports[2].run.rows)
assert.deepEqual(reports[1].results, reports[2].results)
console.table(reports[0].revisions)
'@ | node -
```

## Provenance

The ledger contained 25 earlier records covering all eight stages. The [session metadata](codex/session-001.json) reports 5012 tokens only for that proposal, with model and effort unavailable. Earlier session labels are self-reported. The final Review entry uses src/log.js and its system timestamp. No overall usage, task duration, reasoning setting or new approval was inferred.

See the [rubric and lifecycle review](../docs/final-engineering-review.md) and [submission limitations](../docs/final-limitations.md). No application, dependency, workflow or frozen evidence change, deployment, commit or push was performed.
