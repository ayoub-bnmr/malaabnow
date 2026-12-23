// Botola Pro standings.
//
// Where this comes from and why: ESPN does not carry the Moroccan league (mar.1
// answers 404 on its standings endpoint), and the federation's own site (frmf.ma)
// answers 403 behind a Cloudflare challenge from a server, so neither is usable.
// The one free source that publishes the table is the season article on Wikipedia,
// which is CC BY-SA and is what the page cites. We take the league table only.
// The results grid further down that article is dated 9 November on the page itself
// and has no per-match dates, so republishing it would show stale scores as current;
// it is left alone until a source with dates exists.
//
// The tool never overwrites good data with a bad parse: if the table does not come
// out as 16 rows with numeric points, it exits non-zero and leaves the old file.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'data/botola.json');
const SOURCE_URL = 'https://en.wikipedia.org/wiki/2026%E2%80%9327_Botola_Pro';
const SOURCE_NAME = 'Wikipedia (CC BY-SA 4.0)';
const UA = 'MalaabNowBot/1.0 (+https://ayoub-bnmr.github.io/malaabnow/) football-data';

const stripTags = (s) => s
  .replace(/<sup[^>]*>[\s\S]*?<\/sup>/g, '')
  .replace(/<[^>]+>/g, '')
  .replace(/&nbsp;/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/&#91;|&#93;/g, '')
  .replace(/\s+/g, ' ')
  .trim();

const num = (s) => {
  const m = String(s).replace(/[−–—]/g, '-').match(/-?\d+/);
  return m ? Number(m[0]) : null;
};

const res = await fetch(SOURCE_URL, { headers: { 'user-agent': UA, 'accept-language': 'en' } });
if (!res.ok) {
  console.error('botola: source answered', res.status);
  process.exit(1);
}
const html = await res.text();

const start = html.indexOf('id="League_table"');
if (start < 0) {
  console.error('botola: no League table section in the page');
  process.exit(1);
}
const tableStart = html.indexOf('<table', start);
const tableEnd = html.indexOf('</table>', tableStart);
if (tableStart < 0 || tableEnd < 0) {
  console.error('botola: no table in the League table section');
  process.exit(1);
}
const table = html.slice(tableStart, tableEnd);

const rows = [...table.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)].map((m) => m[1]);
const entries = [];
for (const row of rows) {
  const cells = [...row.matchAll(/<t[hd][^>]*>([\s\S]*?)<\/t[hd]>/g)].map((m) => stripTags(m[1]));
  if (cells.length < 10) continue;
  if (/^pos$/i.test(cells[0])) continue;
  const rank = num(cells[0]);
  const team = cells[1].replace(/\s*\[[^\]]*\]\s*/g, '').trim();
  const [played, win, draw, loss, gf, ga] = cells.slice(2, 8).map(num);
  const gd = num(cells[8]);
  const pts = num(cells[9]);
  if (rank == null || !team || pts == null) continue;
  entries.push({ rank, team, played, win, draw, loss, gf, ga, gd, pts });
}

if (entries.length !== 16) {
  console.error('botola: expected 16 teams, parsed', entries.length, '- keeping the old file');
  process.exit(1);
}
if (!entries.every((e) => Number.isFinite(e.pts) && Number.isFinite(e.played))) {
  console.error('botola: a row came out without numbers - keeping the old file');
  process.exit(1);
}

// Arabic club names, taken from the Arabic Wikipedia article of each club through the
// interlanguage link of its English article - a published name, not a translation we
// wrote. The lookup is cached in data/botola-clubs-ar.json so a build every ten minutes
// does not hammer the API; only clubs not in the cache are resolved, and a club that
// does not resolve keeps its Latin name on the page.
const CACHE = path.join(ROOT, 'data/botola-clubs-ar.json');
let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { cache = {}; }
const api = async (params) => {
  const u = 'https://en.wikipedia.org/w/api.php?' + new URLSearchParams({ ...params, format: 'json' });
  const r = await fetch(u, { headers: { 'user-agent': UA } });
  if (!r.ok) throw new Error('api ' + r.status);
  return r.json();
};
for (const e of entries) {
  if (cache[e.team]) { e.teamAr = cache[e.team]; continue; }
  try {
    const search = await api({ action: 'query', list: 'search', srsearch: e.team, srlimit: '1' });
    const hit = search?.query?.search?.[0]?.title;
    if (!hit) continue;
    const ll = await api({ action: 'query', prop: 'langlinks', lllang: 'ar', titles: hit, redirects: '1' });
    const pages = ll?.query?.pages || {};
    const link = Object.values(pages).flatMap((p) => p.langlinks || [])[0]?.['*'];
    if (link) { e.teamAr = link; cache[e.team] = link; }
  } catch { /* keep the Latin name */ }
}
try { fs.writeFileSync(CACHE, JSON.stringify(cache, null, 1) + '\n'); } catch {}
const named = entries.filter((e) => e.teamAr).length;
console.log('botola: arabic names for', named, 'of', entries.length, 'clubs');

// The page says when it was last updated; carry it so the site can show the age of
// the table instead of implying it is live.
// The page carries two update stamps: the league table's own (near the top, the one
// that matters) and the results grid's, which is months older. Take the first one
// after the table heading, not the first in the document.
const upd = html.slice(start, start + 40000).match(/update=(\s*\d{1,2} \w+ \d{4})/);

const out = {
  source: SOURCE_NAME,
  sourceUrl: SOURCE_URL,
  fetchedAt: new Date().toISOString(),
  pageUpdated: upd ? upd[1].trim() : null,
  season: '2026-27',
  league: 'mar.1',
  entries,
};
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');
console.log('botola: wrote', entries.length, 'teams, page updated', out.pageUpdated || 'unknown');
