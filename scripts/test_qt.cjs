const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const window={};
vm.runInNewContext(fs.readFileSync(require.resolve('../assets/visual-lessons.js'),'utf8'),{window});
const lessons=window.physiologyLessons.filter(l=>l.qt);
test('four QT lessons with eight graded decisions, review cards and valid scenarios',()=>{
  assert.equal(lessons.length,4);
  const expected={qt:[1,0],'qt-salts':[2,0],'qt-rate':[1,2],'qt-genes':[0,1]};
  for(const lesson of lessons){
    assert.ok(lesson.qt.includes('normal'));
    for(const key of lesson.qt)assert.ok(window.qtExamples[key]);
    [lesson.decision,lesson].forEach((item,i)=>{
      assert.ok(item.reviewPrompt && item.reviewAnswer);
      assert.equal(item.choices.filter(c=>c.correct).length,1);
      assert.ok(item.choices[expected[lesson.id][i]].correct);
    });
  }
});
test('slow rate alone preserves reference QTcF and combined examples exceed 500 ms',()=>{
  const qt=key=>{const [,rate,interval]=window.qtExamples[key];return Math.round(interval/Math.cbrt(60/rate));};
  assert.equal(qt('slow'),qt('normal'));
  assert.ok(qt('pause')>500 && qt('stack')>500);
  assert.equal(qt('drug'),qt('two'));
});
const {start,act,read}=window.qtCase;
test('prevention corrects the triggers and leaves time for drug clearance',()=>{
  let s=start();
  s=act(s,'hold');
  assert.equal(read(s).qt,590);
  s=act(s,'k');
  assert.ok(read(s).qt<590);
  s=act(act(s,'mag'),'observe');
  assert.equal(s.phase,'recovered');
  assert.equal(read(s).model,'normal');
});
test('magnesium suppresses runs without normalizing QT and an extra drug can worsen the course',()=>{
  const worse=act(start(),'extra');
  assert.equal(worse.phase,'runs');
  assert.ok(read(worse).qt>read(start()).qt);
  const better=act(worse,'mag');
  assert.equal(better.phase,'sinus');
  assert.equal(read(better).qt,read(worse).qt);
  assert.equal(act(better,'observe').phase,'sinus');
});
test('sustained VT needs shock and can recur without trigger correction',()=>{
  const vt=act(act(start(),'observe'),'adenosine');
  assert.equal(read(vt).qt,null);
  assert.equal(act(vt,'mag').phase,'sustained');
  const shocked=act(vt,'shock');
  assert.equal(shocked.phase,'post');
  assert.equal(shocked.k,false);
  assert.equal(act(shocked,'observe').phase,'runs');
  assert.equal(act(start(),'shock').shocks,0);
});
test('only the refractory acquired case uses expert pacing to suppress pauses',()=>{
  const s=start(true);
  assert.equal(act(s,'observe').phase,'sustained');
  const paced=act(s,'pace');
  assert.equal(read(paced).rate,90);
  assert.equal(act(paced,'observe').phase,'recovered');
  assert.equal(act(start(),'pace').paced,false);
});

const monitorSource=fs.readFileSync(require.resolve('../assets/visual-lab.js'),'utf8');
const signal=vm.runInNewContext(monitorSource.slice(0,monitorSource.indexOf('function createQtMonitor'))+'\nqtSignal');
test('ECG sinus beats follow rate, with T ending at the specified QT',()=>{
  for(const rate of [40,45,60]){
    const s={rate,qt:590,phase:'sinus'};
    assert.ok(signal(s,225+37)>1);
    assert.ok(signal(s,225+37+60000/rate)>1);
    assert.ok(signal(s,225+478)>.3);
    assert.ok(Math.abs(signal(s,225+590))<.001);
  }
});
test('a short torsades run returns to sinus while sustained VT keeps twisting',()=>{
  const run={phase:'runs',qt:590,rate:45},vt={phase:'sustained',qt:null,rate:45};
  for(let t=0;t<2400;t+=10)assert.equal(signal(run,t),signal(vt,t));
  assert.ok(signal(run,2690+37)>1);
  assert.ok(Math.abs(signal(run,3800))<.01);
  assert.ok(Math.abs(signal(vt,3800))>.01);
});
