const {draft,load,freeze}=require('./author');
const fs=require('node:fs');
const readline=require('node:readline/promises');
async function main(){
  const inspect=process.argv[2]==='--inspect';
  const file=process.argv[2]||'fixtures/coupon-generalization.json';
  const id=inspect?process.argv[3]:draft('coupon',JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
  const {bundle,challenge}=load('draft',id);
  if(inspect)console.log(JSON.stringify(bundle.spec,null,2));
  console.log(bundle.original,bundle.harness);
  if(bundle.classic)console.log(JSON.stringify(bundle.classic,null,2));
  if(bundle.scenarios)console.log(JSON.stringify(bundle.scenarios,null,2));
  console.log('Rounds',bundle.repeats,'Timeout (ms)',bundle.timeout,'Jest',bundle.jest);
  if(inspect){
    console.table(bundle.checks.map(check=>{
      const counts={check};
      for(const [name,rows] of Object.entries(challenge.rows))
        counts[name+' failures']=rows.filter(row=>row.check===check&&row.status==='fail').length;
      return counts;
    }));
    console.log('Full evidence in .proofgate/draft-'+id+'.json');
    return;
  }
  const rl=readline.createInterface({input:process.stdin,output:process.stdout});
  try{
    const reviewer=(await rl.question('Reviewer name (blank cancels) > ')).trim();
    if(!reviewer||await rl.question('After reviewing the examples and tests, type APPROVE to freeze > ')!=='APPROVE')return;
    const frozen=freeze(id,reviewer);
    console.log('Frozen',frozen);
    console.log('npm run showcase -- '+frozen);
  }finally{rl.close()}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
