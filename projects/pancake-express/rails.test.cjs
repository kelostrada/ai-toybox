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
