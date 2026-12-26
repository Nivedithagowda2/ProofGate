// Run from the root of a trusted ProofGate ce2b0dc checkout after npm ci.
// Usage: node path/to/replay.cjs [new-output.json]
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {execute,hash} = require(path.resolve('src/replay.js'));
const read = name => fs.readFileSync(name,'utf8');
const contract = read(path.join(__dirname,'contract.json'));
const {examples} = JSON.parse(contract);
const lock=JSON.parse(read('package-lock.json'));
const packages = [
  ['6.3.2','node_modules/semver'],
  ['7.8.6','node_modules/jest-snapshot/node_modules/semver']
];
function probe(satisfies, kind, spec) {
  spec.examples.forEach(([version,range,includePrerelease,want],i)=>{
    test(i+' matches',()=>expect(satisfies(version,range,{includePrerelease})).toBe(want));
  });
}
const bundle={kind:'semver-retrospective',spec:{amounts:examples.map((_,i)=>i),examples},
  repeats:2,timeout:30000,applications:1,checks:['matches'],classic:{},scenarios:{},harness:probe.toString()};
const result={project:'ProofGate ce2b0dc external replay',node:process.version,
  note:'Custom replay adapter. No native CLI approval or blind evaluation. Comparisons are repeated twice.',
  sha256:{contract:hash(contract),adapter:hash(read(__filename)),lock:hash(read('package-lock.json')),
  replay:hash(read('src/replay.js')),instrument:hash(read('src/instrument.js'))},runs:[]};
for (const [version,dir] of packages) {
  assert.equal(lock.packages[dir].version,version);
  const location=path.resolve(dir);
  assert.equal(JSON.parse(read(path.join(location,'package.json'))).version,version);
  const src='module.exports = require('+JSON.stringify(location)+').satisfies;';
  const r=execute(bundle,{library:src});
  if(!r.rows) throw Error('Inconclusive for '+version+': '+r.code);
  const rows=r.rows.library;
  assert.equal(rows.length,examples.length*2);
  const failed=[];
  for(const [index,example] of examples.entries()){
    const pair=rows.filter(x=>x.index===index).sort((a,b)=>a.round-b.round);
    assert.deepEqual(pair.map(x=>x.round),[1,2]);
    assert.equal(pair[0].actual,pair[1].actual);
    for(const item of pair){
      assert.equal(item.expected,example[3]);assert.equal(typeof item.actual,'boolean');
      assert.equal(item.status,item.actual===example[3]?'pass':'fail');
    }
    if(pair[0].status==='fail')failed.push(index+1);
  }
  result.runs.push({version,dir,failedExampleNumbers:failed,passedPerRound:examples.length-failed.length,
     rounds:2,observations:rows});
  console.log(version,examples.length-failed.length,'of',examples.length,'passed per round. Failed examples',failed);
}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(result,null,2)+'\n',{flag:'wx'});
