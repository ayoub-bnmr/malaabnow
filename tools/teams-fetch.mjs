// Build the team index: ESPN team lists (identity, ids, badges) + Wikipedia intros
// (prose per language, CC BY-SA 4.0). Output: data/teams.json, caches under data/cache/.
// Resumable: every lookup is cached, so re-running continues where it stopped.
import fs from 'node:fs';
import path from 'node:path';
import { LEAGUES } from '../lib/i18n.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const OUT = path.join(ROOT, 'data/teams.json');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const WIKI_UA = 'MalaabNowBot/1.0 (https://ayoub-bnmr.github.io/malaabnow/; ayoubbnmrtech@gmail.com)';
const ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const DEADLINE = Date.now() + 85000; // leave headroom inside the shell limit

const EXTRA_COMPS = [
  ['fifa.world', 'World Cup', 'كأس العالم'],
  ['uefa.euro', 'European Championship', 'كأس أوروبا'],
  ['uefa.nations', 'UEFA Nations League', 'دوري الأمم الأوروبية'],
  ['caf.nations', 'Africa Cup of Nations', 'كأس أمم أفريقيا'],
  ['conmebol.america', 'Copa América', 'كوبا أمريكا'],
];
const NATIONAL_COMPS = new Set(EXTRA_COMPS.map((c) => c[0]));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, tries = 3) {
  const ua = /wikipedia\.org|wikidata\.org/.test(url) ? WIKI_UA : UA;
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': ua, accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return await r.json();
    } catch (e) { last = e; await sleep(400 * (i + 1)); }
  }
  throw new Error(url + ' ' + last.message);
}

function slugify(s) {
  return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
}

// ---------- caches ----------
const cacheDir = path.join(ROOT, 'data/cache');
fs.mkdirSync(cacheDir, { recursive: true });
const readCache = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(cacheDir, f), 'utf8')); } catch { return d; } };
const espnTeamsCache = readCache('espn-teams.json', {});
const wiki = readCache('wiki.json', {});
const wikiSitelinks = readCache('wiki-sitelinks.json', {});
let pending = 0;
function saveCaches() {
  fs.writeFileSync(path.join(cacheDir, 'espn-teams.json'), JSON.stringify(espnTeamsCache));
  fs.writeFileSync(path.join(cacheDir, 'wiki.json'), JSON.stringify(wiki));
  fs.writeFileSync(path.join(cacheDir, 'wiki-sitelinks.json'), JSON.stringify(wikiSitelinks));
  pending = 0;
}

// ---------- wikipedia ----------
async function wikiSummary(lang, title) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=extracts|pageprops|pageimages&piprop=thumbnail|name&pithumbsize=640&explaintext=1&exintro=1&titles=${encodeURIComponent(title)}`;
  const d = await getJson(url);
  const p = d?.query?.pages?.[0];
  if (!p || p.missing) return null;
  const extract = (p.extract || '').trim();
  if (extract.length < 80) return null;
  return {
    title: p.title,
    thumb: p.thumbnail?.source || '',
    image: p.pageimage || '',
    extract: extract.slice(0, 1400),
    url: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}`,
    wikidata: p.pageprops?.wikibase_item || '',
  };
}

async function wikiSearch(lang, q) {
  const url = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&list=search&srsearch=${encodeURIComponent(q)}&srlimit=3&srnamespace=0`;
  const d = await getJson(url);
  return (d?.query?.search || []).map((x) => x.title);
}

// precise: the Arabic article that Wikidata pairs with the English one
async function sitelinkTitle(qid, lang) {
  if (!qid) return null;
  const key = `${qid}|${lang}`;
  if (wikiSitelinks[key] !== undefined) return wikiSitelinks[key] || null;
  const url = `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=sitelinks&sitefilter=${lang}wiki&ids=${qid}`;
  let title = null;
  try {
    const d = await getJson(url);
    title = d?.entities?.[qid]?.sitelinks?.[`${lang}wiki`]?.title || null;
  } catch { title = null; }
  wikiSitelinks[key] = title || '';
  pending++;
  return title;
}

function plausible(res, hints) {
  const txt = (res.extract || '').toLowerCase();
  if (/football club|association football|national football team|نادي كرة قدم|منتخب|كرة القدم|club de fútbol|club de football|fussball|calcio|voetbalclub/i.test(txt)) return true;
  return hints.some((h) => h && h.length > 3 && txt.includes(h.toLowerCase()));
}

async function enrich(t) {
  t.wiki = t.wiki || {};
  // English first: it carries the Wikidata id we use for every other language
  if (t.wiki.en === undefined) {
    const key = `en|${t.name}`;
    if (wiki[key] !== undefined) t.wiki.en = wiki[key] || null;
    else {
      let res = null;
      for (const nm of [t.name, t.short]) {
        try { res = await wikiSummary('en', nm); } catch { res = null; }
        if (res && plausible(res, [t.name, t.location])) break;
        res = null;
      }
      if (!res) {
        try {
          const hits = await wikiSearch('en', `${t.name} football club`);
          for (const h of hits.slice(0, 2)) {
            try { res = await wikiSummary('en', h); } catch { res = null; }
            if (res && plausible(res, [t.name, t.location])) break;
            res = null;
          }
        } catch { res = null; }
      }
      wiki[key] = res || false;
      t.wiki.en = res || null;
      pending++;
    }
  }
  const qid = t.wiki.en?.wikidata || '';
  for (const lang of ['ar']) { // other editions follow in a second pass
    if (t.wiki[lang] !== undefined) continue;
    let res = null;
    const title = await sitelinkTitle(qid, lang);
    if (title) { try { res = await wikiSummary(lang, title); } catch { res = null; } }
    if (!res && lang === 'ar') {
      try {
        const hits = await wikiSearch('ar', `${t.name} كرة القدم`);
        for (const h of hits.slice(0, 2)) {
          try { res = await wikiSummary('ar', h); } catch { res = null; }
          if (res && plausible(res, [t.name])) break;
          res = null;
        }
      } catch { res = null; }
    }
    t.wiki[lang] = res || null;
  }
}

// ---------- main ----------
const comps = [
  ...LEAGUES.map((l) => [l.slug, l.en, l.ar, l.country, l.countryAr]),
  ...EXTRA_COMPS.map(([slug, en, ar]) => [slug, en, ar, '', '']),
];

const teams = new Map();
for (const [slug, compEn, compAr, country, countryAr] of comps) {
  let d = espnTeamsCache[slug];
  if (!d) {
    try { d = await getJson(`${ESPN}/${slug}/teams`); espnTeamsCache[slug] = d; } catch (e) { console.log('skip comp', slug, e.message.slice(0, 70)); continue; }
  }
  const list = d?.sports?.[0]?.leagues?.[0]?.teams || d?.teams || [];
  for (const wrap of list) {
    const t = wrap.team || wrap;
    if (!t?.id || !t.displayName) continue;
    const id = String(t.id);
    if (!teams.has(id)) {
      teams.set(id, {
        id, slug: slugify(t.displayName), name: t.displayName,
        short: t.shortDisplayName || t.name || t.displayName,
        location: t.location || '', abbr: t.abbreviation || '',
        logo: t.logos?.[0]?.href || '', comps: [], country, countryAr,
      });
    }
    const rec = teams.get(id);
    if (compAr && !rec.comps.some((c) => c.slug === slug)) rec.comps.push({ slug, en: compEn, ar: compAr });
  }
}

const all = [...teams.values()];
for (const t of all) t.national = t.comps.some((c) => NATIONAL_COMPS.has(c.slug));

// unique slugs
const bySlug = new Map();
for (const t of all) {
  const base = t.slug || 'team';
  let s = base, k = 2;
  while (bySlug.has(s) && bySlug.get(s) !== t.id) s = `${base}-${k++}`;
  t.slug = s; bySlug.set(s, t.id);
}

// existing results survive a re-run
const prev = readCache('../teams.json', { teams: [] }).teams || [];
const prevById = new Map(prev.map((t) => [t.id, t]));
for (const t of all) t.wiki = prevById.get(t.id)?.wiki || {};

let done = 0, stopped = false;
const queue = [...all];
await Promise.all(Array.from({ length: 10 }, async () => {
  while (queue.length) {
    if (Date.now() > DEADLINE) { stopped = true; return; }
    const t = queue.shift();
    const need = ['en', 'ar'].some((l) => t.wiki[l] === undefined);
    if (!need) { done++; continue; }
    try { await enrich(t); } catch (e) { console.log('enrich failed', t.name, e.message.slice(0, 60)); }
    done++;
    if (pending > 40) saveCaches();
  }
}));
if (stopped) console.log('deadline reached, saving partial progress');
saveCaches();

fs.writeFileSync(OUT, JSON.stringify({ generatedAt: new Date().toISOString(), teams: all }));

const cnt = (l) => all.filter((t) => t.wiki?.[l]).length;
const complete = all.filter((t) => t.wiki && ['en', 'ar'].every((l) => t.wiki[l] !== undefined)).length;
console.log(`teams ${all.length} · national ${all.filter((t) => t.national).length} · processed this run ${done}`);
console.log(`prose: en ${cnt('en')} ar ${cnt('ar')} fr ${cnt('fr')} es ${cnt('es')} pt ${cnt('pt')} de ${cnt('de')} it ${cnt('it')} tr ${cnt('tr')}`);
console.log(`complete en+ar pairs: ${complete}`);
