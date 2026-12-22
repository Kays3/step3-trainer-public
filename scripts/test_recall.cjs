const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const html=require('node:fs').readFileSync(require.resolve('../index.html'),'utf8');
const next=vm.runInNewContext(html.slice(html.indexOf('function nextState('),html.indexOf('function ivlLabel('))+'\nnextState',{
  ymd:()=> '2026-01-02',addDays:(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
});
test('four recalls defer short intervals, respect longer intervals and reset on misses',()=>{
  const st={ivl:1,reps:3,ease:2,recalls:['2025-12-31','2026-01-01','2026-01-02']};
  assert.equal(next(st,1,false).due,'2026-01-07');
  assert.equal(next({...st,ivl:10},2,true).ivl,20);
  assert.equal(next(st,0,true).recalls.length,0);
  assert.equal(st.recalls.length,3);
  assert.equal(next({...st,recalls:['2025-12-26',...st.recalls.slice(1)]},1,false).ivl,2);
  assert.equal(next(undefined,2,true).ivl,3);
});
