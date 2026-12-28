// Make a standalone webOS package from the same house as the website.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const site = join(here, '../../../public/quiet-hours');
const out = join(here, 'build');
mkdirSync(out, { recursive: true });
const app = mkdtempSync(join(out, 'stage-'));
const read = (file) => readFileSync(join(site, file), 'utf8');
const save = (file, s) => writeFileSync(join(app, file), s);
const base64 = (file) => readFileSync(join(site, file)).toString('base64');

// Keep the published page unchanged. Refuse to ship a partly adapted build
// if a future version of the house moves one of the integration points.
function insert(text, marker, value) {
  if (text.split(marker).length !== 2) throw Error('Expected exactly one occurrence of ' + marker);
  return text.replace(marker, () => value);
}

function assemble() {
  for (const dir of ['art', 'js']) mkdirSync(join(app, dir));
  for (const file of ['appinfo.json', 'remote.js', 'renderer.js', 'tv.css']) copyFileSync(join(here, file), join(app, file));
  copyFileSync(join(site, 'fonts/OFL.txt'), join(app, 'OFL.txt'));
  for (const [file, size] of [['icon.png', '80'], ['largeIcon.png', '130']]) {
    const src = join(site, 'icon.png'), dest = join(app, file);
    if (process.platform === 'darwin') execFileSync('sips', ['-Z', size, src, '--out', dest]);
    else execFileSync('magick', [src, '-resize', size + 'x' + size, dest]);
  }

  // Local file origins cannot reliably fetch other files, transfer an Image
  // to WebGL, load fonts with CORS, or create a worker from a file URL.
  // Keep the lazy loading order. Only decode the sheets the game asks for.
  for (const file of readdirSync(join(site, 'art')).filter(f => f.endsWith('.webp'))) {
    save('art/' + file + '.js', "document.currentScript.sheet = 'data:image/webp;base64," + base64('art/' + file) + "';\n");
  }
  let html = read('index.html')
    .replace(/^<meta (?:property="og:|name="(?:twitter|apple-|mobile-)).*\n/gm, '')
    .replace(/^<link rel="(?:apple-touch-icon|manifest|preload)".*\n/gm, '')
    .replace(/url\((fonts\/[\w-]+\.woff2)\)/g, (_, file) => 'url(data:font/woff2;base64,' + base64(file) + ')')
    .replace(/\?v=[a-f0-9]+/g, '');
  html = insert(html, '</head>', '<link rel="stylesheet" href="tv.css">\n</head>');

  // Inline the original worker's imports, keeping its messages and scheduling.
  const worker = read('js/kitchen.js').replace(/^importScripts\((.+)\);$/m, (_, args) => {
    const modules = args.split(', ').map(arg => {
      const match = /^'([\w-]+\.js)' \+ self\.location\.search$/.exec(arg);
      if (!match) throw Error('Unknown kitchen import ' + arg);
      return read('js/' + match[1]);
    });
    return modules.join('\n');
  });
  if (worker.includes('importScripts(') || !worker.includes('QH.Performance =')) throw Error('Missing kitchen imports');
  save('kitchen.js', 'QH.kitchen = ' + JSON.stringify(worker) + ';\n');
  for (const [, file] of html.matchAll(/<script src="(js\/[\w-]+\.js)">/g)) {
    let source = read(file);
    if (file === 'js/engine.js') source = insert(source, "new Worker('js/kitchen.js' + (QH.TAG || ''))", 'QH.tv.worker()');
    if (file === 'js/main.js') {
      source = insert(source, '  boot();', [
        '  stage.art.thrifty = true;',
        '  boot();',
        '  QH.tv.showFrameRate(stage);',
        '  QH.tv.attach({ canvas, stage, mouse, engine, leave, flats, hands, poke, clock,',
        '    current: () => touched, active: () => { lately = clock(); } });'
      ].join('\n'));
    }
    save(file, source);
  }
  const main = '<script src="js/main.js"></script>';
  html = insert(html, main, '<script src="kitchen.js"></script>\n<script src="remote.js"></script>\n<script src="renderer.js"></script>\n' + main);
  save('index.html', html);
}

try {
  assemble();
  for (const args of [['--check', app], [app, '--outdir', out]]) {
    execFileSync('ares-package', args, { stdio: 'inherit' });
  }
} finally {
  rmSync(app, { recursive: true, force: true });
}
