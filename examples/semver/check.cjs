// Run from the repository root. Keep the original experiment and result immutable.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const baseline = require('../../public/semver-results.json');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'proofgate-semver-'));
try {
  const file = path.join(temp, 'observed.json');
  execFileSync(process.execPath, [path.join(__dirname, 'replay.cjs'), file],
    { stdio: 'inherit', timeout: 90000 });
  const observed = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const key of ['contract', 'adapter']) {
    assert.equal(observed.sha256[key], baseline.sha256[key], key + ' changed since the archived run');
  }
  assert.deepEqual(observed.runs.map(r => [r.version, r.failedExampleNumbers, r.observations.length]),
    [['6.3.2', [1, 9, 10, 11], 24], ['7.8.6', [], 24]]);
  assert.deepEqual(observed.runs, baseline.runs);
  console.log('48 observations matched the archived semver case on ' + process.version);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
