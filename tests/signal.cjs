const assert = require('node:assert/strict');
const signal = require('../public/signal.js');
const {seconds,hz,rates,sample,csv} = signal;
assert.equal(seconds,6);
assert.equal(hz,250);
assert.deepEqual(rates,[72,118,83]);
for(let mode=0;mode<3;mode++) {
  const end = 9.75;
  const rows = csv(end,mode).trim().split('\r\n');
  assert.equal(rows.length,1501);
  let spikes = 0, last=0;
  for(let i=0;i<seconds*hz;i++) {
    const [,time,y,bpm] = rows[i+1].split(',');
    assert.equal(+time,i/hz);
    assert.equal(+bpm,rates[mode]);
    const expected = sample(end-seconds+i/hz, mode);
    assert.ok(Math.abs(+y-expected)<0.000006);
    if(last < .6 && expected >= .6) spikes++;
    last=expected;
  }
  assert.ok(Math.abs(spikes-rates[mode]*seconds/60) <= 1);
}
assert.ok(sample(.456*60/83,2) - sample(.456*60/72,0) > .16);
console.log('PASS 3 synthetic scenarios and 4500 CSV rows');
