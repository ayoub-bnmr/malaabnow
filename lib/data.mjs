// Data layer: ESPN public endpoints + RSS news + cached translation.
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';
const CACHE_DIR = new URL('../data/cache/', import.meta.url).pathname;
fs.mkdirSync(CACHE_DIR, { recursive: true });


import { getJson, getText, sleep } from './source/http.mjs';
import { source } from './source/index.mjs';
export { getJson, getText, sleep };


export async function scoreboardByDate(dateYmd, leagueSlug = 'all') {
  return source.scoreboard(dateYmd, leagueSlug);
}

export async function otherSportScoreboard(sportPath, leagueSlug, dateYmd) {
  return source.anyScoreboard(sportPath, leagueSlug, dateYmd);
}

export async function summary(eventId, leagueSlug = 'all') {
  return source.summary(eventId, leagueSlug);
}

export function commentaryEvents(sum) {
  const out = [];
  const home = sum?.header?.competitions?.[0]?.competitors?.find((c) => c.homeAway === 'home');
  const away = sum?.header?.competitions?.[0]?.competitors?.find((c) => c.homeAway === 'away');
  const homeName = home?.team?.displayName || 'Home';
  const awayName = away?.team?.displayName || 'Away';
  const homeId = home?.team?.id;

  for (const ev of sum?.keyEvents || []) {
    const typeText = (ev.type?.text || '').toLowerCase();
    const minute = ev.clock?.displayValue || '';
    const team = ev.team?.displayName || '';
    const teamIsHome = ev.team?.id && homeId ? String(ev.team.id) === String(homeId) : team === homeName;
    const players = ev.participants || [];
    const p1 = players[0]?.athlete?.displayName || '';
    const p2 = players[1]?.athlete?.displayName || '';
    let kind = null;
    if (ev.type?.type === 'own-goal') kind = 'ownGoal';
    else if (/goal/.test(typeText) && !/miss|attempt|disallow|no goal|own/.test(typeText)) kind = 'goal';
    else if (/penalty/.test(typeText) && ev.scoringPlay) kind = 'penalty';
    else if (/penalty.*(miss|saved)/.test(typeText)) kind = 'penaltyMissed';
    else if (/yellow/.test(typeText)) kind = 'yellow';
    else if (/red/.test(typeText)) kind = 'red';
    else if (/substitution/.test(typeText)) kind = 'sub';
    else if (/kickoff/.test(typeText)) kind = 'kickoff';
    else if (/halftime|half time/.test(typeText)) kind = 'halfTime';
    else if (/full time|fulltime|match ends/.test(typeText)) kind = 'fullTime';
    else if (/var/.test(typeText)) kind = 'var';
    else if (/delay|interrupted/.test(typeText)) kind = 'delay';
    else if (/extra time|overtime/.test(typeText)) kind = 'extra';
    if (!kind) continue;
    out.push({
      kind, minute,
      team: team || (teamIsHome ? homeName : awayName),
      player: p1, player2: p2,
      period: ev.period?.number || 1,
    });
  }
  return { events: out, homeName, awayName };
}

export async function standings(leagueSlug) {
  return source.standings(leagueSlug);
}

// ---------- news ----------
const FEEDS = [
  { id: 'bbc', name: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/rss.xml', weight: 5 },
  { id: 'guardian', name: 'The Guardian', url: 'https://www.theguardian.com/football/rss', weight: 4 },
  // Sky's RSS is their whole sport desk; their football stories are the ones whose
  // link sits under /football/, so that path is the filter
  { id: 'sky', name: 'Sky Sports', url: 'https://www.skysports.com/rss/12040', weight: 4, linkMust: /\/football\// },
  { id: 'espn', name: 'ESPN FC', url: 'https://www.espn.com/espn/rss/soccer/news', weight: 3 },
  { id: 'marca', name: 'Marca', url: 'https://www.marca.com/en/rss/football.xml', weight: 2 },
  { id: 'sport360', name: 'Sport360', url: 'https://arabic.sport360.com/feed', weight: 2 },
  // football-only, adds volume now that the site publishes in English
  { id: 'f365', name: 'Football365', url: 'https://www.football365.com/feed', weight: 3 },
  // Transfer-specific desks. The BBC's gossip feed is the daily "Papers" roundup and the
  // Sky feed is their transfer centre; both are the outlets' own words, which is what the
  // status rules read, so a gossip item lands as a rumour and a completed deal as done.
  { id: 'bbc-gossip', name: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/football/gossip/rss.xml', weight: 3 },
  { id: 'sky-transfers', name: 'Sky Sports', url: 'https://www.skysports.com/rss/12691', weight: 3, linkMust: /\/football\// },
  // Two more desks that publish through the day and answer with a live feed, checked
  // 22 Dec: the Standard's football section and the Mirror's. They carry the volume that
  // the minute cadence needs; both are edited news desks, not aggregators.
  { id: 'standard', name: 'The Standard', url: 'https://www.standard.co.uk/sport/football/rss', weight: 3 },
  { id: 'mirror', name: 'Mirror Football', url: 'https://www.mirror.co.uk/sport/football/rss.xml', weight: 2 },
  // Two more football-only English desks, checked 27 Dec: FourFourTwo answers with 50
  // items and a 13:30 story, Football Italia with 20 and a 12:58 one. Both are edited
  // desks writing in English, so they add volume without adding a language.
  { id: 'fourfourtwo', name: 'FourFourTwo', url: 'https://www.fourfourtwo.com/feeds.xml', weight: 3 },
  { id: 'football-italia', name: 'Football Italia', url: 'https://www.football-italia.net/feed', weight: 2 },
];

// Sky's RSS is their whole sport desk, not football: without this, darts and
// cricket land on a football site. An item is dropped only when it names another
// sport and never mentions football, so a football story that mentions a club's
// rugby ground still gets through.
const OTHER_SPORT = /\b(darts?|pdc|snooker|rugby|cricket|formula 1|f1|motogp|tennis|golf|boxing|ufc|nba|nfl|basketball|cycling|athletics|horse racing|swimming|olympics?)\b/i;
const FOOTBALL = /\b(football|soccer|premier league|champions league|europa league|la liga|serie a|bundesliga|ligue 1|world cup|euros?|fifa|uefa|transfer|striker|midfielder|defender|goalkeeper|manager|club|fc|derby|fixture|kick-off|goal)\b/i;
// A stored item can still be from another sport (Sky's darts live blogs sit under
// /darts/ on their site): the link is the reliable signal for those.
export function isFootballItem(it) {
  const link = String(it.link || '');
  if (/skysports\.com\//i.test(link) && !/skysports\.com\/football\//i.test(link)) return false;
  return isFootball(it.title, it.desc);
}

export function isFootball(title, desc) {
  const t = `${title} ${desc || ''}`;
  return FOOTBALL.test(t) || !OTHER_SPORT.test(t);
}

// A feed occasionally sends a date Node cannot parse, and one bad item used to throw
// out of the whole feed loop and cost every story on it. One item, one fallback.
function isoOrNow(d) {
  const t = d ? new Date(d) : null;
  return t && !isNaN(t.getTime()) ? t.toISOString() : new Date().toISOString();
}

function decode(s = '') {
  return s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    // The Italian desk double-escapes its accented letters (&amp;egrave;), so the
    // headlines arrived reading "&egrave;" instead of "è". Decoded by name here.
    .replace(/&([a-z]+)(grave|acute|circ|tilde|uml|cedil|lig|ring|slash);/gi, (m, base, kind) => {
      const table = {
        egrave: 'è', agrave: 'à', igrave: 'ì', ograve: 'ò', ugrave: 'ù',
        eacute: 'é', aacute: 'á', iacute: 'í', oacute: 'ó', uacute: 'ú',
        ecirc: 'ê', acirc: 'â', icirc: 'î', ocirc: 'ô', ucirc: 'û',
        euml: 'ë', auml: 'ä', iuml: 'ï', ouml: 'ö', uuml: 'ü',
        ntilde: 'ñ', ccedil: 'ç', atilde: 'ã', otilde: 'õ', aring: 'å',
        oslash: 'ø', aelig: 'æ', szlig: 'ß', yacute: 'ý',
      };
      return table[`${base}${kind}`.toLowerCase()] || m;
    })
    .replace(/&(laquo|raquo|lsquo|rsquo|ldquo|rdquo|ndash|mdash|hellip|deg|euro|pound|copy|reg|times|middot|bull);/gi,
      (m, n) => ({ laquo: '«', raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', ndash: '–', mdash: '—', hellip: '…', deg: '°', euro: '€', pound: '£', copy: '©', reg: '®', times: '×', middot: '·', bull: '•' })[n.toLowerCase()] || m)
    .replace(/\s+/g, ' ').trim();
}

function tag(xml, name) {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1]) : '';
}

// What kind of story this is, and how firm it is. The site's promise is that a story
// carries its source and its status: a completed transfer, an agreement, or a rumour.
// These are keyword rules, not guesses about the truth - when nothing matches, the
// status is left empty and the page shows none, which is better than inventing one.
const KIND_RULES = [
  ['transfer', /\b(transfer|signs?|signed|signing|joins?|joined|loan|bid|transfer fee|release clause|free agent|swap deal|move to|agree(s|d)? (a )?(fee|deal|terms))\b/i],
  ['injury', /\b(injur|fitness|surgery|hamstring|knee|ankle|muscle|ruled out|sidelined|doubt for|concussion|suspension|suspended)\b/i],
  ['player', /\b(contract extension|renews|wages|salary|agent|personal terms|unveiled|debut|retire|retirement)\b/i],
];
// Status is only ever attached to a transfer story, and the speculative words win:
// "tipped to sign", "race to sign", a gossip column - those are rumours even though
// they contain the word sign. A label that is wrong is worse than no label, so the
// default is still no label at all.
const SPECULATIVE = /\b(to sign|to join|tipped|linked|race to|set to|close to|eyeing|interest in|rumour|rumors?|reportedly|monitor(ing)?|target|weighing|considering|swap deal)\b/i;
// Present tense or an explicit completion phrase only. A bare past participle ("signed",
// "joined") catches listicles and "joined by" and would label the wrong stories.
const DONE_RE = /\b(signs|joins|completes)\b|\b(has|have) (signed|joined|completed)\b|\bcomplete signing\b|\bunveiled\b|\b(announces?|confirms?) (the )?signing\b|\bmedical passed\b/i;
const AGREED_RE = /\b(agree|agreed|agreement|deal agreed|fee agreed|terms agreed)\b/i;
export function classifyNews(title, desc = '') {
  const t2 = `${title} ${desc}`;
  let kind = 'general';
  for (const [k, re] of KIND_RULES) { if (re.test(t2)) { kind = k; break; } }
  let status = null;
  if (kind === 'transfer') {
    const gossip = /^papers\b/i.test(title);
    if (gossip || SPECULATIVE.test(title)) status = 'rumour';
    else if (DONE_RE.test(title)) status = 'done';
    else if (AGREED_RE.test(title)) status = 'agreed';
  }
  return { kind, status };
}

export async function newsItems() {
  const items = [];
  for (const f of FEEDS) {
    try {
      const xml = await getText(f.url);
      const chunks = xml.split(/<item[\s>]/i).slice(1);
      for (const ch of chunks.slice(0, 25)) {
        const title = tag(ch, 'title');
        const link = tag(ch, 'link') || (ch.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
        const desc = tag(ch, 'description');
        const date = tag(ch, 'pubDate') || tag(ch, 'dc:date');
        if (!title || !link) continue;
        if (f.linkMust && !f.linkMust.test(link)) continue;
        if (!isFootball(title, desc)) continue;
        // BBC Sport publishes a daily quiz under the football feed. It is not news, and on
        // the Arabic edition a translated "Who am I?" is the first thing a reader sees.
        if (/\b(quiz|quizzes|brainteaser|brain teaser|five in five|wordsearch|crossword|who am i)\b/i.test(title)) continue;
        const cls = classifyNews(title, desc);
        items.push({
          // hash the whole link: a prefix slice collided across a whole feed (same domain)
          id: `${f.id}-${crypto.createHash('sha1').update(link).digest('base64url').slice(0, 16)}`,
          feed: f.id, source: f.name, weight: f.weight,
          title, link, desc: desc.slice(0, 400),
          date: isoOrNow(date),
          kind: cls.kind, status: cls.status,
        });
      }
    } catch (e) { console.error('feed fail', f.id, e.message); }
  }
  // Native desks: the story is already written in the edition's language, so it is
  // published as written. Nothing here is translated and nothing is spent.
  for (const [lang, feeds] of Object.entries(NATIVE_SPORT_FEEDS)) {
    const gate = NATIVE_FOOTBALL[lang];
    for (const f of feeds) {
      try {
        const xml = await getText(f.url);
        const chunks = xml.split(/<item[\s>]/i).slice(1);
        for (const ch of chunks.slice(0, 30)) {
          const title = tag(ch, 'title');
          const link = tag(ch, 'link') || (ch.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
          const desc = tag(ch, 'description');
          const date = tag(ch, 'pubDate') || tag(ch, 'dc:date');
          if (!title || !link) continue;
          // A feed that is the outlet's own football section is already the filter: the
          // desk decided what belongs there. A mixed sport page (Hürriyet) needs the word
          // gate, because basketball arrives on it every day.
          if (!f.ownSport && !gate.test(title)) continue;
          if (NATIVE_OTHER_SPORT[lang] && NATIVE_OTHER_SPORT[lang].test(title)) continue;
          items.push({
            id: `${f.id}-${crypto.createHash('sha1').update(link).digest('base64url').slice(0, 16)}`,
            feed: f.id, source: f.name, weight: 3, sport: 'football', nativeLang: lang,
            title, link, desc: desc.slice(0, 400),
            date: isoOrNow(date),
            kind: 'general', status: null,
          });
        }
      } catch (e) { console.error('native feed fail', f.id, e.message); }
    }
  }
  items.sort((a, b) => new Date(b.date) - new Date(a.date));
  const seen = new Set();
  const out = [];
  for (const it of items) {
    const k = it.title.toLowerCase().slice(0, 60);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(it);
  }
  return out;
}

// ---------- translation with cache ----------
const T_CACHE = path.join(CACHE_DIR, 'translate.json');
let tcache = {};
try { tcache = JSON.parse(fs.readFileSync(T_CACHE, 'utf8')); } catch { tcache = {}; }
let tDirty = 0;
const SEP = '\n@@\n';

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36) + '_' + s.length;
}

// A translation is only usable when it is really in the target language.
// Same text back, latin script on the arabic edition, or english stopwords left
// in place all mean the machine failed, and the caller drops the story.
const KEEP_LATIN = /\b(ESPN|BBC|Sky|beIN|MalaabNow|FIFA|UEFA|VAR|Premier|Champions|League|Cup|FC|United|City)\b/g;
export function trOk(lang, src, tr) {
  if (typeof tr !== 'string') return false;
  const s = tr.trim();
  if (!s || s === (src || '').trim()) return false;
  if (lang === 'ar') {
    const ar = (s.match(/[\u0600-\u06FF]/g) || []).length;
    const letters = (s.match(/[A-Za-z\u0600-\u06FF]/g) || []).length || 1;
    if (ar / letters < 0.55) return false;
    const latin = s.replace(KEEP_LATIN, '').match(/[A-Za-z]{4,}/g) || [];
    if (latin.length > 1) return false;
    return true;
  }
  const words = s.split(/\s+/).filter((w) => /^[\p{L}]+$/u.test(w));
  if (words.length >= 4) {
    const en = words.filter((w) => /^(the|and|of|to|in|for|with|from|this|that|after|before|over|into|his|her|their|is|are|was|were|will|has|have|not|but|on|at|by|as|its|who|what|why|how)$/i.test(w)).length;
    if (en / words.length > 0.18) return false;
  }
  return true;
}

// LibreTranslate fallback: used only when MyMemory refuses or is spent, and only
// with a real instance. Public mirrors come and go, so the list is configurable
// (LIBRE_ENDPOINTS, comma separated; LIBRE_KEY when the instance wants a key).
const LIBRE_ENDPOINTS = (process.env.LIBRE_ENDPOINTS || '')
  .split(',').map((x) => x.trim()).filter(Boolean);
const LIBRE_KEY = process.env.LIBRE_KEY || '';
let libreDead = false;
async function libreTranslate(texts, lang) {
  if (libreDead || !texts.length) return null;
  for (const base of LIBRE_ENDPOINTS) {
    try {
      const body = { q: texts, source: 'en', target: lang, format: 'text' };
      if (LIBRE_KEY) body.api_key = LIBRE_KEY;
      const res = await fetch(`${base.replace(/\/$/, '')}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(LIBRE_KEY ? { Authorization: `Bearer ${LIBRE_KEY}` } : {}) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const d = await res.json();
      const t = d && d.translatedText;
      if (Array.isArray(t) && t.length === texts.length) return t;
      if (typeof t === 'string' && texts.length === 1) return [t];
    } catch { /* try the next instance */ }
  }
  libreDead = true;
  return null;
}

const MYMEMORY_EMAIL = process.env.MYMEMORY_EMAIL || 'ayoubtest07@gmail.com';

// The free allowance is small and per IP: it is gone long before the day ends, and
// every build after that kept firing requests at a service that only answers with a
// refusal. Remember the day it died so later builds read the cache and stop asking,
// and count the characters actually spent so the real ceiling can be reported.
const QUOTA_FILE = path.join(CACHE_DIR, 'translate-quota.json');
const TODAY = new Date().toISOString().slice(0, 10);
let quotaState = {};
try { quotaState = JSON.parse(fs.readFileSync(QUOTA_FILE, 'utf8')); } catch { quotaState = {}; }
if (!quotaState || quotaState.date !== TODAY) quotaState = { date: TODAY, chars: 0, dead: false };
let quotaDead = quotaState.dead === true;
// Arabic is the only edition still translated, and it is paced: spending the whole
// allowance in the first hour froze the edition until midnight. The cap is well
// under the measured daily allowance so the feed keeps moving all day.
const DAILY_CHAR_CAP = Number(process.env.TRANSLATE_DAILY_CAP || 6000);
if ((quotaState.chars || 0) >= DAILY_CHAR_CAP) quotaDead = true;
function saveQuota() { try { fs.writeFileSync(QUOTA_FILE, JSON.stringify(quotaState)); } catch { /* never fail a build over bookkeeping */ } }
function markQuotaDead() { quotaDead = true; quotaState.dead = true; saveQuota(); }
// A refusal can arrive as an error (429) rather than as a message, and one network
// blip must not cost the whole day's allowance: count failed builds, not failed calls,
// and only call the day dead after three of them in a row.
let failCounted = false;
function noteFailure() {
  if (failCounted) return;
  failCounted = true;
  quotaState.fails = (quotaState.fails || 0) + 1;
  if (quotaState.fails >= 3) { quotaState.dead = true; quotaDead = true; }
  saveQuota();
}
function noteSuccess() { if (quotaState.fails) { quotaState.fails = 0; saveQuota(); } }
function addSpend(chars) {
  quotaState.chars = (quotaState.chars || 0) + chars;
  if (quotaState.chars >= DAILY_CHAR_CAP) quotaDead = true;
  saveQuota();
}
export function quotaReport() { return { ...quotaState, dead: quotaDead }; }

// Google's public translate endpoint needs no key and has no daily wall, but it is an
// undocumented route, so it stays switched off until the owner says otherwise.
const GTX_ON = process.env.TRANSLATE_GTX === '1';
async function gtxTranslate(texts, lang) {
  if (!GTX_ON || !texts.length) return null;
  const out = [];
  for (const t of texts) {
    try {
      const url = 'https://translate.googleapis.com/translate_a/single?client=gtx&dt=t' +
        `&sl=en&tl=${encodeURIComponent(lang)}&q=${encodeURIComponent(t)}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(12000) });
      if (!res.ok) return null;
      const d = await res.json();
      const parts = Array.isArray(d?.[0]) ? d[0].map((x) => (Array.isArray(x) ? x[0] : '')).filter(Boolean) : [];
      if (!parts.length) return null;
      out.push(parts.join(''));
      await sleep(150);
    } catch { return null; }
  }
  return out.length === texts.length ? out : null;
}
export async function translateMany(texts, lang, budget = 24, maxChars = 0) {
  if (lang === 'en') return texts;
  const out = [...texts];
  const missing = [];
  texts.forEach((tx, i) => {
    const key = `${lang}|${hash(tx)}`;
    if (tcache[key]) out[i] = tcache[key];
    else missing.push(i);
  });
  // a spent quota must never cost us translations we already paid for: the cache
  // is read first, and only the leftovers need the network
  if (quotaDead) return out;

  let done = 0;
  let spent = 0;
  let i = 0;
  while (i < missing.length && done < budget) {
    const group = [];
    let len = 0;
    while (i < missing.length && group.length < 4) {
      if (maxChars && spent >= maxChars) break;
      const t2 = texts[missing[i]];
      const add = t2.length + (group.length ? SEP.length : 0);
      if (maxChars && len + add > maxChars) break;
      if (group.length && len + add > 440) break;
      group.push(missing[i]);
      len += add;
      i++;
    }
    if (!group.length) { i++; continue; }
    if (maxChars && spent + len > maxChars && group.length > 1) { group.pop(); i--; }
    const q = group.map((n) => texts[n]).join(SEP);
    try {
      // MyMemory raises the daily allowance from a few thousand words to fifty
      // thousand when the request carries a contact address (their documented
      // de= parameter). Owner approved this address for it.
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(q)}&langpair=${encodeURIComponent('en|' + lang)}&de=${encodeURIComponent(MYMEMORY_EMAIL)}`;
      const d = await getJson(url, 2);
      const tr = d?.responseData?.translatedText;
      if (typeof tr === 'string' && /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(tr)) { markQuotaDead(); break; }
      if (typeof tr === 'string' && tr.length > 2) {
        noteSuccess();
        addSpend(q.length);
        const parts = tr.split(/\n?@@\n?/).map((x) => x.trim()).filter(Boolean);
        if (parts.length === group.length) {
          group.forEach((n, k) => {
            out[n] = parts[k];
            tcache[`${lang}|${hash(texts[n])}`] = parts[k];
            tDirty++;
          });
        } else if (group.length === 1) {
          out[group[0]] = tr.trim();
          tcache[`${lang}|${hash(texts[group[0]])}`] = tr.trim();
          tDirty++;
        }
      }
      await sleep(120);
    } catch { quotaDead = true; noteFailure(); break; }
    done += group.length;
    spent += group.map((n) => texts[n].length).join(SEP).length;
  }

  // Anything MyMemory could not deliver goes to LibreTranslate, in the same
  // quality gate: a weak translation is dropped, never published.
  let stillMissing = texts.map((tx, i) => (out[i] === tx && !tcache[`${lang}|${hash(tx)}`] ? i : -1)).filter((i) => i >= 0);
  if (stillMissing.length && GTX_ON) {
    const got = await gtxTranslate(stillMissing.map((i) => texts[i]), lang);
    if (got) {
      stillMissing = stillMissing.filter((i, j) => {
        const cand = got[j];
        if (trOk(lang, texts[i], cand)) {
          out[i] = cand;
          tcache[`${lang}|${hash(texts[i])}`] = cand;
          tDirty++;
          return false;
        }
        return true;
      });
    }
  }
  if (stillMissing.length) {
    for (let k = 0; k < stillMissing.length; k += 25) {
      const batch = stillMissing.slice(k, k + 25);
      const res = await libreTranslate(batch.map((i) => texts[i]), lang);
      if (!res) break;
      batch.forEach((i, j) => {
        const cand = res[j];
        if (trOk(lang, texts[i], cand)) {
          out[i] = cand;
          tcache[`${lang}|${hash(texts[i])}`] = cand;
          tDirty++;
        }
      });
    }
  }
  return out;
}

export function saveTranslationCache() {
  if (!tDirty) return;
  fs.writeFileSync(T_CACHE, JSON.stringify(tcache));
  tDirty = 0;
}

// ---------- other sports: news ----------
// The football feeds above are untouched: these are additive, and every item carries
// the sport it belongs to, so a story can only appear in the section it belongs to.
const SPORT_FEEDS = [
  { id: 'bbc-cricket', name: 'BBC Sport', sport: 'cricket', weight: 4, url: 'https://feeds.bbci.co.uk/sport/cricket/rss.xml' },
  { id: 'bbc-tennis', name: 'BBC Sport', sport: 'tennis', weight: 4, url: 'https://feeds.bbci.co.uk/sport/tennis/rss.xml' },
  { id: 'bbc-golf', name: 'BBC Sport', sport: 'golf', weight: 3, url: 'https://feeds.bbci.co.uk/sport/golf/rss.xml' },
  { id: 'bbc-rugby', name: 'BBC Sport', sport: 'rugby', weight: 4, url: 'https://feeds.bbci.co.uk/sport/rugby-union/rss.xml' },
  { id: 'bbc-f1', name: 'BBC Sport', sport: 'motorsport', weight: 4, url: 'https://feeds.bbci.co.uk/sport/formula1/rss.xml' },
  { id: 'bbc-boxing', name: 'BBC Sport', sport: 'combat', weight: 3, url: 'https://feeds.bbci.co.uk/sport/boxing/rss.xml' },
  { id: 'bbc-basketball', name: 'BBC Sport', sport: 'basketball', weight: 2, url: 'https://feeds.bbci.co.uk/sport/basketball/rss.xml' },
  { id: 'bbc-athletics', name: 'BBC Sport', sport: 'athletics', weight: 2, url: 'https://feeds.bbci.co.uk/sport/athletics/rss.xml' },
  { id: 'gdn-cricket', name: 'The Guardian', sport: 'cricket', weight: 3, url: 'https://www.theguardian.com/sport/cricket/rss' },
  { id: 'gdn-tennis', name: 'The Guardian', sport: 'tennis', weight: 3, url: 'https://www.theguardian.com/sport/tennis/rss' },
  { id: 'gdn-rugby', name: 'The Guardian', sport: 'rugby', weight: 3, url: 'https://www.theguardian.com/sport/rugby-union/rss' },
  { id: 'gdn-golf', name: 'The Guardian', sport: 'golf', weight: 2, url: 'https://www.theguardian.com/sport/golf/rss' },
  { id: 'gdn-boxing', name: 'The Guardian', sport: 'combat', weight: 2, url: 'https://www.theguardian.com/sport/boxing/rss' },
  { id: 'gdn-nba', name: 'The Guardian', sport: 'basketball', weight: 3, url: 'https://www.theguardian.com/sport/nba/rss' },
  { id: 'gdn-athletics', name: 'The Guardian', sport: 'athletics', weight: 2, url: 'https://www.theguardian.com/sport/athletics/rss' },
  { id: 'espn-nba', name: 'ESPN', sport: 'basketball', weight: 3, url: 'https://www.espn.com/espn/rss/nba/news' },
  { id: 'espn-nfl', name: 'ESPN', sport: 'americanfootball', weight: 4, url: 'https://www.espn.com/espn/rss/nfl/news' },
  { id: 'espn-mma', name: 'ESPN', sport: 'combat', weight: 3, url: 'https://www.espn.com/espn/rss/mma/news' },
  { id: 'espn-boxing', name: 'ESPN', sport: 'combat', weight: 3, url: 'https://www.espn.com/espn/rss/boxing/news' },
  { id: 'espn-tennis', name: 'ESPN', sport: 'tennis', weight: 3, url: 'https://www.espn.com/espn/rss/tennis/news' },
  { id: 'espn-golf', name: 'ESPN', sport: 'golf', weight: 2, url: 'https://www.espn.com/espn/rss/golf/news' },
  { id: 'espn-racing', name: 'ESPN', sport: 'motorsport', weight: 3, url: 'https://www.espn.com/espn/rss/racing/news' },
  { id: 'espn-cricket', name: 'ESPN', sport: 'cricket', weight: 3, url: 'https://www.espn.com/espn/rss/cricket/news' },
  { id: 'espn-rugby', name: 'ESPN', sport: 'rugby', weight: 2, url: 'https://www.espn.com/espn/rss/rugby/news' },
];

// Arabic is written by Arabic sources, not produced by a machine on a six thousand
// character budget. These two are the Arabic desks we carry: Al Jazeera and the BBC.
// (RT Arabic was considered and left out on the owner's decision.)
const AR_SPORT_FEEDS = [
  // Verified Arabic sport desks, all four with a sport section of their own.
  { id: 'f24-arabic-sport', name: 'فرانس 24', url: 'https://www.france24.com/ar/sport/rss' },
  { id: 'sky-arabic-sport', name: 'سكاي نيوز عربية', url: 'https://www.skynewsarabia.com/rss/sport.xml' },
  { id: 'cnn-arabic-sport', name: 'CNN عربية', url: 'https://arabic.cnn.com/api/v1/rss/sport/rss.xml' },
  // Maghreb football desks, added 22 Dec after the Arabic edition came in at 15 items
  // against 585 for the rest. These three are sport sections or a football daily, so
  // every item in them is already sport and the keyword gate below is wrong for them:
  // it was throwing out the Botola derby and the market-value stories that are the
  // reason to read an Arabic football page. ownSport marks them and skips the gate; the
  // sport classifier still sends a tennis or basketball story to its own section.
  //   almountakhab          Morocco, the sports daily, football only
  //   hespress /sport/      Morocco, largest Arabic desk in the country
  //   ennahar /sport/       Algeria, sport section
  //   (hesport answered a browser but refused this build's user agent with a 403, so it
  //    is left out rather than spoofed: a desk that does not want us is not a source)
  // Dropped on the owner's decision, 22 Dec: the BBC's Arabic "sport" URL now serves
  // their general Arabic feed (byte-identical to /arabic/rss.xml) and Al Jazeera's
  // configured URL is their general feed too. A general news feed dressed as sport is
  // worse than one fewer source.
  { id: 'almountakhab', ownSport: true, name: 'المنتخب', url: 'https://www.almountakhab.com/feed' },
  { id: 'hespress-sport', ownSport: true, name: 'هسبريس', url: 'https://www.hespress.com/sport/feed' },
  { id: 'ennahar-sport', ownSport: true, name: 'النهار', url: 'https://www.ennaharonline.com/sport/feed' },
];

// Native desks for the other editions. Each one publishes football in its own
// language, which is the only way an edition gets news without translation: the daily
// allowance is six thousand characters and it belongs to Arabic. A language whose desks
// stop answering simply drops out - the edition keeps scores and tables, which need no
// words at all.
const NATIVE_SPORT_FEEDS = {
  fr: [
    { id: 'rmc-fr', ownSport: true, name: 'RMC Sport', url: 'https://rmcsport.bfmtv.com/rss/football/' },
    { id: 'sofoot-fr', ownSport: true, name: 'So Foot', url: 'https://www.sofoot.com/rss' },
  ],
  es: [
    { id: 'marca-es', ownSport: true, name: 'Marca', url: 'https://www.marca.com/rss/futbol.xml' },
    { id: 'md-es', ownSport: true, name: 'Mundo Deportivo', url: 'https://www.mundodeportivo.com/rss/futbol.xml' },
  ],
  de: [
    { id: 'sport1-de', ownSport: true, name: 'SPORT1', url: 'https://www.sport1.de/news/fussball/rss' },
    { id: 'spiegel-de', ownSport: true, name: 'Der Spiegel', url: 'https://www.spiegel.de/sport/fussball/index.rss' },
  ],
  // Gazzetta was the obvious Italian desk and it is not usable: its football feed still
  // says last built 31 March 2026, so every story on it is months old and belongs in an
  // archive, not on a news page. Corriere dello Sport and ANSA both publish today.
  it: [
    { id: 'corrieresport-it', ownSport: true, name: 'Corriere dello Sport', url: 'https://www.corrieredellosport.it/rss/calcio' },
    { id: 'ansa-it', ownSport: true, name: 'ANSA', url: 'https://www.ansa.it/sito/notizie/sport/calcio/calcio_rss.xml' },
  ],
  tr: [
    { id: 'fotomac-tr', ownSport: true, name: 'Fotomaç', url: 'https://www.fotomac.com.tr/rss/futbol.xml' },
    { id: 'hurriyet-tr', name: 'Hürriyet', url: 'https://www.hurriyet.com.tr/rss/spor' },
  ],
  pt: [
    { id: 'maisfutebol-pt', ownSport: true, name: 'Maisfutebol', url: 'https://www.maisfutebol.iol.pt/rss' },
  ],
};

// The other sports each language's desks carry. A football word is not enough on a
// mixed sport page: Hürriyet's EuroLeague derby mentions "maç" and Fenerbahçe and is
// still basketball, so a named other sport wins over a football word.
export const NATIVE_OTHER_SPORT = {
  fr: /basket|nba|tennis|formule 1|rugby|handball|cyclisme|athl[ée]tisme|volley/i,
  es: /baloncesto|nba|tenis|f[óo]rmula 1|motociclismo|nfl|f[úu]tbol americano|voleibol|atletismo/i,
  de: /basketball|nba|tennis|formel 1|handball|volleyball|leichtathletik|radsport/i,
  it: /basket|nba|pallavolo|pallacanestro|tennis|formula 1|motociclismo|atletica|volley/i,
  tr: /basketbol|euroleague|nba|voleybol|tenis|formula 1|hentbol|atletizm|g[üu]re[şs]/i,
  pt: /basquete|nba|v[ôo]lei|t[êe]nis|f[óo]rmula 1|futebol americano|nfl|atletismo|ciclismo/i,
};

// A story from a native desk is published only when its headline is football in that
// language. Two of these feeds are the outlet's whole sport page, so basketball and
// motorsport arrive mixed in, and one of those on a football site costs more than the
// story adds. The same rule as the Arabic desks: no word, no page.
const NATIVE_FOOTBALL = {
  fr: /football|foot\b|buts?\b|match|ligue 1|premier league|liga|serie a|bundesliga|mercato|transfert|entra[îi]neur|buteur|club|derby|championnat|coupe/i,
  es: /f[uú]tbol|goles?\b|partido|liga|champions|entrenador|fichaje|mercado|delantero|club|derbi|copa|portero/i,
  de: /fu[ßs]ball|bundesliga|tore?\b|spiel|trainer|transfer|verein|champions league|elfmeter|torwart/i,
  it: /calcio|gol\b|serie a|partita|allenatore|mercato|attaccante|squadra|coppa|champions|portiere|difensore/i,
  tr: /futbol|gol\b|ma[çc]|tak[ıi]m|teknik direkt[öo]r|transfer|lig|kupa|[şs]ampiyonlar|forvet|penalt[ıi]|kaleci/i,
  pt: /futebol|golos?\b|jogo|liga|treinador|transfer[êe]ncia|mercado|clube|equipa|sele[çc][ãa]o|benfica|porto|sporting|goleiro/i,
};

// Which sport an Arabic headline is about. Nothing is guessed into football: an item
// that matches no sport is dropped rather than filed under the wrong section.
const AR_SPORT_WORDS = [
  ['tennis', /تنس|نادال|ديوكوفيتش|ألكاراز|سinner|ويمبلدون|رولان غاروس|أستراليا المفتوحة|فلاشينغ ميدوز|ATP|WTA/i],
  ['basketball', /كرة السلة|السلة|NBA|دوري السلة|ليكرز|ووريورز|سلّة/i],
  ['motorsport', /فورمولا|الفورمولا|فيرستابن|هاميلتون|رالي|سباق السيارات|MotoGP/i],
  ['combat', /ملاكمة|الملاكمة|فنون قتالية|UFC|MMA|الفنون القتالية|بطولة القتال|كيك بوكسينغ/i],
  ['cricket', /كريكيت|الكريكيت/i],
  ['rugby', /رغبي|الرغبي/i],
  ['golf', /غولف|الغولف/i],
  ['athletics', /ألعاب القوى|ألعاب قوى|ماراثون|الدوري الماسي/i],
  ['americanfootball', /كرة القدم الأمريكية|NFL|سوبر بول/i],
  ['football', /كرة القدم|الدوري|مباراة|منتخب|هدف|مدرب|انتقال|ريال مدريد|برشلونة|ليفربول|دوري أبطال|كأس العالم|فيفا|يويفا/i],
];

// A headline with no sport word in it is not a sport story, whatever the desk it came
// from: the Arabic feeds carry the occasional general-news item.
// Arabic transfer vocabulary, for the Arabic transfers page: the Arabic desks write
// "انتقال" and "صفقة" where the English desks write "transfer" and "deal".
export function isTransferAr(title = '') {
  return /انتقال|انتقل|ينتقل|صفقة|تعاقد|يتعاقد|ضم|يضم|بيع|يرحل|رحيل|إعارة|يعير|تجديد عقد|فسخ/i.test(title);
}

export function isSportyAr(title = '') {
  // One strong word is enough; weaker words have to come in pairs, because Arabic
  // compounds produce false friends ("استهداف" contains "هدف" and has nothing to do
  // with goals - it put a Ukraine story on the sports page).
  const STRONG = /مباراة|مباريات|منتخب|دوري|بطولة|كأس|مدرب|ملعب|انتقال|إصابة|تشكيل|(?<!است)هداف|تصفيات|كرة القدم/;
  const WEAK = /لاعب|لاعبون|فريق|أندية|هدف|أهداف|رياض|رياضي|رياضية|أولمبي|ميدالية|جماهير|تحكيم|احتياط|حكم|كرة/;
  if (STRONG.test(title)) return true;
  const hits = (title.match(new RegExp(WEAK.source, 'g')) || []).length;
  return hits >= 2;
}

function arSport(title, desc = '') {
  const t = `${title} ${desc}`;
  for (const [sport, re] of AR_SPORT_WORDS) if (re.test(t)) return sport;
  return null;
}

// News for the sections other than football: English from the sport desks, Arabic
// from the Arabic desks. Both come back tagged, and neither is translated.
export async function sportNewsItems() {
  const en = [];
  for (const f of SPORT_FEEDS) {
    try {
      const xml = await getText(f.url);
      const chunks = xml.split(/<item[\s>]/i).slice(1);
      for (const ch of chunks.slice(0, 25)) {
        const title = tag(ch, 'title');
        const link = tag(ch, 'link') || (ch.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
        const desc = tag(ch, 'description');
        const date = tag(ch, 'pubDate') || tag(ch, 'dc:date');
        if (!title || !link) continue;
        en.push({
          id: `${f.id}-${crypto.createHash('sha1').update(link).digest('base64url').slice(0, 16)}`,
          feed: f.id, source: f.name, weight: f.weight, sport: f.sport,
          title, link, desc: desc.slice(0, 400),
          date: isoOrNow(date),
        });
      }
    } catch (e) { console.error('sport feed fail', f.id, e.message); }
  }
  const ar = [];
  for (const f of AR_SPORT_FEEDS) {
    try {
      const xml = await getText(f.url);
      const chunks = xml.split(/<item[\s>]/i).slice(1);
      for (const ch of chunks.slice(0, 30)) {
        const title = tag(ch, 'title');
        const link = tag(ch, 'link') || (ch.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? '');
        const desc = tag(ch, 'description');
        const date = tag(ch, 'pubDate') || tag(ch, 'dc:date');
        if (!title || !link) continue;
        if (!/[\u0600-\u06FF]/.test(title)) continue;
        // An item that names no particular sport is kept only if it is sport at all: the
        // Arabic desks' feeds carry the odd general-news story, and a sport site that
        // publishes "who am I?" loses the reader's trust faster than it gains a page.
        // A desk whose whole feed is sport does not need to pass the keyword gate: the
        // gate exists for general-news desks (Al Jazeera and the BBC serve their general
        // Arabic feed on the URLs we hold) and it drops real football headlines that
        // carry no keyword, like a derby boycott or a market-value story.
        const kind = arSport(title, desc);
        if (!f.ownSport) {
          if (!isSportyAr(title)) continue;
        } else if (kind && kind !== 'football') {
          continue; // tennis, basketball, motorsport: not this page
        }
        const sport = kind || (f.ownSport ? 'football' : 'general');
        ar.push({
          id: `${f.id}-${crypto.createHash('sha1').update(link).digest('base64url').slice(0, 16)}`,
          feed: f.id, source: f.name, weight: 4, sport, arNative: true,
          arOwnSport: !!f.ownSport,
          title, link, desc: desc.slice(0, 400),
          date: isoOrNow(date),
        });
      }
    } catch (e) { console.error('arabic sport feed fail', f.id, e.message); }
  }
  const dedupe = (list) => {
    list.sort((a, b) => new Date(b.date) - new Date(a.date));
    const seen = new Set();
    return list.filter((it) => {
      const k = `${it.sport}|${it.title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 50)}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  };
  return { en: dedupe(en), ar: dedupe(ar) };
}
