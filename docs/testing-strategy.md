# Testing strategy

Run npm ci, npm test and npm run benchmark from the project root. Use npm.cmd in PowerShell if script execution is restricted.

- gate.test.js covers verdicts, training, integrity, syntax and HTTP replay. Tampering is simulated through a read mock so frozen bytes stay intact.
- reliability.test.js checks all five arithmetic rules, malformed input, duplicate and changing evidence, exceptions imitating matcher text, module setup failure, syntax, a process deadline, comparison capture and HTTP errors.
- dashboard.test.js runs the shipped script with a minimal simulated DOM and synthetic responses. It checks filenames, selection, explanations and coupon replay. Visual layout needs a browser smoke test.
- The benchmark checks both verdict and reason code. A wrong verdict, wrong fault class, unexpected count or failed diagnostic makes the command exit nonzero. An execution failure may stop the command before a summary exists. CI preserves partial files and the Jest JSON even on failure.

## Independence and review

The assessment retained the original probe and inputs. The public evaluation catalog uses one alternative calculation per rule, domain-specific faults, a missing retry guard, module-wide state and an ignored validity flag. Review the formula, the affected input and the expected classification before accepting new cases. For example, 125 distinguishes half-up rounding from truncation. A 40-unit voucher balance distinguishes flooring from a negative debit. A zero points balance exposes a truthiness guard. Shared state suppresses the next independent operation.

These are engineering regression cases with known labels. A future blind evaluation needs an independent custodian to keep unpublished candidates and results outside the author workspace. Freeze the reviewer-approved suite before revealing that set. Preserve misses as findings and version future tests separately.
