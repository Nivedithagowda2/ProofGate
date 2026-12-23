const {execute,plan,read,hash}=require('../src/replay');
const fs=require('node:fs');
test('a third-use discount escapes weak equality but fails the sequence',()=>{
 const j=execute(plan('coupon'),{late:read('fixtures/evaluation/late.js')});
 const rows=j.rows.late;
 expect(rows.filter(x=>x.status==='fail').every(x=>x.check==='retries')).toBe(true);
 expect(rows.find(x=>x.check==='retries')).toMatchObject({status:'fail'});
 expect(rows.find(x=>x.check==='retries').actual.slice(0,3).map(s=>s.value)).toEqual([900,900,810]);
},40000);
test('archive links draft, approval, original report and summary',()=>{
 const dir='evidence/approved/';
 const fetchRecord=prefix=>{
 const file=fs.readdirSync(dir).find(n=>n.startsWith(prefix+'-'));
 const data=JSON.parse(read(dir+file));
 const id=file.slice(prefix.length+1,-5);
 if(prefix!=='verification')expect(hash(JSON.stringify(data))).toBe(id);
 return {data,id};
 };
 const draft=fetchRecord('draft'), frozen=fetchRecord('frozen'), run=fetchRecord('run'), summary=fetchRecord('verification');
 expect(frozen.data.draftId).toBe(draft.id);
 expect(frozen.data.bundle).toEqual(draft.data.bundle);
 expect(run.data.id).toBe(frozen.id);
 expect(run.data.bundle).toEqual(frozen.data.bundle);
 expect(summary.data.results).toEqual(run.data.results);
 expect(summary.data.runId).toBe(run.data.runId);
 expect(summary.data.frozenId).toBe(frozen.id);
});
