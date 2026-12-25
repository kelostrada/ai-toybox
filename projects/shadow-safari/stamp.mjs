// Run from any directory. Each script keeps its own content version.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../../public/shadow-safari/', import.meta.url);
const file = new URL('index.html', root);
const index = readFileSync(file, 'utf8').replace(/src="([a-z-]+\.js)(?:\?v=[a-f0-9]+)?"/g, (_, name) => {
  const version = createHash('sha256')
    .update(readFileSync(new URL(name, root)))
    .digest('hex')
    .slice(0, 10);
  return 'src="' + name + '?v=' + version + '"';
});
writeFileSync(file, index);
