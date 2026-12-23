// Create a separate workspace. No local patches or evidence are copied.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os');
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'proofgate-author-'));
const prompt='Propose a regression contract for a 10% coupon applied once per cart. Repeated valid applications must preserve the first discounted total. Round the final amount to whole rupees, half up. Return only JSON with report and rule strings and amounts and expected arrays. Choose 12 distinct positive integers below 10000 covering ties, small totals and varied prices. Include 1000 and 2000. No tools, code, directory inspection or fixes.';
fs.writeFileSync(path.join(folder,'prompt.txt'),prompt);
console.log('Run in PowerShell with a configured Codex CLI. Review the response before importing.');
const quote=s=>"'"+s.replaceAll("'","''")+"'";
console.log('Push-Location '+quote(folder));
console.log('Get-Content -Raw prompt.txt | codex exec --skip-git-repo-check --sandbox read-only -o proposal.json -');
console.log('Pop-Location');
console.log('npm run review -- '+quote(path.join(folder,'proposal.json')));
