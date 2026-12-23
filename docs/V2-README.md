# ProofGate — Independent Verification for AI-Generated Bug Fixes

The second coupon application leaves the total unchanged. Did the repair work, or did it disable all discounts? ReplayGuard challenges the weak condition against a disabled feature. ProofGate compares first use, repeat use, invalid requests and independent initial states before recommending a verdict.

## Run on Windows, macOS or Linux
Use Node.js 22 or newer with npm. This assessment used Node.js 24. Extract the ZIP, open a terminal inside ProofGate next to package.json and run each command on a separate line.

    npm ci
    npm test
    npm run demo
    npm start

Open http://localhost:4173 and select the coupon sample. Press Replay bug. Compare disabled, constant, correct and broken. Expand Execution evidence. Ctrl+C stops the server. The page reads reports on load. Refresh after new CLI runs. npm run benchmark runs 60 candidate evaluations across five rules and 10 verifier diagnostics. The sample commands explicitly bypass approval for demonstrations only. No account, API key or real customer data required.

## Real local review flow
1. Confirm the intended behavior in fixtures/contracts.json. Supported kinds are coupon, voucher, shipping, points and stock. The interface is a CommonJS function (kind, {value,applied}, valid) returning {value,applied}. Values are whole units. Supply a standalone trusted candidate, with no imports. The supplied original deliberately reapplies the effect.
2. In a clean test-author context, use the minimal author workspace described in docs/user-guide.md. Do not show candidate files, answers or benchmark reports. For stronger separation keep candidate files outside the working copy until approval. Authoring uses numeric examples, not a language model. The weak and enhanced templates are both visible in the draft. The rule text is descriptive. The schema rejects unknown fields and duplicate inputs. An independent arithmetic check verifies the numbers. Confirm the intended rule yourself.
3. Run npm run gate -- draft coupon. For a custom contract append a JSON file containing one object in the same format as the coupon entry. Inspect .proofgate/draft-ID.json including harness and challenge. Improve examples as needed and rerun draft. Require correct first use, repeat, invalid requests and independent carts. Confirm expectations before signing off.
4. Replace DRAFT_ID and Reviewer below with the full printed ID and your reviewer label. Approval is an explicit local attestation, not identity verification.

    npm run gate -- approve DRAFT_ID "Reviewer" --approve

5. Only now introduce the proposed implementation. Replace FROZEN_ID with the returned 64 character ID. Use the same frozen ID for comparisons.

    npm run gate -- verify FROZEN_ID fixtures/correct.js
    npm run gate -- verify FROZEN_ID fixtures/disabled.js
    npm run gate -- verify FROZEN_ID fixtures/constant.js
    npm run gate -- verify FROZEN_ID fixtures/broken.js

Exit codes are 0 checks passed, 1 blocked and 2 inconclusive. A CLI input or integrity error prints to stderr and stops before a run report. Otherwise .proofgate/run-*.json records results. Keep the draft, freeze and report together. Never edit them. Reapprove a new version if requirements or runner change. Git ignores these working artifacts. Only sanitized sample data belongs in public evidence.

## Execution and trust
Two repeats per revision in one fresh Jest process, with an independent process for each implementation during verification. Draft training uses a shared process. Checks are deterministic templates, including existing control behavior, not arbitrary project test discovery. No automatic patch creation, API calls or merging. The CLI does not ingest an entire PR. It tests a single trusted JS module. Do not run untrusted code. Local hashes detect accidental changes, not a hostile operator. The author workflow never reads proposed implementations, but users with repository access can see packaged examples. For a truly blind study use a separate reviewer and unpublished cases.

## Docker option
    docker build -t proofgate .
    docker run --rm --network none --read-only --tmpfs /tmp --tmpfs /app/.proofgate:uid=1000,gid=1000 -e npm_config_cache=/tmp/npm proofgate npm run demo
    docker run --rm -p 127.0.0.1:4173:4173 proofgate

The demo command is ephemeral. The dashboard container shows the included reports. To persist new runs mount a writable volume at /app/.proofgate on both containers. Docker contains a whole job, not each individual test. The workflow also checks the container on GitHub. Docker execution and hosted CI remain to be validated.

## Evaluation and release

The [benchmark results](docs/benchmark-results.md) separate candidate decisions from validation diagnostics. Each new report includes a run UUID, frozen ID, filename, reason code and completed comparisons. Historical reports remain readable. Changes to the runner or lock require fresh review before verification.

See the [user guide](docs/user-guide.md) for contract limits, alternate ports and local release checks. Read the [architecture](docs/architecture.md), [testing strategy](docs/testing-strategy.md) and [limitations](docs/known-limitations.md) before interpreting a green result. The [initial review](docs/architecture-review.md) and [implementation plan](docs/implementation-plan.md) describe the changes.

The [original evidence](evidence/INDEX.md) is preserved. The [assessment record](evidence/assessment/README.md) describes this pass. Use node src/log.js for actual work. Keep raw local artifacts private. No publication, automatic repair or merge is part of this workflow.
