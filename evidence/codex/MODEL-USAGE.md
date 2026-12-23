# Codex Model and Reasoning-Effort Evidence

## Project

ProofGate V3 — Independent Verification for AI-Generated Bug Fixes

Developer: Niveditha Gowda
Challenge: Build with Codex
Recorded session date: 23 December 2026

## Evidence source

The accompanying actual-session-usage.json contains
metadata extracted from five matching local Codex
session logs.

The extraction preserves available model identifiers,
reasoning-effort settings, timestamps, token counters,
message counts and tool-call counts.

## Recorded model usage

| Model | Effort | Sessions |
|---|---|---:|
| gpt-6.3-astra | Medium | 4 |
| codex-auto-review | Low | 1 |

## Session measurements

| Session | Input | Output | Total |
|---|---:|---:|---:|
| 18:31:32 | 14298 | 1978 | 16276 |
| 18:35:24 | 1868053 | 20209 | 1888262 |
| 18:39:24 | 14354 | 200 | 14554 |
| 18:44:37 | 75507 | 547 | 76054 |
| 23:16:31 | 1021865 | 10921 | 1032786 |

## Aggregate recorded counters

- Total input tokens: 2,994,077
- Cached input tokens: 2,853,141
- Uncached input tokens: 140,936
- Output tokens: 33,855
- Reasoning output tokens: 1,412
- Combined recorded tokens: 3,027,932
- Recorded tool calls: 64
- Unreadable records: 0

## Engineering workflow

Codex contributed to:

- Requirement analysis
- Behavioral contract preparation
- Regression test proposals
- Implementation and debugging
- Verification architecture assessment
- Benchmark execution
- Boundary-value analysis
- Engineering review
- Documentation and evidence preparation

## Reasoning-effort observations

Four matching GPT-6.3 Astra sessions recorded medium
reasoning effort.

One system-managed automatic review session recorded
low reasoning effort.

The engineering workflow involved multi-file inspection,
test execution, experimental evaluation and documentation.

The recorded settings are preserved as observed.
Historical model-selection decisions have not been
retrospectively invented.

## Resource discipline

The project used versioned verification contracts,
reusable test fixtures and reproducible benchmarks.

The supplementary study expanded input coverage from
12 to 30 amounts without modifying the core verifier.

Further feature development was stopped after the
agreed project scope was completed.

## Experimental improvement

| Measurement | Baseline | Expanded |
|---|---:|---:|
| Contract inputs | 12 | 30 |
| Incorrect candidates detected | 6 | 10 |
| Incorrect candidates accepted | 4 | 0 |
| Correct controls passed | 2 | 2 |

These results apply to the supplementary synthetic study.

## Evidence limitations

Token totals are summed session counters and include
cached inputs. Session overlap may exist.

Reasoning tokens are included within output token counts
and are not added a second time.

The records are not a billing statement or a complete
account-wide usage export.

The automatic review model was system-managed.

Session metadata supplements the original task log.
Unknown historical per-task metadata remains unchanged.

Raw private session logs and account credentials are
excluded from the public repository.
