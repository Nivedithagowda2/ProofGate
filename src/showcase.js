const fs = require('node:fs');
const { draft, freeze } = require('./author');
const { evaluate } = require('./verify');
const id = process.argv[2] || freeze(draft('coupon',require('../evidence/codex/coupon-contract.json')), 'Automated sample',true);
const report=evaluate(id,{
  disabled:'fixtures/disabled.js', late:'fixtures/evaluation/late.js',
  correct:'fixtures/correct.js', constant:'fixtures/constant.js', broken:'fixtures/broken.js'
});
console.table(report.results.map(({filename,weak,verdict,code})=>({filename,weak,verdict,code})));
if(report.results.map(x=>x.code).join()!=='assertion_failure,assertion_failure,passed,assertion_failure,runtime_exception') process.exitCode=1;
