// Can letters that were sent earlier still be read? Needs Node, no packages.
//   node check.mjs           look, change nothing
//   node check.mjs --stamp   after an edit: also renew the version numbers in index.html
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const site = new URL('../../public/sent-as-snow/', import.meta.url);
const file = name => readFileSync(new URL(name, site));
const digest = data => createHash('sha256').update(data).digest('hex');
let failed = false;
const report = (fine, what, help = '') => { console.log(`${fine ? 'ok     ' : 'CHANGED'}  ${what}`); if (!fine) { failed = true; if (help) console.log(`         ${help}`); } };

const core = new Function(`${file('core.js')}\nreturn SnowCore();`)();
const LAMPS = new Function('SnowCore', `${file('light.js')}\nreturn LAMPS;`)(() => core);

// 1. The same words must grow the same crystal, down to the last bit of every grain.
//    Together these five visit all eleven clouds, Polish letters, emoji and a nearly full crystal.
const KNOWN = {
  'Snow': '89ac3b48f0cbced5',
  'The quick brown fox jumps over a lazy dog.': '9daafa6488e8ae74',
  'Keep calm, have no hurry, and use your gloves until May.': '35f20fa79bc0c797',
  'Zażółć gęślą jaźń, 雪 and ❤️ too! 24/12?': '7b423392e72a5949',
  'The snow began before breakfast and went on all day, over the roofs and the bicycles and the one red glove on the railing, and by evening the whole street was quiet.': 'c49b0bbebc7a3b7f',
};
function grow(words) {
  const flake = new core.Flake().begin();
  let state = core.START;
  for (const ch of words) {
    const { digits, next } = core.encodeChar(state, ch);
    for (const air of digits) core.beat(flake, air);
    core.settle(flake, state, next, ch);
    state = next;
  }
  return flake;
}
function fingerprint(flake) {
  const grains = [flake.tip, flake.count, flake.t];
  flake.a.forEach((frozen, q) => { if (frozen) grains.push(q, flake.c[q], flake.age[q]); });
  return digest(new Float64Array(grains)).slice(0, 16);
}
for (const [words, was] of Object.entries(KNOWN)) {
  const now = fingerprint(grow(words));
  report(now === was, `crystal of “${words.length > 44 ? words.slice(0, 43) + '…' : words}”`, `fingerprint is now ${now}. Crystals that were sent earlier can no longer be read.`);
}

// 2. Words must survive the trip into weather and back.
const odd = ['', 'a', 'ABC abc', '^~^~', 'two\nlines', '0123456789 +-*/=%#@&', 'Iñtërnâtiônàlizætiøn', 'Привет, 世界', '👩‍👩‍👧‍👦🏳️‍🌈🇵🇱', '\u{10fffd}'];
const back = words => { const reader = new core.Reader(); let state = core.START; for (const ch of words) { const { digits, next } = core.encodeChar(state, ch); digits.forEach(d => reader.push(d)); state = next; } return reader.clean && reader.text; };
const lost = [...Object.keys(KNOWN), ...odd].filter(words => back(words) !== words);
report(!lost.length, 'words into weather and back', `these come back different: ${JSON.stringify(lost)}`);

// 3. The reader works out the thickness of the ice from these colours.
const colours = Object.entries(LAMPS).map(([name, { ground, dry, ice, lamps }]) => [name, ground, dry, ice, lamps]);
const light = digest(JSON.stringify([colours, core.LIGHT])).slice(0, 16);
report(light === '4044de6315ecaf59', 'colours of the five lamps', `fingerprint is now ${light}. Pictures in the old colours may no longer be read.`);

// 4. Browsers and Cloudflare keep these for hours, so index.html asks for each by a number made from its contents.
let page = String(file('index.html'));
for (const name of ['core.js', 'light.js', 'letters.js', 'page.js', 'icon.png', 'preview.jpg']) {
  const stamp = `${name}?v=${digest(file(name)).slice(0, 10)}`, asked = new RegExp(`(?<=["/])${name.replace('.', '\\.')}(\\?v=[0-9a-f]*)?(?=")`, 'g');
  if (process.argv.includes('--stamp')) page = page.replace(asked, stamp);
  const found = page.match(asked) || [];
  report(found.length > 0 && found.every(f => f === stamp), `version of ${name}`, 'run this again with --stamp');
}
if (process.argv.includes('--stamp') && page !== String(file('index.html'))) { writeFileSync(new URL('index.html', site), page); console.log('index.html has new version numbers'); }

process.exit(failed ? 1 : 0);
