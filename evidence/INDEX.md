# ProofGate | Codex evidence — local build
Prepared 21 December 2026 UTC. Status: development snapshot. Workshop date, participant details, actual public repository, release URL, human review and remote Actions run remain unverified.

## Request and design record
The participant selected independent verification, corrected the discount example, required human approval before freezing and requested a ZIP and evidence logs. This is a summary of relevant decisions, not a chat export. No account-wide Codex history or exact per-task token/effort telemetry was supplied. The user should attach authentic session details available to them and check the event window. No claims of interviews or third-party review.

## Eight stages
1. Understand — A test comparing only two totals accepts disabled discounts. The participant supplied the corrected counterexample. For 1000 the desired sequence is 900 then 900.
2. Plan — PLAN.md and AGENTS.md define the trust boundary, fresh examples and explicit outcomes.
3. Build — src/author.js and replay.js draft and version examples. src/verify.js compares isolated Jest executions. src/server.js and public/index.html expose evidence. CLI review requires --approve. Optional patch generation excluded.
4. Test — tests.log, benchmark.log and sample/ contain local measurements. cli.log exercises the review flag and exit codes with a simulated reviewer only. browser.log records Chromium smoke checks including coupon replay, verdict navigation and viewport overflow checks.
5. Review — Initial classification treated Jest object diffs as execution errors. Changed recognition to matcher-specific messages and checked the disabled fixture, syntax errors and thrown exceptions. Changed verification from a shared process to separate Jest processes per revision. Matcher text is format-dependent. No external PR review recorded.
6. Document — README.md provides reproduction and review instructions. The CLI logger appends JSONL. Example syntax below, substituting real values only.
   node src/log.js Test "Task" "Model" "Effort" "Selection reason" "Result" "Commit" "Tokens" "Duration"
7. Ship — Local source ZIP and Git history bundle. Public release pending. No GitHub account action was taken.
8. Automate — .github/workflows/checks.yml defines tests, benchmark, artifacts and Docker check. Local npm automation ran. Hosted workflow and Docker execution remain pending.

## Benchmark interpretation
Five rules times four candidates = 20 synthetic verdicts, each with four input examples. Five correct, ten incorrect and five execution errors. Five disabled variants were used during training. Five constant variants were excluded from drafting but are public synthetic examples, not a blinded external study. All 10 wrong variants satisfy the weak equality check. The strengthened checker blocked all 10, accepted all 5 expected correct candidates and returned inconclusive for all 5 runtime errors. These share templates and do not estimate general accuracy. The earlier 70-case plan remains a stretch goal. No human approval is claimed for sample reports.
