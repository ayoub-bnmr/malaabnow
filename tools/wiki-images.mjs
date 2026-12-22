// Club photos from Wikimedia Commons, batched and cached.
// A club name alone often resolves to the city ("Barcelona" -> the city skyline),
// which is exactly the wrong picture for a football story, so we ask for the club
// article by name and only accept a page whose description says it is a football club.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url).pathname;
const CACHE = path.join(ROOT, 'data/cache/wiki-images.json');
const UA = 'KooraNowBot/1.0 (contact: ayoubtest07@gmail.com)';

let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { cache = {}; }
// drop the city-photo pass from the first attempt
for (const k of Object.keys(cache)) if (cache[k] && !cache[k].club) delete cache[k];

const teams = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/teams.json'), 'utf8')).teams || [];

function candidates(t) {
  const n = t.name;
  const s = t.short || n;
  const out = [];
  for (const base of [n, s]) {
    out.push(`${base} F.C.`, `${base} FC`, `${base} CF`, `${base} S.C.`, `${base} AFC`, `${base} Football Club`);
  }
  out.push(n);
  return [...new Set(out)];
}

const CLUB = /football club|association football|soccer club|club de f[úu]tbol|fussballclub|fútbol club|calcio|football team/i;

async function ask(titles) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2'
    + '&redirects=1&prop=pageimages|description&piprop=thumbnail|name&pithumbsize=800'
    + '&titles=' + encodeURIComponent(titles.join('|'));
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  const d = await r.json();
  return d?.query?.pages || [];
}

let fetched = 0;
for (const t of teams) {
  const key = `en|${t.name}`;
  if (cache[key] && cache[key].club) continue;
  let pages = [];
  try { pages = await ask(candidates(t).slice(0, 6)); } catch { pages = []; }
  const good = pages.find((p) => !p.missing && p.thumbnail?.source && CLUB.test(p.description || ''));
  cache[key] = good
    ? { club: true, thumb: good.thumbnail.source, file: good.pageimage || '', title: good.title, desc: good.description || '' }
    : null;
  fetched++;
  if (fetched % 25 === 0) {
    fs.writeFileSync(CACHE, JSON.stringify(cache));
    await new Promise((r) => setTimeout(r, 200));
  }
}

fs.writeFileSync(CACHE, JSON.stringify(cache));
const got = Object.values(cache).filter((v) => v && v.club).length;
console.log('clubs with a real club photo:', got, 'of', teams.length);
