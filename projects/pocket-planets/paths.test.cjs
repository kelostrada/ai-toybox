const test = require('node:test');
const assert = require('node:assert/strict');
const { close, through, wire, crossings, oval } = require('../../public/pocket-planets/paths.js');
const near = (x, y) => assert.ok(Math.abs(x - y) < 1e-6);
test('a lopsided loop visits every finger sample, including after a turn of the phone', () => {
  const samples = [
    [0.2, 0.3],
    [0.58, 0.29],
    [0.52, 0.38],
    [0.52, 0.38],
    [0.56, 0.36],
    [0.7, 0.3],
    [0.81, 0.8]
  ];
  const path = close(samples, 390, 800);
  for (const [w, h] of [
    [390, 800],
    [800, 390]
  ]) {
    const line = wire(path, w, h);
    samples.forEach(([x, y], i) => {
      const p = line.at(line.pts[i].d / line.length + 3);
      near(p.x, x * w);
      near(p.y, y * h);
    });
  }
});
test('a tap anywhere starts there and comes home', () => {
  for (let i = 0; i < 100; i++) {
    const x = (i % 10) / 9,
      y = Math.floor(i / 10) / 9;
    const line = wire(through(x, y, i), 400, 800);
    near(line.at(-1).x, x * 400);
    near(line.at(0).y, y * 800);
    assert.ok(line.length > 200);
    for (const p of line.pts) assert.ok(p.x >= 0 && p.y >= 0 && p.x <= 400 && p.y <= 800);
  }
});
test('a pair of tilted ellipses has four shared junctions', () => {
  const [a, b] = [-0.2, 0.2].map((s) => wire(oval(0.5, 0.5, 0.38, 0.2, s), 1000, 600));
  const links = crossings(a, b, 24);
  assert.equal(links.length, 4);
  for (const { x, y, ta, tb } of links) {
    for (const p of [a.at(ta), b.at(tb)]) {
      near(p.x, x);
      near(p.y, y);
    }
  }
});
test('the time between pins remembers a pause and the pitch remembers the height', () => {
  const { pins } = require('../../public/pocket-planets/paths.js');
  const path = wire(
    [
      [0, 1],
      [0, 0],
      [1, 0],
      [1, 1]
    ],
    500,
    500
  );
  const plain = pins(path, [], 4, 500, 0);
  const slow = pins(path, [0, 810, 900, 1000], 4, 500, 0);
  assert.ok(plain[1].key > plain[0].key);
  assert.ok(slow[1].phase < plain[1].phase);
  near(slow[3].phase, 0.75);
  for (const p of slow) {
    const { x, y } = path.at(p.phase);
    near(x, p.x);
    near(y, p.y);
  }
});
