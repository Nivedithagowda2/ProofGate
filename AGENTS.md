# ProofGate contributors
Use Node 22+ and npm ci. Run npm test and npm run benchmark after verifier changes.
Keep the test author in a clean context with only the approved contract, replay harness, original and training faults. Never give it candidates or held-out cases. Human review precedes freezing. Do not edit frozen versions, loosen assertions to pass, or interpret an execution error as a reproduced bug.
Treat all examples as synthetic. Use only trusted local fixtures. No credentials, external transactions or automatic merges.
Record actual tasks with node src/log.js and document all eight stages. Never fabricate approval, model settings, usage, timing or reviews.

Keep fixtures/evaluation and benchmark reports out of author workspaces. Run the catalog only after sample freezing. Report candidate verdicts separately from verifier diagnostics. Schema, arithmetic, instrumentation or runner changes require new drafts. Never rewrite an existing artifact to migrate it.
