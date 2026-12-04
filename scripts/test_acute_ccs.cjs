const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const start = html.indexOf('const AcuteCCS =');
const end = html.indexOf('\n})();', start);
assert.ok(start > 0 && end > start);
const sim = vm.runInNewContext(html.slice(start, end + 6) + '\nAcuteCCS');
function enter(s, ...ids) {
  for (const id of ids) assert.equal(sim.place(s, id), '', id);
}
function milestone(s, label) {
  return sim.grade(s).rows.find(r => r.label.includes(label));
}

test('ECG and cath activation are both needed for reperfusion', () => {
  for (const single of ['cath', 'ecg']) {
    const s = sim.create('stemi');
    enter(s, single);
    sim.advance(s, 90);
    assert.equal(s.pciAt, null);
    assert.match(sim.vitals(s), /pain 9/);
  }
  const s = sim.create('stemi');
  enter(s, 'iv', 'monitor', 'aspirin', 'ecg', 'troponin');
  assert.match(sim.place(s, 'ecg'), /pending/);
  sim.advance(s, 3);
  assert.match(s.events.at(-1).text, /reciprocal depression/);
  assert.ok(!s.events.some(e => e.test === 'troponin'));
  enter(s, 'cath', 'p2', 'heparin', 'statin', 'dapt');
  sim.advance(s, 35);
  assert.equal(s.pciAt, 38);
  assert.match(sim.vitals(s), /pain 1/);
  enter(s, 'vitals');
  sim.move(s, 'Monitored coronary care');
  assert.equal(sim.grade(s).pct, 100);
  enter(s, 'lysis');
  assert.equal(sim.grade(s).penalty, 2);
  assert.ok(sim.grade(s).pct < 100);
});

test('delayed ECG and reperfusion receive partial credit with accurate timestamps', () => {
  const s = sim.create('stemi');
  enter(s, 'cath');
  sim.advance(s, 65);
  enter(s, 'ecg');
  sim.advance(s, 100);
  assert.equal(s.pciAt, 103);
  assert.equal(milestone(s, '12-lead ECG').value, 1);
  assert.equal(milestone(s, 'Achieve reperfusion').at, 103);
  assert.equal(milestone(s, 'Achieve reperfusion').value, 1);
  assert.equal(milestone(s, 'Reassess after').value, 0);
});

test('sepsis responds to fluids, pressor, oxygen and antibiotics. Lactate reflects sample time', () => {
  const s = sim.create('sepsis');
  enter(s, 'iv', 'monitor', 'o2', 'cultures', 'beta', 'atypical', 'lactate', 'fluid', 'urine');
  sim.advance(s, 10);
  assert.match(sim.vitals(s), /MAP 61/);
  assert.match(sim.vitals(s), /91%/);
  enter(s, 'vitals', 'pressor');
  sim.advance(s, 3);
  assert.match(sim.vitals(s), /MAP 71/);
  sim.advance(s, 30);
  enter(s, 'lactate');
  sim.advance(s, 10);
  assert.match(s.events.at(-1).text, /4.6 mmol/);
  enter(s, 'lactate');
  sim.advance(s, 10);
  assert.match(s.events.at(-1).text, /2.8 mmol/);
  sim.move(s, 'Monitored coronary care');
  assert.equal(milestone(s, 'ICU-level').value, 0);
  sim.move(s, 'Intensive care unit');
  assert.equal(sim.grade(s).pct, 100);
});

test('untreated shock deteriorates, antibiotic sequencing and fluid tolerance affect the chart', () => {
  const s = sim.create('sepsis');
  assert.equal(sim.grade(s).pct, 0);
  enter(s, 'combo', 'cultures', 'fluid');
  assert.equal(milestone(s, 'blood cultures').value, 1);
  sim.advance(s, 10);
  enter(s, 'fluid');
  sim.advance(s, 10);
  assert.match(sim.place(s, 'fluid'), /withheld/);
  assert.equal(s.fluidLitres, 2);
  const untreated = sim.create('sepsis');
  sim.advance(untreated, 95);
  assert.match(sim.vitals(untreated), /obtunded/);
  sim.move(untreated, 'Home');
  assert.equal(sim.grade(untreated).pct, 0);
  assert.equal(sim.grade(untreated).penalty, 2);
});

test('order aliases work, duplicate doses and pending measurements are refused', () => {
  const s = sim.create('stemi');
  assert.equal(sim.matches('EKG')[0].id, 'ecg');
  assert.equal(sim.matches('no such order').length, 0);
  enter(s, 'aspirin', 'ecg');
  assert.match(sim.place(s, 'aspirin'), /Already ordered/);
  assert.match(sim.place(s, 'ecg'), /pending/);
  sim.advance(s, 3);
  enter(s, 'ecg');
  assert.equal(s.actions.length, 3);
});
