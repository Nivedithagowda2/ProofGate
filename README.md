# ProofGate V3
Independent verification for proposed bug fixes. This local demonstration runs trusted synthetic CommonJS fixtures only. Never load untrusted code. Child processes are not a security boundary.

## Windows PowerShell
Extract into a new folder. Open PowerShell beside package.json with Node.js 24 and npm.

    npm ci
    npm test
    $env:PORT=4317
    npm start

Visit http://127.0.0.1:4317. Use Ctrl+C to stop. Change 4317 in both places if occupied. The dashboard opens the included V3 sample. Select late.js and compare uses 1–10. The first two totals are 900. The third becomes 810. Compare disabled.js, correct.js and broken.js. Try Replay bug and Download JSON. Under Saved runs choose the 12-patch archive for Niveditha’s original V2 approval. The archive records earlier settings. New settings require new approval.

## Run your own review
Open a second PowerShell in the same directory. Run npm run review. Inspect the contract, original, challenge and harness. Enter your name and type APPROVE only if satisfied. Run the exact npm run showcase command printed with your frozen ID. Refresh the browser. This is a local reviewer label, without authentication. Only sign off on the specific contract you reviewed.

Running npm run showcase alone creates an automated sample. npm run benchmark runs 60 public catalog cases and ten diagnostics. npm run demo runs four sample fixtures. For a single trusted standalone file use npm run gate -- verify FROZEN_ID fixtures/correct.js with your new ID. Exit codes 0, 1 and 2 denote passed, blocked and inconclusive respectively.

## Optional Codex assistance
npm run propose creates a separate temporary directory containing only an author prompt and prints PowerShell commands. Use them in order with a signed-in Codex CLI if desired. Check the generated proposal before importing. The final command validates the JSON and opens the same human review. The author receives no candidates through this helper. A temporary folder alone cannot enforce blindness. Use a fresh isolated profile for independent evaluations. Save actual CLI output and usage separately after checking for private information. No API credentials are needed for the included demo.

## Scope
The harness uses fixed checks. Inputs are whole units and contracts are checked with integer arithmetic. A sample passing result establishes only the recorded comparisons. It cannot guarantee every implementation, retry count or input. The synthetic third-use bug was designed during development and is a regression example, not a blind evaluation. No autonomous merge or arbitrary repository execution. See evidence/V3.md for results and remaining work. Earlier documentation under docs describes earlier versions.
