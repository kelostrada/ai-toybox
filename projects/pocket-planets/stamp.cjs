const fs = require('node:fs');
const { join } = require('node:path');
const { createHash } = require('node:crypto');
const root = join(__dirname, '../../public/pocket-planets');
const page = join(root, 'index.html');
const html = fs.readFileSync(page, 'utf8');
fs.writeFileSync(
  page,
  html.replace(
    /((?:src|href)=")([\w-]+\.(?:css|js))(?:\?v=\w+)?"/g,
    (_, attr, asset) =>
      attr +
      asset +
      '?v=' +
      createHash('sha256')
        .update(fs.readFileSync(join(root, asset)))
        .digest('hex')
        .slice(0, 10) +
      '"'
  )
);
