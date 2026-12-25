const test = require('node:test');
const assert = require('node:assert/strict');
const { close, through, wire, crossings, oval } = require('../../public/pocket-planets/paths.js');
const near = (x,y) => assert.ok(Math.abs(x-y)<1e-6);
test('a lopsided loop visits every finger sample, including after a turn of the phone', () => {
  const samples=[[.2,.3],[.58,.29],[.52,.38],[.52,.38],[.56,.36],[.7,.3],[.81,.8]];
  const path=close(samples,390,800);
  for(const [w,h] of [[390,800],[800,390]]) {
    const line=wire(path,w,h);
    samples.forEach(([x,y],i) => {
      const p=line.at(line.pts[i].d/line.length+3);
      near(p.x,x*w); near(p.y,y*h);
    });
  }
});
test('a tap anywhere starts there and comes home', () => {
  for(let i=0;i<100;i++) {
    const x=(i%10+.5)/10, y=(Math.floor(i/10)+.5)/10;
    const line=wire(through(x,y,i),400,800);
    near(line.at(-1).x,x*400); near(line.at(0).y,y*800);
    assert.ok(line.length>200);
  }
});
test('a pair of tilted ellipses has four shared junctions', () => {
  const [a,b]=[-.2,.2].map(s=>wire(oval(.5,.5,.38,.2,s),1000,600));
  const links=crossings(a,b,24);
  assert.equal(links.length,4);
  for(const {x,y,ta,tb} of links) {
    for(const p of [a.at(ta),b.at(tb)]) { near(p.x,x); near(p.y,y); }
  }
});
