import test from 'node:test';
import assert from 'node:assert/strict';
import '../../public/root-and-toot/water.js';
const {track, along, nearest, connect, curve} = globalThis.RT.water;
test('a droplet moves at constant speed even backwards, uphill and around corners', () => {
  const r = track([{x:70,y:20},{x:70,y:20},{x:10,y:20},{x:10,y:0}]);
  assert.equal(r.length,80);
  assert.deepEqual(along(r,30),{x:40,y:20});
  assert.deepEqual(along(r,70),{x:10,y:10});
  assert.deepEqual(along(r,100),{x:10,y:0});
  assert.deepEqual(nearest(r,{x:40,y:24}),{gap:4,d:30});
});
test('a fast stroke across a root makes a fork each way, cleared when the soil resets', () => {
  const a = track([{x:50,y:0},{x:50,y:100}]);
  const b = track([{x:0,y:50},{x:100,y:50}], {dug:true});
  connect([a,b],5);
  assert.equal(a.forks.length,1);
  assert.equal(a.forks[0].to,b);
  assert.equal(b.forks[0].start,50);
  connect([a],5);
  assert.deepEqual(a.forks,[]);
});
test('curved roots keep both ends and a single point can hold a drop', () => {
  const a = {x:3,y:7}, b = {x:82,y:32};
  const r = track(curve(a, {x:100,y:90}, {x:-30,y:0}, b));
  assert.deepEqual(along(r,0),a);
  assert.deepEqual(along(r,r.length),b);
  assert.deepEqual(along(track([a,a]),10),a);
});
