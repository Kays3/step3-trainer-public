const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const data=html.slice(html.indexOf('const clinicalDrills='),html.indexOf('let Q=BASEQ.slice()'));
const {BASEQ,topGups,pairedCases,abstractSets,drugSets,pairedROC,pairedRead}=vm.runInNewContext(
 'const BASEQ=[];'+data+';({BASEQ,topGups,pairedCases,abstractSets,drugSets,pairedROC,pairedRead})');
test('study routes have sections, unique controls and static permalinks',()=>{
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
 assert.equal(ids.length,new Set(ids).size);
 for(const [,key,slug] of html.matchAll(/data-t="([^"]+)" data-path="([^"]*)"/g)){
   assert.ok(ids.includes('tab-'+key),key);
   if(slug)assert.ok(fs.readFileSync(path.join(root,slug+'.html'),'utf8').includes('permalink: /'+slug+'/'));
 }
});
test('linked assessments stay out of standalone draws and remain retryable',()=>{
 const linked=[...pairedCases,...[...abstractSets,...drugSets].flatMap(d=>d.items)];
 const all=[...BASEQ,...linked];
 assert.equal(new Set(all.map(q=>q.id)).size,all.length);
 assert.equal(topGups.length,30);
 assert.equal(pairedCases.length,7);
 for(const q of all)assert.ok(q.id&&q.s&&q.e&&q.o[q.a],q.id);
 for(const study of abstractSets)assert.equal(study.items.length,3);
 const retry=vm.runInNewContext(html.slice(html.indexOf('function retryAction('),html.indexOf('let recallIndex='))+';retryAction',
 {QIDX:Object.fromEntries(BASEQ.map(q=>[q.id,q])),pairedCases,abstractSets,drugSets});
 for(const q of all)assert.equal(typeof retry(q.id),'function');
 assert.equal(retry('unknown'),undefined);
});
test('both scene assets and the reduced-motion still are available offline',()=>{
 const build=fs.readFileSync(path.join(root,'scripts/build_desktop.py'),'utf8');
 for(const name of ['reef-study.webp','astra-still.jpg','astra-sea.gif']){
   assert.ok(html.includes('assets/'+name)&&build.includes(name)&&fs.statSync(path.join(root,'assets',name)).size);
 }
});
