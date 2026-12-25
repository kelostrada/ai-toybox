import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../../public/wobble-pots/clay.js';
const {shapes, make, press, voice, spline} = globalThis.Pots;

test('a fingertip shapes the near clay, leaving the far end alone',()=>{
  const p=make(), old=p.r.slice();
  press(p,.5,97);
  assert.equal(spline(p.r,.5),97);
  assert.ok(Math.abs(old[0]-p.r[0])<.1);
  press(p,.5,171);
  assert.equal(spline(p.r,.5),171);
  assert.ok(voice(make(7)).step>voice(make(2)).step);
});
test('a saved profile survives a wild ride and a round trip',()=>{
  for(let n=0;n<shapes.length;n++) {
    const p=make(n);
    for(let i=0;i<200;i++) press(p,(i%41)/40,i%2?999:-99);
    assert.ok(p.r.every(r=>r>=34 && r<=179));
    assert.deepEqual(JSON.parse(JSON.stringify(p)),p);
  }
});
