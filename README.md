<div align="center">

#  ProofGate

### Independent Verification for AI-Generated Bug Fixes

**[Try the demo](https://proofgate-yi13.onrender.com/) · [Review the model evidence](evidence/model-selection/session-evidence.json)**

A disabled coupon can pass a retry test because the price never changes. On 25 synthetic defects, ProofGate caught **20 on first evaluation** versus **5** for a repeat-only check. After fixes based on the five misses, ProofGate caught all 25 on the **same cases**. This was a regression check, not a new unseen evaluation.

Luna Low checked documentation. Sol Medium reproduced the benchmark and repair. Astra High contributed earlier verifier work. These were different assignments.

**What if an AI-generated bug fix passes every existing test but still breaks your application?**

ProofGate checks proposed bug fixes against frozen behavioral requirements. The demo uses synthetic shopping scenarios to show how a faulty patch can pass a weak test.

[![Live Demo](https://img.shields.io/badge/Live_Demo-Visit_ProofGate-00C853?style=for-the-badge)](https://proofgate-yi13.onrender.com/)
[![GitHub](https://img.shields.io/badge/GitHub-Repository-181717?style=for-the-badge&logo=github)](https://github.com/Nivedithagowda2/ProofGate)
[![Node.js](https://img.shields.io/badge/Node.js-24-339933?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Built with Codex](https://img.shields.io/badge/Built_with-OpenAI_Codex-412991?style=for-the-badge)](https://openai.com/codex/)

[![166 tests passed at PR 8](https://img.shields.io/badge/Tests_at_4cc7540-166%2F166-success)](https://github.com/Nivedithagowda2/ProofGate/actions/runs/52649178711)
[Current CI](https://github.com/Nivedithagowda2/ProofGate/actions/workflows/checks.yml)
![Benchmark](https://img.shields.io/badge/Benchmark-64%2F64-success)
![Diagnostics](https://img.shields.io/badge/Diagnostics-15%2F15-success)
![Version](https://img.shields.io/badge/Version-V3-blue)

[Live Demo](https://proofgate-yi13.onrender.com/) •
[Problem](#-the-problem) •
[Solution](#-the-solution) •
[Results](#-benchmark-results) •
[Installation](#-installation) •
[Evidence guide](evidence/START-HERE.md)

</div>

---

## What the tests caught

In a first evaluation of 30 unseen synthetic coupon implementations, ProofGate caught **20 of 25 defects**. The repeat-only test caught **5 of 25**. Both accepted all five intended controls. We used the five misses to improve the verifier. It caught all 25 defects when we reran the **same cases**.

[Read the evidence guide](evidence/START-HERE.md) · [Compare all 30 verdicts](public/study.json)

For a separate example using two npm releases, see the [semver replay](examples/semver/README.md). Run `npm run check:semver` after installing dependencies.

##  Overview

AI coding assistants can generate bug fixes in seconds.

However, determining whether those fixes genuinely solve the reported problem remains a significant engineering challenge.

An AI-generated patch may:

- Pass existing tests while introducing a regression.
- Disable functionality to suppress a bug.
- Hardcode an answer that satisfies a specific test.
- Produce correct results for the first few operations before failing.
- Break unrelated behavior.
- Exploit gaps in the test coverage.

**ProofGate introduces an independent verification stage between patch generation and human acceptance.**

It challenges the quality of regression tests, freezes approved verification criteria, evaluates candidate implementations and produces reproducible evidence.

---

##  The Problem

### Passing tests can create false confidence

Consider an e-commerce application where a customer reports:

> "My 10% discount coupon was applied twice."

A customer has a shopping cart worth ₹1,000.

The expected total after applying the coupon is ₹900.

However, the original implementation applies the discount repeatedly.

| Operation | Expected total | Actual total |
|---|---:|---:|
| Original cart | ₹1,000 | ₹1,000 |
| First application | ₹900 | ₹900 |
| Second application | ₹900 | ₹810 |
| Third application | ₹900 | ₹729 |

A developer creates a regression test to ensure that applying the coupon again does not change the total.

```javascript
expect(secondTotal).toBe(firstTotal);
```

An AI-generated patch could completely disable the discount functionality.

| Operation | Incorrect patch |
|---|---:|
| Original cart | ₹1,000 |
| First application | ₹1,000 |
| Second application | ₹1,000 |

The regression test passes.

The customer receives no discount.

**The test successfully prevents duplicate discounts while failing to protect the original business requirement.**

This is the problem ProofGate addresses.

---

##  The Solution

ProofGate evaluates both the effectiveness of regression tests and the correctness of proposed patches.

It combines:

- Independent test preparation
- Requirement-based verification
- Deliberately defective implementations
- Human-reviewed test contracts
- Frozen evaluation settings
- Repeated execution
- Explainable verification results
- Reproducible evidence

The goal is to give developers measurable evidence before accepting an AI-generated change.

---

##  How ProofGate Works

```mermaid
flowchart TD
    A[Bug Report] --> B[Confirm Expected Behavior]
    B --> C[Prepare Independent Test Contract]
    C --> D[Challenge Tests with Incorrect Implementations]
    D --> E{Are the Tests Effective?}

    E -->|No| F[Strengthen Test Coverage]
    F --> D

    E -->|Yes| G[Human Review and Approval]
    G --> H[Freeze Tests and Evaluation Settings]

    H --> I[Replay Original Implementation]
    H --> J[Evaluate Candidate Patch]

    I --> K[Compare Execution Evidence]
    J --> K

    K --> L{Verification Verdict}

    L -->|Correct Behavior| M[Checks Passed]
    L -->|Behavior Mismatch| N[Blocked]
    L -->|Insufficient Evidence| O[Inconclusive]

    M --> P[Evidence Dashboard]
    N --> P
    O --> P

    style M fill:#16803c,color:#ffffff
    style N fill:#dc2626,color:#ffffff
    style O fill:#d97706,color:#ffffff
    style H fill:#4338ca,color:#ffffff
    style P fill:#0369a1,color:#ffffff
```

---

##  Why ProofGate Is Different

| Capability | Repeat-only regression test | ProofGate V3 |
|---|---|---|
| Detect repeated discounts | ✅ | ✅ |
| Verify the initial discount | ❌ | ✅ |
| Detect disabled functionality | ❌ | ✅ |
| Detect hardcoded answers across inputs | ❌ | ✅ |
| Verify ten consecutive applications | ❌ | ✅ |
| Validate independent carts | ❌ | ✅ |
| Validate invalid requests | ❌ | ✅ |
| Challenge tests against defective code | ❌ | ✅ |
| Freeze approved verification criteria | ❌ | ✅ |
| Detect inconsistent execution | ❌ | ✅ |
| Separate execution errors from assertion failures | ❌ | ✅ |
| Generate downloadable evidence | ❌ | ✅ |

The comparison uses the specific weak repeat-only test demonstrated in this project.

---

##  Live Demonstration

### [Open ProofGate Live Demo](https://proofgate-yi13.onrender.com/)

No installation or API key is required to explore the demonstration.

### Experiment 1 — Disabled functionality

Select `disabled.js`.

The implementation prevents duplicate discounts by disabling discounts entirely.

| Check | Result |
|---|---|
| Weak repeat check |  Pass |
| First discount verification |  Fail |
| Expected total | ₹900 |
| Actual total | ₹1,000 |
| ProofGate verdict |  Blocked |

### Experiment 2 — Delayed regression

Select `late.js`.

This implementation behaves correctly for the first two applications but applies another discount on the third attempt.

| Application | Expected | Candidate |
|---|---:|---:|
| First | ₹900 | ₹900 |
| Second | ₹900 | ₹900 |
| Third | ₹900 | ₹810 |
| Fourth | ₹900 | ₹810 |
| Tenth | ₹900 | ₹810 |

The weak test passes.

ProofGate detects the failure on the third application.

**Verdict —  Blocked**

### Experiment 3 — Hardcoded solution

Select `constant.js`.

The candidate returns ₹900 for every cart.

| Cart value | Expected | Candidate |
|---|---:|---:|
| ₹1,000 | ₹900 | ₹900 |
| ₹2,000 | ₹1,800 | ₹900 |
| ₹750 | ₹675 | ₹900 |
| ₹125 | ₹113 | ₹900 |

ProofGate exposes the incorrect implementation through multiple input examples.

**Verdict —  Blocked**

### Experiment 4 — Correct implementation

Select `correct.js`.

The implementation applies the discount exactly once and preserves the correct total throughout repeated applications.

**Verdict —  Checks passed**

### Experiment 5 — Execution failure

Select `broken.js`.

The implementation raises a runtime exception before completing the required comparisons.

ProofGate avoids making an unsupported correctness decision.

**Verdict —  Inconclusive**

---

##  Benchmark Results

The [current verifier](docs/verdict-reliability.md) matched all 64 expected public verdicts and reason codes, with 15/15 separate diagnostics. This public benchmark is separate from the 30-candidate study. PR #8 passed **166 tests across 10 suites**, up from 125. The [41 additional dashboard tests](evidence/performance/after/VALIDATION.md) include six for conflict and download recovery.

### Historical V3 benchmark

ProofGate V3 was evaluated against a controlled public benchmark covering five business scenarios.

| Metric | Recorded result |
|---|---:|
| Automated tests passed | **37/37** |
| Benchmark candidate evaluations | **60** |
| Expected verdict and reason agreement | **60/60** |
| Diagnostic checks passed | **10/10** |
| Deliberately incorrect candidates | **45** |
| Incorrect candidates accepted by weak tests | **40** |
| Incorrect candidates accepted by ProofGate | **0** |
| Business scenarios | **5** |
| Execution rounds per revision | **2** |
| Consecutive applications tested | **10** |

### Incorrect patch acceptance

| Verification method | Incorrect patches accepted | False acceptance rate |
|---|---:|---:|
| Weak repeat-only test | 40/45 | 88.89% |
| ProofGate V3 | 0/45 | 0% |

ProofGate rejected all 45 deliberately incorrect implementations in this benchmark.

These results describe the supplied synthetic benchmark. They do not establish universal accuracy or guarantee correctness on unseen production software.

### Supporting evidence

- [Automated Test Results](evidence/v3/tests.log)
- [Benchmark Execution Log](evidence/v3/benchmark.log)
- [Detailed Benchmark Results](evidence/v3/benchmark-b9a82472-ed26-4546-aea6-c9d09384e52b.json)
- [Browser Validation](evidence/v3/browser.log)
- [Approved Verification Evidence](evidence/approved/)
- [V3 Execution Evidence](evidence/v3/)

---

##  Supported Business Scenarios

ProofGate demonstrates verification across five business operations where repeated execution can produce incorrect outcomes.

| Scenario | Reported defect | Expected behavior |
|---|---|---|
| Coupon | Discount applied twice | Apply 10% exactly once |
| Voucher | Voucher deducted repeatedly | Deduct ₹50 once, with a minimum total of zero |
| Shipping | Duplicate shipping fee | Add ₹60 exactly once |
| Reward points | Duplicate reward credit | Credit 25 points exactly once |
| Inventory | Duplicate stock reservation | Reserve two items exactly once |

Each scenario contains multiple candidate implementations and expected outcomes.

---

##  Verification Checks

The current coupon draft schedules 15 checks per input. Other scenarios retain six.

| Check | Purpose |
|---|---|
| Control | Verify that invalid requests preserve the original state |
| Weak | Compare the first and second resulting totals |
| First | Confirm that the intended business operation works |
| Repeat | Verify that the second application preserves the expected result |
| Retries | Verify every application through 20 for coupons and 10 for other scenarios |
| Independent | Confirm that separate carts operate independently |
| Reconstructed | Retry a coupon after a JSON round trip |
| Invalid after use | Preserve the redeemed state through an invalid request and a retry |
| Interleaved | Recheck both carts while alternating operations at distinct prices |
| Immutable | Check that the caller’s input is preserved |
| Valid and invalid replay (2) | Compare repeated requests and equivalent copies |
| Unsupported operations (2) | Preserve the state for two unknown operation names |
| Retained results | Detect changes to previously returned states |

The [current contract](fixtures/coupon-generalization.json) schedules 20 amounts × 15 checks × 2 rounds = **600 comparisons per implementation**. Earlier 12- and 17-input reports retain their original settings. The study panel summarizes fixed results. The saved run viewer displays the selected run’s own settings.

Incomplete or errored executions are handled separately.

---

##  Verification Verdicts

###  Checks Passed

The original defect was reproduced and all required candidate checks passed consistently across both execution rounds.

###  Blocked

A completed behavioral comparison identified an incorrect result.

The report includes the failed check and available expected and actual values.

###  Inconclusive

ProofGate could not establish a reliable verification result.

Possible causes include:

- Runtime exceptions
- Syntax errors
- Execution timeouts
- Missing test evidence
- Inconsistent execution
- Failure to reproduce the original defect

A human reviewer retains responsibility for the final merge decision.

---

##  Built with OpenAI Codex

ProofGate was developed using OpenAI Codex across the software development lifecycle.

Codex assisted with requirement analysis, regression test proposals, incorrect implementation examples, engineering improvements, testing and documentation.

### Independent test preparation

The authoring workflow is designed to keep candidate implementations outside the test preparation context.

Codex receives the behavioral requirements and proposes test examples.

The verification engine validates the structured contract before human approval.

```mermaid
flowchart LR
    A[Business Requirements] --> B[Codex Test Proposal]
    B --> C[Contract Validation]
    C --> D[Human Approval]
    D --> E[Frozen Contract]
    E --> F[Verification Engine]
    G[Candidate Patch] --> F
    F --> H[Evidence Report]
```

The optional Codex helper prepares a separate authoring directory. Independent evaluation requires maintaining separation between authoring and candidate evaluation contexts.

### Codex evidence

- [Codex Session Records](evidence/codex/)
- [Generated Coupon Contract](evidence/codex/coupon-contract.json)
- [Development Task Log](evidence/tasks.jsonl)
- [Contributor Instructions](AGENTS.md)
- [Evidence Guide](evidence/V3.md)

The included demonstration runs without requiring a paid API key.

---

##  Software Development Lifecycle

ProofGate follows all eight stages of the Build with Codex challenge.

| Stage | Project activity |
|---|---|
| **01 — Understand** | Identify false confidence caused by insufficient regression tests |
| **02 — Plan** | Define verification criteria, trust boundaries and expected verdicts |
| **03 — Build** | Implement the verification engine, CLI and dashboard |
| **04 — Test** | Evaluate correct, incorrect and errored implementations |
| **05 — Review** | Identify coverage gaps and strengthen repeated application checks |
| **06 — Document** | Maintain setup instructions, evidence and development records |
| **07 — Ship** | Publish the GitHub repository and deploy the live application |
| **08 — Automate** | Configure GitHub Actions for testing, benchmarking and artifact collection |

---

##  Technical Architecture

| Technology | Purpose |
|---|---|
| Node.js | Verification engine and CLI |
| Express.js | Dashboard server and demonstration API |
| Jest | Regression testing and execution |
| JavaScript | Candidate implementations and behavioral checks |
| AJV | Structured contract validation |
| Docker | Reproducible application environment |
| GitHub Actions | Automated testing and benchmark workflow |
| Render | Public deployment |
| OpenAI Codex | AI-assisted development and test preparation |
| HTML, CSS and JavaScript | Interactive dashboard |

---

##  Project Structure

```text
ProofGate/
├── .github/
│   └── workflows/          Automated CI workflows
├── docs/                   Project documentation
├── evidence/
│   ├── approved/           Human-approved verification records
│   ├── assessment/         Assessment results
│   ├── codex/              Codex-generated proposals and logs
│   ├── sample/             Historical demonstration records
│   └── v3/                 V3 verification evidence
├── fixtures/
│   ├── evaluation/         Synthetic evaluation candidates
│   ├── original.js         Original defective implementation
│   ├── correct.js          Correct implementation
│   ├── disabled.js         Disabled feature example
│   ├── constant.js         Hardcoded implementation
│   └── broken.js           Runtime failure example
├── public/                 Dashboard interface
├── src/                    Verification engine and server
├── tests/                  Automated test suites
├── AGENTS.md               Codex development instructions
├── Dockerfile              Container configuration
├── package.json            Dependencies and commands
└── README.md               Project overview
```

---

##  Installation

### Prerequisites

- Node.js 24 recommended
- npm
- Git
- Docker (optional)
- Codex CLI (optional)

### 1. Clone the repository

```bash
git clone https://github.com/Nivedithagowda2/ProofGate.git
cd ProofGate
```

### 2. Install dependencies

```bash
npm ci
```

### 3. Run automated tests

```bash
npm test
```

### 4. Run the verification showcase

```bash
npm run showcase
```

### 5. Run the benchmark

```bash
npm run benchmark
```

### 6. Start the dashboard

#### Windows PowerShell

```powershell
$env:PORT=4317
npm start
```

#### Linux / macOS

```bash
PORT=4317 npm start
```

Open [http://localhost:4317](http://localhost:4317).

---

##  Run Your Own Verification

### Step 1 — Review and approve a contract

```bash
npm run review
```

Inspect the requirements, expected values, challenge results and generated test harness.

Enter your reviewer name and type `APPROVE` only after reviewing the contract.

ProofGate generates a frozen verification ID.

### Step 2 — Evaluate candidate patches

Replace `FROZEN_ID` with the generated ID.

```bash
npm run showcase -- FROZEN_ID
```

### Step 3 — Verify an individual implementation

```bash
npm run gate -- verify FROZEN_ID fixtures/correct.js
```

### Step 4 — Review the evidence

Use **Refresh list** and search by contract, reviewer, UTC date or ID. Select a run and check its visible identifier. Older records without a run ID have a distinct legacy report ID.

Use **Download selected evidence** to export the displayed report. Review any incomplete evidence warning before relying on an archived verdict. See the [dashboard API and troubleshooting guide](docs/dashboard-reliability.md) and [local transfer measurements](evidence/performance/after/COMPARISON.md).

---

##  Available Commands

| Command | Description |
|---|---|
| `npm ci` | Install locked dependencies |
| `npm start` | Start the dashboard |
| `npm test` | Execute automated tests |
| `npm run demo` | Run the original demonstration |
| `npm run showcase` | Run the V3 demonstration |
| `npm run benchmark` | Evaluate the public benchmark |
| `npm run review` | Review and approve a coupon contract |
| `npm run propose` | Prepare an optional Codex authoring workspace |

---

##  Docker

Build the Docker image.

```bash
docker build -t proofgate .
```

Start the application.

```bash
docker run --rm -p 4173:4173 proofgate
```

Visit [http://localhost:4173](http://localhost:4173).

Run the verification showcase without container network access.

```bash
docker run --rm --network none proofgate npm run showcase
```

---

##  Development Evidence

ProofGate maintains structured evidence to support reproducibility and human review.

Evidence includes:

- Test contracts
- Regression test proposals
- Incorrect implementation challenges
- Human approval records
- Frozen verification settings
- Execution timestamps
- Candidate revision hashes
- Expected and actual outputs
- Benchmark results
- Verification verdicts
- Available Codex session metadata

Explore the [Evidence Directory](evidence/).

The automated workflow is available in [GitHub Actions](https://github.com/Nivedithagowda2/ProofGate/actions).

---

##  Security and Responsible Use

ProofGate V3 is a controlled demonstration designed for trusted synthetic implementations.

- The public dashboard displays saved verification records.
- The demonstration does not require API credentials.
- Arbitrary public code execution is outside the supported scope.
- Candidate evaluation uses separate local processes.
- Frozen artifacts are checked for changes using content hashes.
- Human approval is required for approved verification runs.
- Execution failures produce an inconclusive verdict when reliable comparisons are unavailable.
- Automatic merging is excluded.

Child processes alone do not provide a security sandbox. Only execute trusted candidate implementations.

Never include confidential employer code, customer information, credentials or private keys in verification evidence.

---

##  Current Limitations

ProofGate V3 currently focuses on deterministic JavaScript state transitions.

- Five predefined business scenarios
- Trusted CommonJS candidate implementations
- Fixed behavioral test templates
- Local reviewer labels without identity authentication
- Controlled synthetic benchmarks
- No guarantee of correctness beyond evaluated behavior

The public dashboard demonstrates recorded verification results and an interactive coupon replay. Full patch evaluation is performed through the local CLI.

---



---

##  Author

**Niveditha **

Built for the **Build with Codex Challenge** organized by GeeksforGeeks in collaboration with OpenAI.

- [GitHub Profile](https://github.com/Nivedithagowda2)
- [Project Repository](https://github.com/Nivedithagowda2/ProofGate)
- [Live Application](https://proofgate-yi13.onrender.com/)

---

<div align="center">

### AI can write the fix. How do we know it deserves to ship?

**ProofGate — Independent Verification for AI-Generated Bug Fixes**

Built with OpenAI Codex.

</div>
