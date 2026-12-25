// A browser without a window, to draw in. Needs Google Chrome and:  npm install --no-save playwright-core
const { chromium } = require('playwright-core');

exports.open = async ({ w = 400, h = 300 } = {}) => {
  const b = await chromium.launch({ channel: 'chrome' }), page = await b.newPage({ viewport: { width: w, height: h } });
  const evaluate = (f, ...a) => (typeof f === 'string' ? page.evaluate(f) : page.evaluate(({ f, a }) => (0, eval)(`(${f})`)(...a), { f: f.toString(), a }));
  return { b, p: { evaluate, addScriptTag: (o) => page.addScriptTag(o), setContent: (html) => page.setContent(html, { waitUntil: 'networkidle' }) } };
};
