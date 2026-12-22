// The picture must be the person or club the story is about, or there is no picture.
// For each headline we look for the subject on Wikipedia, insist the page is about a
// footballer or a football club, and keep the Commons file so the site can credit it.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url).pathname;
const CACHE = path.join(ROOT, 'data/cache/news-images.json');
const UA = 'KooraNowBot/1.0 (contact: ayoubtest07@gmail.com)';
const LIMIT = Number(process.env.NEWS_IMAGES || 40);

let cache = {};
try { cache = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { cache = {}; }
const store = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news-store.json'), 'utf8'));
const teams = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/teams.json'), 'utf8')).teams || [];

const STOP = new Set(['The','A','An','And','But','For','With','From','After','Before','Why','How','What','When','Who','His','Her','Their','This','That','New','Top','First','Last','City','United','Real','Sporting','Club','FC','AFC','FC','League','Cup','World','Premier','Champions','Bundesliga','Serie','Liga','Ligue','Eredivisie','Transfer','News','Live','Report','Match','Team','Boss','Bosses','Star','Coach','Season','Window','January','December','Saturday','Sunday','Friday','Monday','Tuesday','Wednesday','Thursday']);

function nameCandidates(title) {
  const words = title.replace(/[’'`]/g, '').split(/\s+/);
  const out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i].replace(/[^A-Za-zÀ-ÿ-]/g, '');
    if (!w || !/^[A-ZÀ-Ý]/.test(w) || STOP.has(w) || w.length < 3) continue;
    let seq = [w];
    for (let j = i + 1; j < Math.min(i + 3, words.length); j++) {
      const n = words[j].replace(/[^A-Za-zÀ-ÿ-]/g, '');
      if (!/^[A-ZÀ-Ý]/.test(n) || STOP.has(n)) break;
      seq.push(n);
    }
    out.push(seq.join(' '));
    if (out.length >= 4) break;
  }
  return out;
}

async function api(params) {
  const url = 'https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&' + params;
  const r = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!r.ok) throw new Error('http ' + r.status);
  return r.json();
}

async function subjectFor(title) {
  // 1. a club we know, named in the headline
  const club = teams.find((t) => t.name && title.includes(t.name.split(' ').slice(-1)[0]) && title.includes(t.name.split(' ')[0]));
  for (const cand of nameCandidates(title)) {
    try {
      const s = await api(`list=search&srsearch=${encodeURIComponent(cand + ' footballer')}&srlimit=1&srnamespace=0`);
      const hit = s?.query?.search?.[0]?.title;
      if (!hit) continue;
      const d = await api(`prop=pageimages|description&piprop=thumbnail|name&pithumbsize=800&titles=${encodeURIComponent(hit)}`);
      const p = d?.query?.pages?.[0];
      const desc = (p?.description || '') + ' ' + (p?.title || '');
      if (!p || p.missing || !p.thumbnail?.source) continue;
      if (!/footballer|football player|football manager|soccer player|goalkeeper|midfielder|forward|defender/i.test(desc)) continue;
      // the page must be the person named in the headline, not a name the search drifted to
      const parts = cand.split(' ');
      const lastName = parts[parts.length - 1];
      const firstName = parts[0];
      const t2 = (p.title || '').toLowerCase();
      // only a full name we can match end to end: a surname alone pulls in the
      // wrong person (Brook the cricketer became Brooks the footballer)
      if (parts.length < 2) continue;
      if (!(t2.includes(firstName.toLowerCase()) && t2.includes(lastName.toLowerCase()))) continue;
      return { kind: 'player', title: p.title, thumb: p.thumbnail.source, file: p.pageimage || '', desc: p.description || '' };
    } catch { /* next candidate */ }
    await new Promise((r) => setTimeout(r, 120));
  }
  if (club) return { kind: 'club', title: club.name, note: 'club only' };
  return null;
}

let todo = store.filter((n) => !(n.id in cache)).slice(0, LIMIT);
console.log('titles to resolve:', todo.length, 'cached:', Object.keys(cache).length);
for (const n of todo) {
  try { cache[n.id] = await subjectFor(n.title); } catch { cache[n.id] = null; }
  await new Promise((r) => setTimeout(r, 150));
}
fs.writeFileSync(CACHE, JSON.stringify(cache));
const got = Object.values(cache).filter((v) => v && v.thumb).length;
console.log('subjects with a photo:', got, 'of', Object.keys(cache).length);
