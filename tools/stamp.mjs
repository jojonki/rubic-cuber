// 古いファイルがブラウザに残らないよう、index.html が読むファイルに中身の印（?v=…）を付ける。公開前に npm run stamp
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const root = new URL('../', import.meta.url), html = readFileSync(new URL('index.html', root), 'utf8');
const next = html.replace(/(src|href)="([\w./-]+\.(?:js|css))(?:\?v=\w+)?"/g, (_, attr, file) =>
  `${attr}="${file}?v=${createHash('sha1').update(readFileSync(new URL(file, root))).digest('hex').slice(0, 8)}"`);
if (process.argv[2] === '--check') { if (next !== html) { console.error('index.html の印が古い: npm run stamp'); process.exit(1); } }
else writeFileSync(new URL('index.html', root), next);
