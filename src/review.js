const {draft,load,freeze}=require('./author');
const fs=require('node:fs');
const readline=require('node:readline/promises');
async function main(){
  const file=process.argv[2]||'evidence/codex/coupon-contract.json';
  const id=draft('coupon',JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')));
  const {bundle}=load('draft',id);
  console.log(bundle.original,bundle.harness);
  console.log('Rounds',bundle.repeats,'Timeout (ms)',bundle.timeout,'Jest',bundle.jest);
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
