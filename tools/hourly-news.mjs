// Hourly news picker: prints the best story from the site's own feed that has not
// been published as an hourly item yet. It only proposes; the human-facing step is
// to confirm the story on the outlet, then write the item.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const STORE = path.join(ROOT, 'data/news-store.json');
const LOG = path.join(ROOT, 'data/hourly-news-log.jsonl');

const store = JSON.parse(fs.readFileSync(STORE, 'utf8'));
const items = store.items || store;

const used = new Set();
if (fs.existsSync(LOG)) {
  for (const line of fs.readFileSync(LOG, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    try { used.add(JSON.parse(line).feedId); } catch {}
  }
}

// Stories that arrived after the last build are the ones not yet live: the 20-minute
// deploy publishes everything up to its own build time, so "unpublished" means
// "newer than the last build", not "missing a page".
let buildTime = 0;
try { buildTime = fs.statSync(path.join(ROOT, 'dist/index.html')).mtimeMs - 60e3; } catch {}

// only stories from the last 6 hours, football feed, with a link we can verify
const cutoff = Math.max(Date.now() - 6 * 3600e3, buildTime);
const pool = items
  .filter((n) => n.link && n.title && !used.has(n.id))
  // already live as a page from an earlier deploy: nothing to publish
  .filter((n) => !fs.existsSync(path.join(ROOT, 'dist/en/news', n.id, 'index.html')))
  .filter((n) => { const t = Date.parse(n.date); return Number.isFinite(t) && t >= cutoff; })
  .sort((a, b) => (b.weight || 0) - (a.weight || 0) || Date.parse(b.date) - Date.parse(a.date));

if (!pool.length) {
  console.log(JSON.stringify({ candidate: null, reason: 'no story newer than the last build', lastBuild: new Date(buildTime).toISOString() }));
  process.exit(0);
}

const n = pool[0];
console.log(JSON.stringify({
  candidate: {
    feedId: n.id, title: n.title, source: n.source, link: n.link, date: n.date,
    weight: n.weight, desc: String(n.desc || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 400),
  },
  alternatives: pool.slice(1, 4).map((x) => ({ feedId: x.id, title: x.title, source: x.source, link: x.link })),
  published_hours: used.size,
}, null, 1));
