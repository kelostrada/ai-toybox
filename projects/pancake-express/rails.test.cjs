const assert = require('node:assert/strict');
require('../../public/pancake-express/rails.js');
const {railway,Train} = globalThis.PancakeRails;
for (const portrait of [true,false]) for (let bits=0; bits<8; ++bits) {
  const loco=new Train(railway(portrait));
  loco.switches=[0,1,2].map(n=>(bits>>n)&1);
  const expected=loco.switches.map((s,i)=>s+i*2).concat(-1);
  const saw=[];
  for (let i=0; i<2000 && !saw.includes(-1); i++) {
    const old=[0,154,262].map(d=>loco.locate(d));
    loco.advance(6,n=>{ saw.push(n); if(n>=0) loco.switches[n>>1]^=1; });
    old.forEach((v,j)=>{
      const w=loco.locate([0,154,262][j]);
      assert(Math.hypot(w.x-v.x,w.y-v.y)<=6.01,'wheels jumped');
    });
  }
  assert.deepEqual(saw,expected);
}
console.log('All 16 circuits closed with two wagons and mid-trip switch changes.');

// Model two consecutive breakfasts with the device turning on every section.
// The rolling stock must stay on the path it entered. The choices just made
// apply to the following trip even when the map has changed in between.
const layouts=[railway(false,1.19,.88),railway(true,.98,1.22),railway(true,1.3,1),railway(false,1,1.18)];
for(let bits=0;bits<8;bits++){
  const train=new Train(layouts[0]);
  train.switches=[0,1,2].map(n=>(bits>>n)&1);
  let turn=0;
  for(let lap=0;lap<2;lap++){
    const saw=[];
    const expected=train.switches.map((s,i)=>s+i*2).concat(-1);
    for(let i=0;i<7;i++){
      assert.equal(train.index,i);
      const callback=stop=>saw.push(stop);
      train.advance(train.pick(i).length*.28,callback);
      const before=train.locate();
      if(i%2)train.switches[(i-1)/2]^=1;
      train.resize(layouts[++turn%layouts.length]);
      const after=train.locate();
      assert.equal(after.stop,before.stop);
      assert(Math.abs(after.f-before.f)<1e-8);
      train.advance(train.pick(i).length-train.d+.001,callback);
    }
    assert.deepEqual(saw,expected);
  }
}
console.log('Eight pairs of opposite routes passed with mid-section rotations.');
