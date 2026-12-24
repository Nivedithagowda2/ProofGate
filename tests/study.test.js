const study = require('../public/study.json');
const final = require('../evidence/reliability/regression/predictions-e640013a-9bff-4512-91e9-49fca6037e5b.json');
const rows = study.candidates;

test('public regression records match all approved candidate digests and verdicts', () => {
  expect(study.regressionFreeze).toBe(final.frozenId);
  expect(study.regressionRun).toBe(final.runId);
  expect(new Set(rows.map(r => r.id)).size).toBe(30);
  expect(rows).toHaveLength(30);
  for (const row of rows) {
    expect(row.sha256).toBe(final.revisions[row.id]);
    expect(row.regression).toBe(final.results.find(x => x.name === row.id).verdict);
  }
});
test('the same faults support both comparisons and the later regression', () => {
  const faults = rows.filter(x => x.label === 'defective');
  expect(faults).toHaveLength(25);
  expect(faults.filter(x => x.repeatOnlyPassed === false)).toHaveLength(5);
  expect(faults.filter(x => x.initial === 'Blocked')).toHaveLength(20);
  expect(faults.filter(x => x.regression === 'Blocked')).toHaveLength(25);
  const controls = rows.filter(x => x.label === 'intended-correct');
  expect(controls).toHaveLength(5);
  expect(controls.every(x => x.repeatOnlyPassed && x.initial === 'Checks passed' &&
    x.regression === 'Checks passed')).toBe(true);
});
