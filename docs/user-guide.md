# Local user and release guide

Install Node 22+ and npm. Run the following in the directory containing package.json.

    npm ci
    npm test
    npm run demo
    npm run benchmark
    npm start

Open http://127.0.0.1:4173 and refresh after new runs. If occupied, use PowerShell `$env:PORT='4196'; npm.cmd start` or POSIX `PORT=4196 npm start`. Keep the server on loopback. Select a coupon run and press Replay bug. For 1000 the original produces 900 then 810. The expected repeat is 900. Select a candidate filename, inspect its explanation, and expand evidence for actual and expected values in both rounds. The table's expected column describes a valid application. Control preserves the input. Weak compares the second total to the first.

## Contract and review

A custom coupon contract file contains one object.

    {
      "report": "Coupon was applied twice",
      "rule": "Take 10% off once, rounding the resulting total half up",
      "amounts": [125, 1000],
      "expected": [113, 900]
    }

Use exactly these four fields. Text is nonblank and at most 2000 characters. Provide 2 to 30 distinct nonnegative safe integer inputs with matching safe integer results. Stock requires at least two units. Voucher subtracts 50 down to zero, shipping adds 60, points adds 25 and stock subtracts two. Equal results for distinct inputs are allowed. The original must reproduce the duplicate effect.

For independent drafting provide the author only the agreed contract, original, disabled training fixture and replay machinery. A separate operator can stage package files, src/author.js, replay.js, contract.js, contract.schema.json, evidence.js and instrument.js with those fixtures and a contracts.json containing just the agreed kind. After npm ci, use the author entry point there, for example `node -e "require('./src/author').draft('coupon')"`. Keep candidates, reports, labels and evaluation fixtures outside that workspace. Transfer the unchanged draft to the review workspace. The normal CLI equivalents are below.

    npm run gate -- draft coupon contract.json
    npm run gate -- approve DRAFT_ID "Reviewer" --approve
    npm run gate -- verify FROZEN_ID candidate.js

Run the second command only after human inspection of the draft, probe, numbers and challenge. Substitute full printed IDs. Introduce candidates after approval. Use the same frozen version for comparisons. Preserve .proofgate files. A digest mismatch or plan change requires investigation and a new reviewed draft. Exit 0 means checks passed, 1 means blocked and 2 means inconclusive or invalid input. Correct missing files or runner failures before judging behavior.

## Release checklist

1. Repeat installation and both suites in a clean checkout. Check the JSON totals and exit codes. Inspect the dashboard at desktop and mobile widths.
2. Run the Docker commands in README.md with a working engine. Verify non-root execution, writable temporary storage and loopback access.
3. Check the Actions job and download verification-evidence. Review logs for private paths and data before sharing. Exclude node_modules, .proofgate, secrets and raw local logs from release packages.
4. Record the tested revision, dependency lock, measurements, human review status and unresolved issues. Keep publication and merge decisions manual.
