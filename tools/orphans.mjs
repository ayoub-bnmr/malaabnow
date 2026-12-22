// Find pages nothing on the site links to. Prints counts and a sample.
import fs from 'node:fs';
import path from 'node:path';

const DIST = new URL('../dist/', import.meta.url).pathname;
const pages = [];
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') pages.push(p);
  }
};
walk(DIST);

const inlinks = new Map();
const norm = (p) => (p.endsWith('/') ? p + 'index.html' : p);
for (const file of pages) {
  const rel = '/' + path.relative(DIST, file);
  inlinks.set(rel, inlinks.get(rel) || 0);
}
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  const self = '/' + path.relative(DIST, file);
  for (const m of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    let target = norm(m[1]);
    if (!target.endsWith('index.html')) target = target.replace(/\/?$/, '/index.html');
    if (target === self) continue;
    if (!inlinks.has(target)) continue;
    inlinks.set(target, inlinks.get(target) + 1);
  }
}
const orphans = [...inlinks.entries()].filter(([, n]) => n === 0).map(([p]) => p).sort();
const bySection = {};
for (const p of orphans) {
  const sec = p.split('/')[2] || 'root';
  bySection[sec] = (bySection[sec] || 0) + 1;
}
console.log('pages', pages.length, 'orphans', orphans.length);
console.log('by section', JSON.stringify(bySection));
console.log('sample', orphans.slice(0, 12).join('\n'));
