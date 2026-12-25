# ProofGate V3 Documentation Audit

Read-only focused audit of the requested repository documentation and package metadata.

## Scope and counts

- Files inspected: 20 (README.md, AGENTS.md, evidence/START-HERE.md, package.json, and 16 Markdown files under docs/).
- Relative internal file links checked: 67.
- Confirmed broken links: 9, all in the historical V2 guide (D-01).
- Confirmed outdated statements: 1 (D-02).
- Unsupported or overstated claims: 1 (D-03).
- Remaining uncertainties: this offline audit did not execute the demonstration catalog or independently reproduce the recorded results; remote demo availability was not checked.

## Findings

### D-01 — Historical V2 guide contains broken relative links

- **Severity:** Medium
- **File and line:** `docs/V2-README.md:44-48`
- **Existing statement:** Lines 44–48 link to `docs/benchmark-results.md`, `docs/user-guide.md`, `docs/architecture.md`, `docs/testing-strategy.md`, `docs/known-limitations.md`, `docs/architecture-review.md`, `docs/implementation-plan.md`, `evidence/INDEX.md`, and `evidence/assessment/README.md`.
- **Supporting evidence:** Relative to `docs/V2-README.md`, those resolve under `docs/docs/` or `docs/evidence/`, which do not exist. The intended docs files are in the same `docs/` directory and evidence targets are under `../evidence/`. The link scan checked 67 relative file links and confirmed 9 unresolved targets.
- **Recommended correction:** Use same-directory filenames for docs targets and `../evidence/...` for evidence links. Keep the document labeled historical V2 material.
- **Confidence:** High

### D-02 — Test count presented as current without a current run

- **Severity:** Low
- **File and line:** `README.md:12`
- **Existing statement:** Badge says `Tests-125/125_Passed`; later the benchmark section says “The suite includes 123 engineering tests and two study consistency tests.”
- **Supporting evidence:** 123 + 2 = 125, so the count is internally consistent. However, the badge presents a current pass result and this audit did not run tests or locate a linked current run supporting that status.
- **Recommended correction:** Link the badge to current test output or describe it as the result of a specific recorded run; otherwise remove the live-result implication.
- **Confidence:** Medium

### D-03 — Introductory capability claim is broader than the supplied evidence

- **Severity:** Low
- **File and line:** `README.md:5`
- **Existing statement:** “ProofGate helps developers detect incorrect patches before they reach production.”
- **Supporting evidence:** The README later limits its results to a supplied synthetic benchmark and says they do not establish universal accuracy or guarantee correctness on unseen production software.
- **Recommended correction:** Qualify the introduction as detecting selected defects in supplied synthetic examples, consistent with the benchmark limitation.
- **Confidence:** Medium

## Verified documentation details

- Documented `npm test`, `npm run demo`, `npm run benchmark`, `npm start`, `npm run gate`, `npm run review`, and `npm run showcase` commands map to package scripts. `npm ci` is an npm command rather than a package script. `npm run propose` also exists.
- README clearly distinguishes the first evaluation of 30 unseen synthetic implementations (20 of 25 defects caught; five controls accepted) from the later same-set result (25 of 25, explicitly described as regression coverage).
- README separates current 64 expected verdict/reason checks and 15 diagnostics from historical V3 results of 60/60 and 10/10. V2-README is historical; its older counts are not classified as outdated.
- Independent-repair material is described as pending/unapproved. `docs/verification-hardening.md` separates before measurements from the proposed contract, and `docs/behavior-proposal/integration-plan.md` states that no full replay, approval, freezing, evaluation, or benchmark was performed. No contradictory independent-repair result was confirmed.
- First-time onboarding is understandable from README and `docs/user-guide.md`; broken links in the historical guide impair navigation but not the current README path.
