# ProofGate — Model Selection and Engineering Outcomes

## Objective

Investigate how different Codex models and reasoning
effort settings can support different engineering
responsibilities.

## Experimental baseline

Git revision:
0d3cc9d32f07cf7b8607354dde8219ac856b7233

The Luna and Sol assignments used separate clean
worktrees at this revision.

## Model selection

| Model | Effort | Responsibility |
|---|---|---|
| GPT-6 Luna | Low | Documentation consistency |
| GPT-6.2 Sol | Medium | Clean-checkout reproducibility |
| GPT-6.3 Astra | High | Historical reliability engineering |

## 1. GPT-6 Luna — Low

### Selection rationale

Documentation navigation and consistency are bounded
tasks that can be evaluated through direct inspection.

### Recorded outcomes

- 20 files inspected.
- 67 relative internal links checked.
- 9 broken documentation links identified.
- 1 test badge requiring better evidence attribution.
- 1 introductory capability claim requiring qualification.

### Review of output

The nine broken links were independently confirmed.

The existing 125-test count was correct. The concern
was the absence of revision-specific attribution.

The audit overlooked completed independent repair
evidence and supplied some inaccurate line references.
Human review was therefore necessary.

### Recorded CLI usage

| Measurement | Tokens |
|---|---:|
| Uncached input | 14362 |
| Cached input | 157615 |
| Output | 3634 |
| Total excluding cache | 17996 |
| Total including cache | 175611 |

## 2. GPT-6.2 Sol — Medium

### Selection rationale

Reproducibility assessment requires dependency
installation, command execution, test interpretation
and structured evidence comparison.

### Recorded outcomes

- Clean dependency installation succeeded.
- 125 automated tests passed across 8 suites.
- 64 benchmark verdicts and reason codes agreed.
- 15 independent diagnostics succeeded.
- Five standalone repair tests passed.
- All 1200 original and repaired comparison records matched.
- Zero verifier false acceptances in the public catalog.
- 42 weak-check false acceptances.

### Recorded execution durations

| Operation | Seconds |
|---|---:|
| Dependency installation | 35.344 |
| Automated tests | 63.883 |
| Public benchmark | 137.595 |
| Standalone repair tests | 0.277 |
| Independent repair verification | 6.093 |

### Recorded CLI usage

| Measurement | Tokens |
|---|---:|
| Uncached input | 38072 |
| Cached input | 1376732 |
| Output | 10371 |
| Reasoning within output | 804 |
| Total excluding cache | 48443 |
| Total including cache | 1425175 |

### Engineering findings

The assessment identified a historical repair test
filename discrepancy and a Windows PowerShell
compatibility issue involving npm.ps1.

## 3. GPT-6.3 Astra — High

### Historical evidence

The earlier reliability engineering session investigated
malformed return values, safe trace termination,
numerical validity, evidence corruption and verdict
classification.

The historical engineering work included:

- 48 additional automated regression tests.
- Validation of returned states before reuse.
- Preservation of genuine execution failures as
  Inconclusive.
- Independent checks for malformed evidence.
- Preservation of public benchmark verdict agreement.

Supporting evidence is available in:

- [Reliability report](../reliability/engineering-report.md)
- [Verdict policy](../../docs/verdict-reliability.md)
- [Reasoning study](../reasoning-study/REASONING-STUDY.md)

### Experimental deviation

The original plan proposed a new Astra assessment.

The planned new assessment was not completed.
Existing historical High-effort evidence was reused
to conserve resources.

The historical Astra implementation occurred at an
earlier revision and is considered separately from
the Luna and Sol worktree assignments.

## 4. Engineering actions

The documentation changes resulting from the
assessments address:

- Nine broken historical documentation links.
- Revision-specific test result attribution.
- Qualification of capability claims.
- Windows npm.cmd compatibility.
- Independent repair reproduction instructions.
- Protection against overwriting frozen evidence.

## 5. Model selection conclusions

Low effort produced useful findings for a bounded
documentation task.

Medium effort supported a more complex reproducibility
assessment involving installation, execution and
comparison of archived evidence.

Historical High-effort work supported complex
verdict reliability engineering.

These observations support task-specific model
selection as an engineering practice.

## 6. Limitations

- The three assignments differ in scope and complexity.
- The historical Astra session used an earlier revision.
- Luna and Sol each performed one assignment.
- Token measurements do not establish monetary cost.
- Cached tokens are reported separately.
- Reasoning tokens are included within output tokens.
- The experiment cannot establish model superiority.
- No historical measurements were invented.
- Historical usage must not be counted again when
  aggregating the final evidence pack.

## 7. Supporting records

- [Original experiment plan](EXPERIMENT-PLAN.md)
- [Luna documentation audit](LUNA-DOCUMENTATION-AUDIT.md)
- [Sol reproducibility audit](SOL-REPRODUCIBILITY-AUDIT.md)
- [Sol machine-readable results](SOL-REPRODUCIBILITY-RESULTS.json)
