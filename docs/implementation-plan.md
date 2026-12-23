# Implementation plan and acceptance

| Priority | Cost | Decision | Measurable check |
| --- | --- | --- | --- |
| P0 | Small | Compile a closed JSON Schema and use integer arithmetic by kind | All five built-ins accepted, malformed, duplicate and wrong vectors rejected before execution |
| P0 | Medium | Keep Jest and existing probe, instrument comparisons and validate paired rows | Two rounds of five checks per input, stable values, no error counted as reproduction |
| P0 | Medium | Bind new runner dependencies to new drafts and recheck the challenge | Changed plans require fresh review, historical files remain untouched |
| P1 | Small | Separate run UUID from frozen digest and show basenames | Repeated verifies yield distinct reports, old samples readable |
| P1 | Medium | Evaluate public synthetic faults after drafting | Retain 20 original decisions, aim for 70 distinct scenarios, separate diagnostics and fail on unexpected classifications |
| P1 | Small | Preserve CLI and CI artifacts | npm ci, tests, benchmark, local HTTP smoke, Docker if available, record limitations |

No automatic review, repair, publication or merge. Keep sample bypass explicit. Keep missing metadata unknown.
