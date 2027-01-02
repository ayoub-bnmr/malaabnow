// MalaabNow static site builder.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import {
  LANGS, DEFAULT_LANG, LEAGUES, NO_SOURCE_LEAGUES, t, commentary, leagueName,
} from './lib/i18n.mjs';
import { arTeam, arPlayer } from './lib/ar-names.mjs';
import { reportEmbed } from './tools/match-report.mjs';
import { contextFor, loadSnapshots } from './lib/match-context.mjs';
import { SPORTS, SPORTS_WITH_DATA, sportName, compName } from './lib/sports.mjs';
import { worldCupBody, WC_NAV } from './lib/wc2030.mjs';
import { afconBody, AFCON_NAV } from './lib/afcon2027.mjs';
import { CHANNELS, rightsFor, channelsFor, liveStr, localizeStatus, tzNote } from './lib/live.mjs';
import { liveStatus } from './lib/youtube.mjs';
import { COURSES, COURSE_STR, COURSE_LANGS, coursePrice, TIERS, DEFAULT_TIER, tierFor, FALLBACK_PRICE } from './lib/courses.mjs';
import { liveSocials, linksStr } from './lib/links.mjs';

import {
  scoreboardByDate, summary, commentaryEvents, standings, newsItems, otherSportScoreboard, sportNewsItems, classifyNews, isSportyAr, isTransferAr,
  translateMany, saveTranslationCache, sleep, trOk, quotaReport, isFootball, isFootballItem, NATIVE_OTHER_SPORT,
} from './lib/data.mjs';

const ROOT = new URL('./', import.meta.url).pathname;
const DIST = path.join(ROOT, 'dist');
const BASE = process.env.BASE_PATH || '';
// Every internal link goes through P() so the deploy base can never be dropped.
// Phones keep app.css cached. Versioning the asset URL is the only way a CSS fix
// reaches a returning visitor instead of sitting behind their cached copy.
const ASSET_V = (() => {
  try {
    const h = crypto.createHash('sha1');
    h.update(fs.readFileSync(new URL('./assets/app.css', import.meta.url)));
    h.update(fs.readFileSync(new URL('./assets/live.js', import.meta.url)));
    return `?v=${h.digest('hex').slice(0, 8)}`;
  } catch { return ''; }
})();
const P = (p) => `${BASE}${p.startsWith('/') ? p : `/${p}`}`;                       // '' on a domain, '/kooranow' on a project page
const SITE = process.env.SITE_ORIGIN || 'https://kooranow.surge.sh';   // origin only; BASE is part of every path
// The address Google is meant to index. The site is published twice: the canonical
// copy on Cloudflare Pages (a domain Googlebot can read sitemaps from) and the
// github.io copy that stays up as a backup. CANONICAL_ORIGIN is set for the backup
// build so its canonicals and hreflang links point at the canonical copy, and every
// path loses BASE on the way (the Pages build is rooted at the domain).
const CANON = process.env.CANONICAL_ORIGIN || SITE;
const canonOf = (p) => CANON + String(p).split(BASE || '\u0000').join('');
const BRAND = process.env.BRAND || 'MalaabNow';
// Checkout stays off until the exact PayPal destination is configured.
let COURSE_CFG = { checkout: { enabled: false, paypal: '' }, marketplaces: [], pricesChecked: '' };
try { COURSE_CFG = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/courses.json'), 'utf8')); } catch {}
const CHECKOUT = COURSE_CFG.checkout || { enabled: false, paypal: '' };
const CHECKOUT_ON = Boolean(CHECKOUT.enabled && (CHECKOUT.paypalMe || CHECKOUT.paypal));

const TZ = 'Africa/Casablanca';
const MATCH_PAGE_LEAGUES = new Set(LEAGUES.map((l) => l.slug));
// Every match row links to a match page, so every match row must have one.
// Filled in main() before any page renders; a row whose match is not in here
// renders without a link instead of pointing at a 404.
const MATCH_PAGE_IDS = new Set();
let MATCH_PAGES_SAVED = {};

// team index (Wikipedia prose + ESPN identity), see tools/teams-fetch.mjs
let TEAMS = [];
try { TEAMS = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/teams.json'), 'utf8')).teams || []; } catch { TEAMS = []; }
const TEAM_BY_NAME = new Map(TEAMS.map((t2) => [t2.name, t2]));
const TEAM_LANGS = new Set(['ar', 'en']);

// Search Console verification: drop the token from the property into data/gsc.json
// and the meta tag plus the HTML file are published on the next build.
let GSC_TOKEN = '';
try { GSC_TOKEN = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/gsc.json'), 'utf8')).token || ''; } catch { GSC_TOKEN = ''; }

const now = new Date();
const ymd = (d) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
const isoDay = (d) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
const DAYS = [-1, 0, 1, 2].map((o) => { const d = new Date(now); d.setUTCDate(d.getUTCDate() + o); return d; });
const DAY_KEYS = Object.fromEntries(DAYS.map((d, i) => [isoDay(d), ['yesterday', 'today', 'tomorrow', 'day2'][i]]));

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const tn = (lang, n) => (lang === 'ar' ? arTeam(n) : n);
const pn = (lang, n) => (lang === 'ar' ? arPlayer(n) : n);
// Morocco time, resolved from the system tz database (Node's bundled ICU has a stale
// Morocco rule and reports +00:00 in December, which is an hour out).
let TZMAP = {};
function resolveTimes(isoList) {
  const inPath = path.join(ROOT, 'data/cache/times-in.json');
  const outPath = path.join(ROOT, 'data/cache/times-out.json');
  fs.mkdirSync(path.dirname(inPath), { recursive: true });
  fs.writeFileSync(inPath, JSON.stringify([...new Set(isoList.filter(Boolean))]));
  try {
    execFileSync('python3', [path.join(ROOT, 'tools/tz.py'), inPath, outPath], { stdio: 'pipe' });
    TZMAP = JSON.parse(fs.readFileSync(outPath, 'utf8'));
  } catch (e) {
    console.error('timezone resolve failed:', e.message);
    TZMAP = {};
  }
}
const fmtTime = (iso) => (TZMAP[iso] ? TZMAP[iso].t : new Date(iso).toISOString().slice(11, 16) + ' UTC');
// TIME RULE, do not re-introduce a fixed offset:
// every time on this site is Morocco time, and Morocco is not a fixed offset. It runs
// +01 and drops to +00 for Ramadan, on dates that are announced rather than computed,
// so the offset must always come from the timezone database and never from arithmetic.
// Node's bundled ICU carries a stale Morocco rule (it reports +00 in December), which is
// why every instant - kickoffs and the build's own clock - is resolved by tools/tz.py
// through Python's current tzdata. Anything that needs a local time calls fmtTime().
const fmtDate = (iso, lang) => new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar-MA' : lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: TZ });

// ---------------- ads ----------------
let EDITORIAL = [];
try { EDITORIAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/editorial.json'), 'utf8')); } catch {}

const ARCHIVE_PATH = path.join(ROOT, 'data/archive.json');
let ARCHIVE = { matches: {}, events: {} };
try { ARCHIVE = JSON.parse(fs.readFileSync(ARCHIVE_PATH, 'utf8')); } catch { ARCHIVE = { matches: {}, events: {} }; }
ARCHIVE.matches = ARCHIVE.matches || {}; ARCHIVE.events = ARCHIVE.events || {};

// Generated match reports render only where the consistency gate passed.
// One image per news article: a licensed photo when we hold one, else a card.
let NEWS_IMAGES = {};
try {
  for (const row of JSON.parse(fs.readFileSync(path.join(ROOT, 'data/news-images-index.json'), 'utf8'))) {
    NEWS_IMAGES[row.id] = row;
  }
} catch {}

let REPORT_GATE = { matches: {} };
try { REPORT_GATE = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/report-gate.json'), 'utf8')); } catch {}
const reportAllowed = (id) => Boolean(REPORT_GATE.matches?.[id]?.ok);
const STANDINGS_HISTORY = loadSnapshots(path.join(ROOT, 'data/standings-history.jsonl'));
let TEAM_SCHEDULES = { clubs: {} };
try { TEAM_SCHEDULES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/team-schedules.json'), 'utf8')); } catch {}

// Botola Pro: ESPN does not carry mar.1 and the federation site blocks servers, so
// tools/botola.mjs takes the league table from the season article on Wikipedia
// (CC BY-SA) and writes it here. If the file is missing or old the page falls back
// to the honest "no live data yet" text rather than inventing a table.
let BOTOLA = null;
try {
  const b = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/botola.json'), 'utf8'));
  if (Array.isArray(b.entries) && b.entries.length >= 16) BOTOLA = b;
} catch {}

let ADS = { enabled: false, slots: {} };
try { ADS = JSON.parse(fs.readFileSync(path.join(ROOT, 'ads.json'), 'utf8')); } catch {}
// One switch that turns every ad slot off in code, so the hourly deploy cannot
// bring them back by accident: the flag file survives, the env var is for a one-off.
if (process.env.ADS_OFF === '1' || fs.existsSync(path.join(ROOT, 'ads-off.flag'))) {
  ADS = { ...ADS, enabled: false };
}
// PopAds (siteId 5332448), the unit the revenue agent sent on 28 Dec. It is a
// popunder network and the Adsterra units are in-page banners, so no page carries
// two popunders. The snippet lives in content/popads.html so it can be rotated
// without touching this template. The owner asked on 28 Dec for it on all four
// sites that share this engine (MalaabNow, البطولة الآن, Cancha Libre, Gol Brasil);
// they are all paths on the same host, which is the unit PopAds registers, so one
// siteId serves them.
let POPADS = '';
try { POPADS = fs.readFileSync(path.join(ROOT, 'content/popads.html'), 'utf8').trim(); } catch {}

// Adsterra's own code, inserted directly. Their support told main on 30 Dec 2026
// that running their unit inside our own iframe breaks their rules and puts the
// account at risk, so the page no longer frames it: the atOptions block and
// invoke.js execute in the page and Adsterra's script creates the frame itself.
// One unit per page, sized once while the page parses (728x90 on wide screens,
// 320x50 on phones) from the responsive table in ads.json.
const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const SCRIPT_OPEN = '<' + 'script>';
const SCRIPT_CLOSE = '<' + '/script>';
function adSlot(lang, name) {
  const cfg = ADS.enabled ? ADS.slots?.[name] : null;
  if (!cfg) return '';
  // A slot that carries its own vendor snippet (HilltopAds) is inserted as it is:
  // no wrapper, no size choice. It sits under the page content, below the Adsterra unit.
  if (cfg.snippet) {
    return `<aside class="ad ad-${escAttr(cfg.network || name)}" aria-label="advertisement"><div class="adw" data-slot="${escAttr(name)}">${cfg.snippet}</div></aside>`;
  }
  const units = (Array.isArray(cfg) ? cfg : cfg.responsive || []).filter(Boolean);
  if (!units.length) return '';
  const table = JSON.stringify(units.map((u) => ({ min: u.min_viewport ?? 0, key: u.key, width: u.width, height: u.height })));
  const body =
    `(function(){var t=${table},w=window.innerWidth||document.documentElement.clientWidth||1024,u=t[0];` +
    `for(var i=0;i<t.length;i++){if(w>=t[i].min)u=t[i];}` +
    `atOptions={'key':u.key,'format':'iframe','height':u.height,'width':u.width,'params':{}};` +
    `document.write('<scr'+'ipt type="text/javascript" src="https://www.highperformanceformat.com/'+u.key+'/invoke.js"><'+'/scr'+'ipt>');})();`;
  return `<aside class="ad" aria-label="advertisement"><div class="adw" data-slot="${escAttr(name)}">${SCRIPT_OPEN}${body}${SCRIPT_CLOSE}</div></aside>`;
}

// ---------------- urls ----------------
const u = {
  home: (l) => `${BASE}/${l}/`,
  date: (l, d) => `${BASE}/${l}/date/${d}/`,
  match: (l, id) => `${BASE}/${l}/match/${id}/`,
  league: (l, s) => `${BASE}/${l}/league/${s}/`,
  news: (l) => `${BASE}/${l}/news/`,
  article: (l, id) => `${BASE}/${l}/news/${id}/`,
  team: (l, slug) => `${BASE}/${l}/team/${slug}/`,
  reels: (l) => `${BASE}/${l}/reels/`,
  sports: (l) => `${BASE}/${l}/sports/`,
  live: (l) => `${BASE}/${l}/live/`,
  sportLive: (l, id) => `${BASE}/${l}/${id}/live/`,
  sport: (l, id) => `${BASE}/${l}/${id}/`,
  sportComp: (l, id, slug) => `${BASE}/${l}/${id}/${slug}/`,
  links: (l) => `${BASE}/${l}/links/`,
  about: (l) => `${BASE}/${l}/about/`,
  advertise: (l) => `${BASE}/${l}/advertise/`,
  worldCup: (l) => `${BASE}/${l}/world-cup-2030/`,
  afcon: (l) => `${BASE}/${l}/afcon-2027/`,
  privacy: (l) => `${BASE}/${l}/privacy/`,
};

const written = [];
const writtenSet = new Set();
// A link may only point at a page that exists. Some pages are built for a few
// languages only (team pages, news), and the language switcher used to offer the
// other languages anyway: a French visitor on an English team page got a 404.
const pageExists = (p) => writtenSet.has(`${String(p).replace(/^\//, '')}index.html`);
// lastmod has to mean something: a date that moves on every build teaches Google to
// ignore it, and this site is mostly tables and results that change at known moments.
// Each page carries the date of the data it shows (a match page its match, a news page
// its story); anything else falls back to the build date.
const LASTMOD = new Map();
function write(rel, html, lm) {
  const p = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, html);
  written.push(rel);
  writtenSet.add(rel);
  LASTMOD.set(rel, lm ? String(lm).slice(0, 10) : new Date().toISOString().slice(0, 10));
}

// ---------------- layout ----------------
// codes = the languages this page type is actually built for. A page that exists in
// two editions must not advertise six: an alternate or a switcher link to a page that
// was never written is a 404 handed to a visitor and to Google.
function alternates(relPathFor, codes) {
  const list = codes ? LANGS.filter((L) => codes.includes(L.code)) : LANGS;
  const def = !codes || codes.includes(DEFAULT_LANG) ? DEFAULT_LANG : list[0].code;
  return list.map((L) => `<link rel="alternate" hreflang="${L.code}" href="${canonOf(relPathFor(L.code))}">`).join('\n') +
    `\n<link rel="alternate" hreflang="x-default" href="${canonOf(relPathFor(def))}">`;
}

// AdSense is switched on by an environment variable, not by a code edit: set
// ADSENSE_CLIENT=ca-pub-... and every page carries the loader Google verifies the
// site with. Empty means no AdSense on this build, which is the default.
const ADSENSE_CLIENT = process.env.ADSENSE_CLIENT || '';

// The native unit sits in the middle of the page content: after the second block
// when there is one, after the only block on a short page, at the end otherwise.
function withNative(body, unit) {
  if (!unit) return body;
  const marks = [];
  let i = body.indexOf('</section>');
  while (i >= 0 && marks.length < 2) { marks.push(i + '</section>'.length); i = body.indexOf('</section>', i + 1); }
  const at = marks.length ? marks[marks.length - 1] : body.length;
  return body.slice(0, at) + unit + body.slice(at);
}
function layout({ lang, title, desc, canonical, altFor, altCodes, body, jsonld = [], active = '', bodyClass = '', extraHead = '', ogImage = '/assets/og.png' }) {
  const L = LANGS.find((x) => x.code === lang) || LANGS[0];
  const dir = L.dir;
  // a language the visitor picks by hand is remembered, so the country router never
  // overrides their own choice on a later visit
  const langLinks = LANGS.map((x) => {
    const built = !altCodes || altCodes.includes(x.code) || !altFor;
    const href = built ? (altFor ? altFor(x.code) : u.home(x.code)) : u.home(x.code);
    return `<a href="${href}" hreflang="${x.code}" lang="${x.code}" onclick="try{localStorage.setItem('mn_lang','${x.code}')}catch(e){}" class="${x.code === lang ? 'on' : ''}">${x.name}</a>`;
  }).join('');
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${dir}">
<head>
<meta charset="utf-8">
<script data-goatcounter="https://malaabnow.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonOf(canonical)}">
${altFor ? alternates(altFor, altCodes) : ''}
<meta property="og:site_name" content="${BRAND}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonOf(canonical)}">
<meta property="og:locale" content="${L.locale}">
<meta property="og:image" content="${SITE}${BASE}${ogImage}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(BRAND + ' — ' + t(lang, 'tagline'))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE}${BASE}${ogImage}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(desc)}">
<meta name="p:domain_verify" content="04c209a4db5cfd1ecd406dd6b497faf3">
<meta name="theme-color" content="#0b1220">
${GSC_TOKEN ? `<meta name="google-site-verification" content="${GSC_TOKEN}">` : ''}
${hasNews(lang) ? `<link rel="alternate" type="application/rss+xml" title="${BRAND} ${esc(t(lang, 'news'))}" href="${SITE}${P(`/${lang}/rss.xml`)}">` : ''}
<link rel="stylesheet" href="${BASE}/assets/app.css${ASSET_V}">
<style>.two{display:grid;grid-template-columns:minmax(0,1fr)}.two>*{min-width:0}@media(min-width:760px){.two{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr)}}body{overflow-wrap:break-word}.ad iframe,.ad .adw iframe{max-width:100%;border:0;margin:0 auto;display:block}</style>
${ADSENSE_CLIENT ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${escAttr(ADSENSE_CLIENT)}" crossorigin="anonymous"></script>` : ''}
${extraHead}
${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
${POPADS}
</head>
<body class="${bodyClass}" data-lang="${lang}">
<a class="skip" href="#main">${esc(t(lang, 'matches'))}</a>
<header class="site">
  <div class="wrap head">
    <a class="brand" href="${u.home(lang)}"><span class="dot"></span>${BRAND}</a>
    <nav class="main">
      <a href="${u.home(lang)}" class="${active === 'home' ? 'on' : ''}">${esc(t(lang, 'home'))}</a>
      <a href="${u.date(lang, isoDay(DAYS[1]))}" class="${active === 'scores' ? 'on' : ''}">${esc(t(lang, 'scores'))}</a>
      <a href="${u.sports(lang)}" class="${active === 'sports' ? 'on' : ''}">${esc(t(lang, 'sports'))}</a>
      <a href="${u.live(lang)}" class="${active === 'live' ? 'on' : ''}">${esc(t(lang, 'live'))}</a>
      ${hasNews(lang) ? `<a href="${u.news(lang)}" class="${active === 'news' ? 'on' : ''}">${esc(t(lang, 'news'))}</a>` : ''}
      <a href="${u.league(lang, 'eng.1')}" class="${active === 'leagues' ? 'on' : ''}">${esc(t(lang, 'leagues'))}</a>
      ${HAS_REELS ? `<a href="${u.reels(lang)}" class="${active === 'reels' ? 'on' : ''}">${esc(t(lang, 'reels'))}</a>` : ''}
      ${COURSE_LANGS.includes(lang) ? `<a href="${P(`/${lang}/courses/`)}" class="${active === 'courses' ? 'on' : ''}">${esc(COURSE_STR[lang].nav)}</a>` : ''}
    </nav>
  </div>
  <div class="wrap langs" aria-label="${esc(t(lang, 'langSwitch'))}">${langLinks}</div>
</header>
<main id="main" class="wrap">
${withNative(body, adSlot(lang, 'native'))}
${adSlot(lang, 'hilltop')}
</main>
<footer class="site">
  <div class="wrap">
    <p class="muted">${esc(t(lang, 'legalNote'))}</p>
    <p class="muted">${esc(t(lang, 'dataSources'))}: ESPN (scores, fixtures, line-ups, standings) · BBC Sport, The Guardian, Sky Sports, ESPN, Marca, Sport360 (news).</p>
    ${liveSocials().length ? `<p class="muted">${esc(linksStr(lang).follow)}: ${liveSocials().map((s2) => `<a href="${esc(s2.url)}" rel="noopener" target="_blank">${esc(s2.label)}</a>`).join(' · ')}</p>` : ''}
    <p class="muted"><a href="https://ayoub-bnmr.github.io/order/">Need a small app? Ayoub builds them.</a></p>
    <p class="muted"><a href="${u.about(lang)}">${esc(t(lang, 'about'))}</a>${['ar', 'fr', 'en'].includes(lang) ? ` · <a href="${u.advertise(lang)}">${lang === 'ar' ? 'أعلن معنا' : lang === 'fr' ? 'Publicité' : 'Advertise'}</a>` : ''} · <a href="${u.privacy(lang)}">${lang === 'ar' ? 'الخصوصية' : 'Privacy'}</a> ${hasNews(lang) ? `· <a href="${u.news(lang)}">${esc(t(lang, 'news'))}</a> ` : ''}· <a href="${u.worldCup(lang)}">${esc(WC_NAV[lang] || WC_NAV.en)}</a> · <a href="${u.afcon(lang)}">${esc(AFCON_NAV[lang] || AFCON_NAV.en)}</a> ${TEAM_LANGS.has(lang) ? `· <a href="${P(`/${lang}/teams/`)}">${esc(lang === 'ar' ? 'كل الأندية' : 'All teams')}</a> ` : ''}· <a href="https://ayoub-bnmr.github.io/" rel="noopener">${esc(({ ar: 'موقع التقنية', en: 'Tech site', fr: 'Site tech', es: 'Sitio de tecnología', pt: 'Site de tecnologia', de: 'Tech-Seite', it: 'Sito tech', tr: 'Teknoloji sitesi' })[lang] || 'Tech site')}</a>${hasNews(lang) ? ` · <a href="${P(`/${lang}/rss.xml`)}">RSS</a>` : ''}</p>
  </div>
</footer>
<script src="${BASE}/assets/live.js${ASSET_V}" defer></script>
</body>
</html>`;
}


// ---------------- reels ----------------
// Short vertical videos we host ourselves: an HTML5 player in the page, never an
// outside embed, so the visitor stays on the site. The page is written only when there
// is at least one reel with a real file, because an empty page tells a visitor we are
// broken.
let HAS_REELS = false;
function longVideoCard(lang, v) {
  const L = (o) => (o && (o[lang] || o.en || o.ar)) || '';
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  return `<article class="longvid" id="${esc(v.id)}">
  <video controls preload="metadata" playsinline poster="${BASE}/${esc(v.poster)}">
    <source src="${BASE}/${esc(v.video)}" type="video/mp4">
  </video>
  <h2>${esc(L(v.title))}</h2>
  <p class="muted small">${esc(fmt(v.seconds))}${v.date ? ` · ${esc(fmtDate(v.date, lang))}` : ''}</p>
  ${L(v.summary) ? `<p class="small">${esc(L(v.summary))}</p>` : ''}
</article>`;
}
function reelsPage(lang, reels, videos = [], credits = []) {
  const L = (o) => (o && (o[lang] || o.en || o.ar)) || '';
  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const cards = reels.map((r) => `<article class="reel">
  <video controls preload="metadata" playsinline poster="${BASE}/${esc(r.poster)}" width="360" height="640">
    <source src="${BASE}/${esc(r.video)}" type="video/mp4">
  </video>
  <h3><a href="${u.reels(lang)}#${esc(r.id)}">${esc(L(r.title))}</a></h3>
  <p class="muted small">${esc(fmt(r.seconds))}${r.date ? ` · ${esc(fmtDate(r.date, lang))}` : ''}</p>
  ${L(r.summary) ? `<p class="small">${esc(L(r.summary))}</p>` : ''}
  ${L(r.ageNote) ? `<p class="muted small">${esc(L(r.ageNote))}</p>` : ''}
</article>`).join('');
  return `<section class="hero"><h1>${esc(t(lang, 'reels'))}</h1>
<p class="muted">${esc(t(lang, 'reelsIntro'))}</p></section>
${adSlot(lang, 'top')}
${videos.length ? `<section class="block"><div class="longvids">${videos.map((v) => longVideoCard(lang, v)).join('')}</div></section>
${credits.length ? `<section class="block"><h2>${esc(lang === 'ar' ? 'مصادر الصور والموسيقى ورخصها' : 'Photo and music credits')}</h2><ul class="credits">${credits.map((c) => `<li class="small">${esc(c.title)} — ${esc(c.artist || (lang === 'ar' ? 'مجهول' : 'unknown'))} — ${esc(c.license)} — Wikimedia Commons</li>`).join('')}</ul></section>` : ''}` : ''}
${reels.length ? `<section class="block"><div class="reels">${cards}</div></section>` : ''}
${adSlot(lang, 'mid')}
<p class="muted small">${esc(t(lang, 'legalNote'))}</p>`;
}

// ---------------- components ----------------
// A structured-data URL must resolve. Most matches have no page of their own (the page
// set is limited to the leagues we render), so schema for those points at the day page
// that lists them instead of at a URL that 404s.
function matchUrlOrDay(lang, m) {
  if (MATCH_PAGE_IDS.has(String(m.id))) return SITE + u.match(lang, m.id);
  const d = String(m.date || '').slice(0, 10);
  return d ? SITE + u.date(lang, d) : SITE + u.live(lang);
}

function matchRow(lang, m, withLeague = false) {
  const started = m.state !== 'pre';
  const home = started ? (m.home.score ?? '') : '', away = started ? (m.away.score ?? '') : '';
  const isLive = m.state === 'in';
  const statusText = isLive ? (m.clock || t(lang, 'live')) : (m.completed ? (lang === 'ar' ? 'انتهت' : 'FT') : fmtTime(m.date));
  const timeAttr = m.date;
  const hasPage = MATCH_PAGE_IDS.has(String(m.id));
  const tag = hasPage ? 'a' : 'div';
  const href = hasPage ? ` href="${u.match(lang, m.id)}"` : '';
  return `<${tag} class="mrow${isLive ? ' live' : ''}"${href} data-match="${m.id}" data-date="${esc(m.date)}">
  <span class="mtime" data-role="status">${esc(statusText)}</span>
  <span class="mteams">
    ${withLeague ? `<span class="mleague">${esc(leagueName(lang, m.leagueSlug, m.leagueTitle))}</span>` : ''}
    <span class="t"><img src="${esc(m.home.logo)}" alt="" loading="lazy" width="20" height="20"> ${esc(tn(lang, m.home.name))}</span>
    <span class="t"><img src="${esc(m.away.logo)}" alt="" loading="lazy" width="20" height="20"> ${esc(tn(lang, m.away.name))}</span>
  </span>
  <span class="mscore"><b data-role="hs">${esc(home)}</b><b data-role="as">${esc(away)}</b></span>
</${tag}>`;
}

function matchesByLeague(lang, list) {
  const groups = new Map();
  for (const m of list) {
    const key = m.leagueSlug || m.leagueTitle || 'other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(m);
  }
  const order = [...groups.keys()].sort((a, b) => {
    const ta = LEAGUES.find((x) => x.slug === a)?.tier ?? 9;
    const tb = LEAGUES.find((x) => x.slug === b)?.tier ?? 9;
    return ta - tb || a.localeCompare(b);
  });
  return order.map((k) => {
    const first = groups.get(k)[0];
    const name = leagueName(lang, k, first.leagueTitle || k);
    const head = MATCH_PAGE_LEAGUES.has(k)
      ? `<a href="${u.league(lang, k)}">${esc(name)}</a>`
      : esc(name);
    return `<section class="lg"><h3>${head}</h3>${groups.get(k).map((m) => matchRow(lang, m)).join('')}</section>`;
  }).join('');
}

// Every story says how firm it is. A completed transfer, an agreement, or a rumour:
// the label comes from the words the outlet itself used, and when it says none of
// them the story carries no label rather than a guess.
const STATUS_LABEL = {
  done: { ar: 'منجز', en: 'Done', fr: 'Fait', es: 'Hecho', pt: 'Feito', de: 'Fix', it: 'Fatto', tr: 'Tamam' },
  agreed: { ar: 'متفق عليه', en: 'Agreed', fr: "D'accord", es: 'Acordado', pt: 'Acordado', de: 'Vereinbart', it: 'Concordato', tr: 'Anlaşıldı' },
  rumour: { ar: 'شائعة', en: 'Rumour', fr: 'Rumeur', es: 'Rumor', pt: 'Rumor', de: 'Gerücht', it: 'Voce', tr: 'Söylenti' },
};
const STATUS_COLOR = { done: '#1f8f5f', agreed: '#b8860b', rumour: '#5b6472' };
function statusBadge(lang, n) {
  const st = n.status;
  if (!st || !STATUS_LABEL[st]) return '';
  const label = STATUS_LABEL[st][lang] || STATUS_LABEL[st].en;
  return `<span class="sbadge" style="display:inline-block;padding:1px 7px;border-radius:999px;background:${STATUS_COLOR[st]};color:#fff;font-size:11px;font-weight:700;vertical-align:middle;margin-inline-end:6px">${esc(label)}</span>`;
}

// A team's crest and name on a match page are the way a visitor reaches that team's
// page: the page exists for every team in our tables, so the link is opened only when
// it really does, never as a link to nothing.
let TEAM_SLUGS_UI = new Map();
let TEAM_PAGE_SET_UI = new Set();
function teamOpen(lang, name) {
  const slug = TEAM_SLUGS_UI.get(name);
  return TEAM_PAGE_SET_UI.has(name) && slug ? `<a class="tlink" href="${u.team(lang, slug)}">` : '<span class="tlink">';
}
function teamClose(lang, name) {
  const slug = TEAM_SLUGS_UI.get(name);
  return TEAM_PAGE_SET_UI.has(name) && slug ? '</a>' : '</span>';
}

// The same story reaches us more than once (two feeds carrying one headline, a desk
// item repeated by an aggregator). Listing it twice makes the site look broken, so a
// list keeps the first copy of a headline and drops the rest. Matching is on the
// headline itself, folded past Arabic diacritics, alef/ya/ta-marbuta variants and
// punctuation, because the duplicates differ only in those.
function newsKey(n) {
  const s = (n.titleTr || n.title || '').toString();
  const folded = s
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .toLowerCase();
  return folded || `id:${n.id}`;
}
function dedupeNews(items) {
  const seen = new Set();
  return items.filter((n) => {
    const k = newsKey(n);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

// The owner's decision, 27 Dec: the strong competitions lead the page. A story about
// the Premier League, LaLiga, Serie A, Bundesliga, Ligue 1, the Champions League, the
// Europa League or one of the big clubs sits above a small-league item; inside each
// group the newest still comes first, and the boost lapses after a day so an old
// big-club story cannot sit on top of today's news.
const BIG_LEAGUE = /premier league|champions league|europa league|la ?liga|serie a|bundesliga|ligue 1|world cup|copa|real madrid|barcelona|atletico|man(?:chester)? ?(?:united|utd|city)|liverpool|arsenal|chelsea|tottenham|bayern|dortmund|juventus|ac milan|inter(?: milan)?|napoli|psg|paris (?:saint|st)-germain|benfica|porto|الدوري الإنجليزي|البريميرليغ|دوري أبطال أوروبا|الدوري الأوروبي|الدوري الإسباني|الليغا|الدوري الإيطالي|الدوري الألماني|الدوري الفرنسي|ريال مدريد|برشلونة|أتلتيكو|مانشستر|ليفربول|أرسنال|تشيلسي|بايرن|دورتموند|يوفنتوس|ميلان|إنتر|نابولي|باريس سان جيرمان|بنفيكا|بورتو|كأس العالم/i;
function bigLeague(n) {
  const age = Date.now() - (Date.parse(n.date) || 0);
  if (!(age >= 0 && age < 24 * 3600 * 1000)) return 0;
  return BIG_LEAGUE.test(`${n.title || ''} ${n.titleTr || ''} ${n.desc || ''}`) ? 1 : 0;
}

function newsList(lang, items, limit = 8) {
  return dedupeNews(items).slice(0, limit).map((n) => `<article class="nrow">
  ${statusBadge(lang, n)}<a href="${u.article(lang, n.id)}"><h3>${esc(n.titleTr || n.title)}</h3></a>
  <p class="muted small">${esc(n.source)} · <time datetime="${esc(n.date)}">${esc(fmtDate(n.date, lang))}</time></p>
</article>`).join('');
}

// A headline is only published on an edition when its translation is real:
// same text back, latin script on the arabic edition, or english stopwords left
// in place all count as untranslated, and the story is dropped for that edition.
const NO_NEWS = {
  ar: 'لا عناوين متاحة بلغتك في هذه اللحظة. ننشر العنوان عندما تُترجم ترجمة سليمة، ولا نعرض الإنجليزية.',
  fr: 'Aucun titre disponible dans votre langue pour le moment. Nous publions un titre une fois sa traduction propre, jamais en anglais.',
  es: 'No hay titulares disponibles en tu idioma ahora mismo. Publicamos un titular cuando su traducción está lista, nunca en inglés.',
  pt: 'Nenhum título disponível no seu idioma agora. Publicamos um título quando a tradução está pronta, nunca em inglês.',
  de: 'Im Moment keine Schlagzeilen in Ihrer Sprache. Wir veröffentlichen eine Schlagzeile erst mit sauberer Übersetzung, nie auf Englisch.',
  it: 'Nessun titolo disponibile nella tua lingua al momento. Pubblichiamo un titolo solo con una traduzione pulita, mai in inglese.',
  tr: 'Şu anda dilinizde başlık yok. Bir başlığı ancak çevirisi temiz olduğunda yayınlarız, İngilizce olarak asla.',
};
// Which editions carry news. English publishes the feed as it arrives, Arabic
// publishes its own desks plus the headlines it translates. Any other edition gets
// news only once it has native desks writing in its own language: machine translation
// into it is off (the owner's rule), and without desks a news page would be either
// English text under a foreign URL or an empty page. Add a code here when its desks
// are wired, never before.
const NATIVE_NEWS_LANGS = new Set(['ar', 'en']);
// An edition joins them the moment its own desks deliver: a language with no stories
// of its own would be an empty page, so it stays on scores and tables until it has them.
const ACTIVE_NEWS_LANGS = new Set(NATIVE_NEWS_LANGS);
const NEWS_CODES = () => [...ACTIVE_NEWS_LANGS];
const hasNews = (lang) => ACTIVE_NEWS_LANGS.has(lang);

function newsFor(lang, all) {
  if (!hasNews(lang)) return [];
  // Arabic-desk items are written in Arabic: they belong to the Arabic edition and
  // never to another edition, where their headline would be unreadable.
  if (lang === 'en') return all.filter((n) => !n.arNative && !n.nativeLang).map((n) => ({ ...n, titleTr: n.title }));
  if (lang === 'ar') {
    // The owner's decision, 22 Dec: a reader on /ar/ sees Arabic headlines first and
    // translated English and Spanish copy after it. Two groups, each newest first.
    const keep = all.filter((n) => (n.arNative ? true : trOk(lang, n.title, n.tr?.ar)))
      .map((n) => ({ ...n, titleTr: n.arNative ? n.title : n.tr.ar }));
    return keep.sort((a, b) => (b.arNative ? 1 : 0) - (a.arNative ? 1 : 0)
      || (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }
  if (lang === 'fr') {
    // Owner's instruction, 26 Dec: every story that appears in English must also
    // appear in French. A French desk story keeps its own headline and comes first;
    // English stories follow once their French headline has been translated.
    const keep = all.filter((n) => (n.nativeLang === 'fr' ? true : !n.arNative && !n.nativeLang && trOk(lang, n.title, n.tr?.fr)))
      .map((n) => ({ ...n, titleTr: n.nativeLang === 'fr' ? n.title : n.tr.fr }));
    return keep.sort((a, b) => (b.nativeLang === 'fr' ? 1 : 0) - (a.nativeLang === 'fr' ? 1 : 0)
      || (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
  }
  if (!NATIVE_NEWS_LANGS.has(lang)) {
    // the edition's own desks wrote these; they are never translated
    return all.filter((n) => n.nativeLang === lang).map((n) => ({ ...n, titleTr: n.title }));
  }
  return all.filter((n) => trOk(lang, n.title, n.tr?.[lang]))
    .map((n) => ({ ...n, titleTr: n.tr[lang] }));
}

// ---------------- commentary render ----------------
function commentaryLine(lang, ev, ctx) {
  const C = commentary(lang);
  const m = ev.minute || '';
  const team = ev.team || '';
  try {
    switch (ev.kind) {
      case 'kickoff': return C.kickoff(ctx.homeName, ctx.awayName);
      case 'halfTime': return C.halfTime(ctx.homeName, ctx.awayName, ctx.scoreText);
      case 'fullTime': return C.fullTime(ctx.homeName, ctx.awayName, ctx.scoreText);
      case 'goal': return C.goal(ev.player || team, team, ctx.scoreText, m);
      case 'ownGoal': return C.ownGoal(ev.player || team, team, ctx.scoreText, m);
      case 'penalty': return C.penalty(ev.player || team, team, ctx.scoreText, m);
      case 'penaltyMissed': return C.penaltyMissed(ev.player || team, team, m);
      case 'yellow': return C.yellow(ev.player || team, team, m);
      case 'red': return C.red(ev.player || team, team, m);
      case 'sub': return C.sub(ev.player || '—', ev.player2 || '—', team, m);
      case 'var': return C.var(team, m);
      case 'delay': return C.delay(m);
      case 'extra': return C.extra();
      default: return '';
    }
  } catch { return ''; }
}

// ---------------- build ----------------
// Visitors get the edition for their country, the browser's own language as the
// second signal, and English when neither can place them. GitHub Pages is static,
// so the country can only come from the browser: one lookup with a short deadline,
// and the page never waits longer than that for it.
const COUNTRY_LANG = {
  ar: 'MA DZ TN LY EG SA AE QA KW BH OM JO LB SY IQ PS YE SD MR',
  fr: 'FR BE SN CI CM ML BF NE TG BJ GA CD MG HT MC LU',
  es: 'ES MX AR CO CL PE VE EC GT BO DO PY CR UY PA HN SV NI CU PR',
  pt: 'PT BR AO MZ CV GW ST TL',
  de: 'DE AT CH LI',
  it: 'IT SM VA',
  tr: 'TR CY',
  en: 'US GB IE CA AU NZ ZA NG KE GH IN PK PH SG MY MT',
};
const ROUTE_JS = (SUF = '') => `(function(){
  var B='${BASE}', S='${SUF}', L=${JSON.stringify(LANGS.map((l) => l.code))};
  var C={};${Object.entries(COUNTRY_LANG).map(([l, cs]) => cs.split(' ').map((c) => `C['${c}']='${l}';`).join('')).join('')}
  var done=false, TIMEOUT=900;
  function go(l){ if(L.indexOf(l)<0) return false; location.replace(B+'/'+l+'/'+S); return true; }
  function browser(){
    var w=navigator.languages||[navigator.language||'en'];
    for(var i=0;i<w.length;i++){var c=String(w[i]).toLowerCase().split('-')[0]; if(L.indexOf(c)>=0) return c;}
    return 'en';
  }
  function finish(l){ if(done) return; done=true; if(!go(l)) go('en'); }
  try{var s=localStorage.getItem('mn_lang'); if(s&&go(s)) return;}catch(e){}
  var t=setTimeout(function(){finish(browser());},TIMEOUT);
  try{
    fetch('https://get.geojs.io/v1/ip/country.json',{cache:'no-store'})
      .then(function(r){return r.json()})
      .then(function(d){clearTimeout(t);var c=String((d&&d.country)||'').toUpperCase();finish(C[c]||browser());})
      .catch(function(){clearTimeout(t);finish(browser());});
  }catch(e){clearTimeout(t);finish(browser());}
})();`;

// Entry points must paint immediately. The country lookup is an enhancement that
// runs after the page is already visible, never a gate in front of it: a stub that
// waited on a third-party fetch showed a phone a blank white page until it answered.
const GEO_ENHANCE = (def, suf = '') => `(function(){
  var B='${BASE}', L=${JSON.stringify(LANGS.map((l) => l.code))}, D='${def}', S='${suf}';
  var C={};${Object.entries(COUNTRY_LANG).map(([l, cs]) => cs.split(' ').map((c) => `C['${c}']='${l}';`).join('')).join('')}
  function go(l){ if(!l || l===D || L.indexOf(l)<0) return; location.replace(B+'/'+l+'/'+S); }
  try{var s=localStorage.getItem('mn_lang'); if(s){ if(s!==D && L.indexOf(s)>=0) go(s); return; }}catch(e){}
  try{
    if(!window.fetch || !window.addEventListener) return;
    window.addEventListener('load', function(){
      fetch('https://get.geojs.io/v1/ip/country.json',{cache:'no-store'})
        .then(function(r){return r.json()})
        .then(function(d){var c=String((d&&d.country)||'').toUpperCase(); if(C[c] && C[c]!==D) location.replace(B+'/'+C[c]+'/'+S);})
        .catch(function(){});
    });
  }catch(e){}
})();`;

async function main() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  console.log('fetching fixtures…');
  const byDay = {};
  const leagueDay = {};
  for (const d of DAYS) {
    const key = isoDay(d);
    const all = await scoreboardByDate(ymd(d), 'all');
    byDay[key] = all;
  }
  // league attribution from per-league scoreboards (covers our tracked leagues)
  const leagueEvents = {};
  for (const L of LEAGUES) leagueEvents[L.slug] = {};
  const jobs = [];
  for (const L of LEAGUES) for (const d of DAYS.slice(0, 3)) jobs.push([L.slug, d]);
  // bounded concurrency: 8 at a time keeps ESPN happy and the build under a minute
  const pool = async (items, size, fn) => {
    let i = 0;
    const workers = Array.from({ length: Math.min(size, items.length) }, async () => {
      while (i < items.length) { const item = items[i++]; await fn(item); }
    });
    await Promise.all(workers);
  };
  await pool(jobs, 8, async ([slug, d]) => {
    try { leagueEvents[slug][isoDay(d)] = await scoreboardByDate(ymd(d), slug); }
    catch { leagueEvents[slug][isoDay(d)] = []; }
  });
  const eventsByTeam = new Map();
  for (const day of Object.keys(byDay)) {
    for (const e of byDay[day]) {
      for (const nm of [e.home.name, e.away.name]) {
        if (!eventsByTeam.has(nm)) eventsByTeam.set(nm, []);
        eventsByTeam.get(nm).push(e);
      }
    }
  }
  const slugById = new Map();
  for (const L of LEAGUES) for (const day of Object.keys(leagueEvents[L.slug])) for (const e of leagueEvents[L.slug][day]) slugById.set(e.id, L.slug);
  for (const day of Object.keys(byDay)) for (const e of byDay[day]) {
    e.leagueSlug = slugById.get(e.id) || e.leagueSlug || null;
  }
  resolveTimes([
    // the build's own clock goes through the same resolver as the kickoffs: Node's ICU
    // carries a stale Morocco rule and would stamp "updated" an hour early
    now.toISOString(),
    ...Object.values(byDay).flat().map((m) => m.date),
    ...Object.values(ARCHIVE.matches).map((f) => f.date),
  ]);
  // If the build's own clock ever stops resolving, it means someone has bypassed the
  // resolver and a fixed offset has crept back in. Say so loudly instead of shipping it.
  if (!TZMAP[now.toISOString()]) console.error('TZ WARNING: build clock not resolved through tz.py - check for a hard-coded offset');
  console.log('events per day:', Object.entries(byDay).map(([k, v]) => `${k}=${v.length}`).join(' '));

  console.log('fetching standings…');
  const tables = {};
  await Promise.all(LEAGUES.map(async (L) => {
    try { tables[L.slug] = await standings(L.slug); } catch { tables[L.slug] = []; }
  }));

  console.log('fetching news…');
  let news = await newsItems();
  console.log('news fetched raw:', news.length);
  // The owner's rule, absolute: no match stream, no mirror, no "watch here" link, ever.
  // The how-to-watch desks (FourFourTwo among them) publish headlines shaped like
  // "Watch X vs Y: FREE streams", and a headline that promises a stream is the same
  // promise whether or not our article links to an official broadcaster. Those stories
  // are dropped at the door, before a page is written for them.
  const WATCH_PROMISE = /\b(?:how to watch|where to watch|live ?stream|free stream|stream(?:ing)? (?:link|online|free)|watch .{3,60}?\b(?:vs?\.?|v)\b.{3,40}?(?:free|live|stream))\b/i;
  const dropped = news.filter((n) => WATCH_PROMISE.test(`${n.title || ''} ${n.desc || ''}`));
  if (dropped.length) {
    console.log('dropped watch-promise items:', dropped.length, dropped.slice(0, 3).map((n) => n.title));
    news = news.filter((n) => !WATCH_PROMISE.test(`${n.title || ''} ${n.desc || ''}`));
  }
  // Feed health: what each desk actually delivered in this build. A page count cannot
  // tell a retired feed from a quiet one, because the store keeps old stories for three
  // weeks; this file records the fetch itself, so a desk that stops answering shows up
  // as a run of zeroes instead of a page that slowly empties.
  try {
    const HEALTH = path.join(ROOT, 'data/feed-health.json');
    let hist = {};
    try { hist = JSON.parse(fs.readFileSync(HEALTH, 'utf8')); } catch { hist = {}; }
    const counts = {};
    for (const n of news) counts[n.feed] = (counts[n.feed] || 0) + 1;
    hist[new Date().toISOString().slice(0, 10)] = counts;
    const trimmed = {};
    for (const d of Object.keys(hist).sort().slice(-14)) trimmed[d] = hist[d];
    fs.writeFileSync(HEALTH, JSON.stringify(trimmed, null, 1));
  } catch (e) { console.error('feed health save failed', e.message); }
  // 40 was the ceiling on how many stories one build could publish, which caps the whole
  // site's news volume. 60 lets the transfer desks contribute without starving the rest.
  // No global cap here any more: each feed already contributes at most 25-30 items, and
  // a single newest-first slice used to cut the smaller desks (German, Turkish) out of
  // the build entirely, so those editions never reached the floor that turns news on.

  // Headlines outlive the feed: keep every story we have seen (and any translation
  // already paid for) in a store, so a translated headline stays published after it
  // drops off the RSS top-40 instead of vanishing and leaving an empty edition.
  const NEWS_STORE = path.join(ROOT, 'data/news-store.json');
  let store = [];
  try { store = JSON.parse(fs.readFileSync(NEWS_STORE, 'utf8')); } catch { store = []; }
  const byId = new Map(store.map((n) => [n.id, n]));
  // Label the whole store, not only this build's forty fresh items: the rules are
  // deterministic, so an old headline gets the same label it would get today.
  for (const n of byId.values()) {
    if (n.sport) continue;
    const cls = classifyNews(n.title || '', n.desc || '');
    n.kind = cls.kind; n.status = cls.status;
  }
  // a translation already paid for is never overwritten by a missing one
  const mergeTr = (a = {}, b = {}) => {
    const o = { ...a };
    for (const k of Object.keys(b)) if (b[k]) o[k] = b[k];
    return o;
  };
  for (const n of news) {
    const prev = byId.get(n.id);
    byId.set(n.id, prev ? { ...prev, ...n, tr: mergeTr(prev.tr, n.tr), trDesc: mergeTr(prev.trDesc, n.trDesc) } : { ...n });
  }
  console.log('byId size', byId.size, 'store', store.length, 'fresh', news.length);
  // the store keeps what the old feed mix let in, including darts from Sky's general
  // sport feed: drop anything that is not football here too, so it leaves the site
  for (const [k, n] of [...byId]) if (!n.nativeLang && !isFootballItem(n)) byId.delete(k);
  // Arabic-desk items already in the store are held to the same rule as new ones: a
  // headline with no sport word in it leaves, even if an earlier build let it in.
  for (const [k, n] of [...byId]) if (n.arNative && !n.arOwnSport && !isSportyAr(n.title || '')) byId.delete(k);
  // the same rule for the other editions' desks: an item already in the store that names
  // another sport leaves, even if an earlier build let it in
  for (const [k, n] of [...byId]) {
    const other = n.nativeLang && NATIVE_OTHER_SPORT[n.nativeLang];
    if (other && other.test(n.title || '')) byId.delete(k);
  }
  for (const [k, n] of [...byId]) if (/\b(quiz|quizzes|brainteaser|brain teaser|five in five|wordsearch|crossword|who am i)\b/i.test(n.title || '')) byId.delete(k);
  // TV and radio listings are not news: the BBC feed pushes iPlayer episode pages and
  // BBC Sounds podcasts (Match of the Day, Football Daily, Bundesliga). They arrived
  // as headline pages with nothing to read, so they are dropped like a non-football item.
  const LISTING = /(^|\/)(iplayer|sounds|programmes|programmes\/)(\/|$)/i;
  const LISTING_TITLES = new Set(['match of the day', 'football daily', 'final score', 'bundesliga', 'motd']);
  for (const [k, n] of [...byId]) {
    const link = String(n.link || '');
    const title = String(n.title || '').trim().toLowerCase();
    if (LISTING.test(link) || LISTING_TITLES.has(title)) byId.delete(k);
  }

  const cutoff = Date.now() - 21 * 24 * 3600 * 1000;
  // Keep the whole 21-day window, not the newest 120 items: a busy day arrives with
  // more untranslated stories than the daily allowance can cover, and a count cap
  // threw away the older stories that were already translated, so the Arabic feed
  // shrank through the evening. The page itself still shows the newest 40.
  news = [...byId.values()]
    .filter((n) => new Date(n.date).getTime() > cutoff)
    // The watch-promise rule holds for the store too: a story already in it that offers
    // a stream is dropped here and deleted below, or it would come back every build for
    // the three weeks the store keeps it.
    .filter((n) => !WATCH_PROMISE.test(`${n.title || ''} ${n.desc || ''}`))
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 900);
  console.log('news pool:', news.length, 'stored');
  // An edition goes live with news once its own desks have delivered enough to fill a
  // page. Five is the floor: below that the page is three lines and a promise, and an
  // empty page tells a visitor we are broken.
  for (const L of LANGS) {
    if (ACTIVE_NEWS_LANGS.has(L.code)) continue;
    const mine = news.filter((n) => n.nativeLang === L.code);
    if (mine.length >= 5) ACTIVE_NEWS_LANGS.add(L.code);
  }
  console.log('news editions:', [...ACTIVE_NEWS_LANGS].join(','));

  // Translation is switched off: the site publishes in English, the other editions
  // keep the stories already translated and stop spending on the daily allowance.
  const TRANSLATE_ON = process.env.TRANSLATE_NEWS === '1';
  // translate headlines (cached; budget-limited per run)
  // Arabic only: the routing sends Moroccan readers there and it must stay alive,
  // while English remains the language the site publishes in
  // Arabic and French both carry the English feed: the owner asked for every story in
  // Arabic, French and English together. The allowance is small, so each build spends
  // its slice on the newest untranslated story, which is the one a reader is looking for.
  const NEWS_TRANSLATE_LANGS = ['ar', 'fr'];
  for (const L of (TRANSLATE_ON ? LANGS : LANGS.filter((x) => NEWS_TRANSLATE_LANGS.includes(x.code)))) {
    // Only English headlines are translated. A story written by a French or Spanish
    // desk is already in its language, and sending it through the translator would
    // spend the allowance and could put it on the wrong edition.
    const trIdx = news.map((n, i) => (n.arNative || n.nativeLang ? -1 : i)).filter((i) => i >= 0);
    const texts = trIdx.map((i) => news[i].title);
    // The daily allowance is small (a few thousand characters), so spending it in
    // one burst at 00:05 leaves the Arabic feed frozen by mid-morning. Small slices
    // per build keep the feed moving all day instead.
    // Arabic is the market that matters most, so it gets the largest slice of a small
    // daily allowance; every other edition still gets enough per build to keep moving.
    // one new Arabic story per build spreads the day's allowance over the whole day
    // instead of spending it by breakfast and freezing the edition again
    const budget = (L.code === 'ar' || L.code === 'fr') ? 1 : 5;
    const tr = await translateMany(texts, L.code, budget, L.code === 'ar' ? 95 : 0);
    trIdx.forEach((i, k) => {
      const n = news[i];
      n.tr = n.tr || {};
      // never keep a translation that is not really in the edition's language,
      // and never throw away one that was already good
      const val = (L.code === 'en' || trOk(L.code, n.title, tr[k])) ? tr[k] : null;
      if (val) n.tr[L.code] = val;
      else if (!n.tr[L.code]) n.tr[L.code] = null;
    });
    if (L.code !== 'en') {
      // descriptions too: never show an English summary on a non-English edition.
      // only where the title itself translated this run, so an exhausted quota costs nothing
      // a summary costs two to three times a headline, so the allowance goes on the
      // biggest stories only (weight 4-5), never on the whole feed
      const idx = [];
      news.forEach((n, i) => {
        // Arabic gets headlines only: a summary costs five times a headline and the
        // allowance buys more live stories as headlines
        if (n.arNative || n.nativeLang) return;
        if ((n.weight || 0) < (L.code === 'ar' ? 99 : 4) || !n.desc) return;
        if (!n.tr?.[L.code] || n.tr[L.code] === n.title) return;
        idx.push(i);
      });
      const ds = idx.map((i) => news[i].desc);
      const dt = await translateMany(ds, L.code, L.code === 'ar' ? 1 : 1, L.code === 'ar' ? 160 : 0);
      idx.forEach((i, k) => {
        if (dt[k] && dt[k] !== ds[k]) { news[i].trDesc = news[i].trDesc || {}; news[i].trDesc[L.code] = dt[k]; }
      });
    }
  }
  saveTranslationCache();
  console.log('translate allowance:', JSON.stringify(quotaReport()));

  // Other sports: fetched after the translation loop, so a cricket headline can never
  // take the one Arabic slot the football feed gets each build. The English items are
  // used as written; the Arabic items come from the Arabic desks and are already in
  // Arabic. Nothing in this pack is translated.
  const sportPack = await sportNewsItems();
  const perSport = {};
  for (const it of [...sportPack.en, ...sportPack.ar]) {
    perSport[it.sport] = perSport[it.sport] || [];
    if (perSport[it.sport].length < 40) perSport[it.sport].push(it);
  }
  news = news.concat(Object.values(perSport).flat());
  // The Arabic desks and the other sports feeds are fetched after the first health
  // record, so their counts are merged in here: without this, the Arabic desks were
  // invisible in the health log and a dead Arabic feed would have looked like a quiet one.
  try {
    const HEALTH = path.join(ROOT, 'data/feed-health.json');
    let hist = {};
    try { hist = JSON.parse(fs.readFileSync(HEALTH, 'utf8')); } catch { hist = {}; }
    const day = new Date().toISOString().slice(0, 10);
    const counts = hist[day] || {};
    for (const it of [...sportPack.ar, ...sportPack.en]) counts[it.feed] = (counts[it.feed] || 0) + 1;
    hist[day] = counts;
    fs.writeFileSync(HEALTH, JSON.stringify(hist, null, 1));
  } catch (e) { console.error('feed health merge failed', e.message); }
  console.log('sport news:', Object.entries(perSport).map(([k, v]) => `${k}:${v.length}`).join(' '));

  try {
    const keep = news.map((n) => ({
      id: n.id, feed: n.feed, source: n.source, weight: n.weight, title: n.title,
      link: n.link, desc: n.desc, date: n.date,
      tr: n.tr || {}, trDesc: n.trDesc || {},
      sport: n.sport || null, arNative: n.arNative || false, nativeLang: n.nativeLang || null,
      // kept in the store: a sport-section Arabic desk is exempt from the keyword gate,
      // and without the flag on the stored item the next build deletes its headlines
      arOwnSport: n.arOwnSport || false,
      kind: n.kind || null, status: n.status || null,
    }));
    fs.writeFileSync(NEWS_STORE, JSON.stringify(keep));
    // one last sweep: anything the store still holds that promises a stream is removed
    // from the file itself, so it cannot reappear in a later build.
    try {
      const kept = JSON.parse(fs.readFileSync(NEWS_STORE, 'utf8')).filter((n) => !WATCH_PROMISE.test(`${n.title || ''} ${n.desc || ''}`));
      fs.writeFileSync(NEWS_STORE, JSON.stringify(kept, null, 1));
    } catch (e) { console.error('news store sweep failed', e.message); }
  } catch (e) { console.error('news store save failed', e.message); }

  // other sports: same public feed, different paths
  const otherSports = {};
  for (const sp of SPORTS_WITH_DATA) {
    if (sp.football) continue;
    otherSports[sp.id] = {};
    for (const c of sp.comps) {
      const days = {};
      for (const d of DAYS.slice(0, 2)) {
        const key = isoDay(d);
        try { days[key] = await otherSportScoreboard(sp.path, c.slug, ymd(d)); }
        catch { days[key] = []; }
      }
      otherSports[sp.id][c.slug] = days;
    }
  }
  resolveTimes([
    now.toISOString(),
    ...Object.values(byDay).flat().map((m) => m.date),
    ...Object.values(ARCHIVE.matches).map((f) => f.date),
    ...Object.values(otherSports).flatMap((sp) => Object.values(sp).flatMap((d) => Object.values(d).flat().map((e) => e.date))),
  ]);
  console.log('other sports fetched:', Object.entries(otherSports).map(([k, v]) => `${k}:${Object.values(v).reduce((n, d) => n + Object.values(d).reduce((m, arr) => m + arr.length, 0), 0)}`).join(' '));

  // Which matches will get a page this build: exactly the ones the pool below
  // builds, so a row only links when the page exists. Filled before any render.
  for (const d of DAYS) {
    for (const m of byDay[isoDay(d)] || []) {
      // every match we list is clickable: the league only decides which extra sections
      // (table, standings) its page can carry, never whether the page exists
      if (m.id) MATCH_PAGE_IDS.add(String(m.id));
    }
  }
  console.log('match pages planned:', MATCH_PAGE_IDS.size);

  // editorial: our own previews, authored in Arabic and English, translated for the rest
  const editorialByLang = {};
  // Editorial previews are written in Arabic and English only. Translating them into
  // the other editions was spending the daily allowance on languages the rule keeps
  // off, and it starved the Arabic feed. They exist in the two languages we write in.
  for (const L of LANGS.filter((x) => x.code === 'ar' || x.code === 'en')) {
    const lang = L.code;
    const items = [];
    for (const e of EDITORIAL) {
      const own = e[lang] || null;
      const src = e.en;
      let title = own ? own.title : src.title;
      let dek = own ? own.dek : src.dek;
      let body = own ? own.body : src.body;
      if (!own) {
        const tr = await translateMany([src.title, src.dek, ...src.body], lang, 30);
        // publish only where the edition's language is actually available; otherwise skip this article
        if (tr[0] === src.title) continue;
        title = tr[0]; dek = tr[1]; body = tr.slice(2);
      }
      items.push({
        id: `ed-${e.id}`, local: true, matchId: e.matchId, league: e.league,
        source: 'MalaabNow', date: e.date, link: '', title, desc: dek, body,
      });
    }
    editorialByLang[lang] = items;
  }
  saveTranslationCache();

  // summaries for match pages we will build (live/finished/recent)
  const matchPool = [];
  for (const d of DAYS) {
    const key = isoDay(d);
    for (const m of byDay[key]) {
      // A row a visitor cannot click is the thing he noticed first. We have the score
      // and the teams for every match in the window, so every one of them gets a page;
      // a match from a competition we do not cover simply carries fewer sections.
      matchPool.push(m);
    }
  }
  const uniquePool = [...new Map(matchPool.map((m) => [m.id, m])).values()];
  const detailIds = uniquePool
    .filter((m) => m.state !== 'pre' || (new Date(m.date) - now) < 36 * 3600e3)
    .slice(0, 70);
  console.log('match pages:', uniquePool.length, 'with detail:', detailIds.length);
  const details = {};
  let di = 0;
  const dw = Array.from({ length: 4 }, async () => {
    while (di < detailIds.length) {
      const m = detailIds[di++];
      try { details[m.id] = await summary(m.id, m.leagueSlug); } catch { /* skip */ }
    }
  });
  await Promise.all(dw);

  // ---- archive: finished matches keep a permanent page ----
  const pruneBefore = new Date(now.getTime() - 12 * 864e5).toISOString().slice(0, 10);
  for (const m of uniquePool) {
    if (m.state !== 'post' || !m.completed) continue;
    ARCHIVE.matches[m.id] = {
      id: m.id, date: m.date, leagueSlug: m.leagueSlug, leagueTitle: m.leagueTitle,
      home: { name: m.home.name, logo: m.home.logo }, away: { name: m.away.name, logo: m.away.logo },
      score: { h: m.home.score, a: m.away.score }, venue: m.venue, city: m.city,
      broadcasts: m.broadcasts || [], archivedAt: new Date().toISOString(),
    };
    if (details[m.id]) {
      try { ARCHIVE.events[m.id] = commentaryEvents(details[m.id]).events; } catch {}
      // The detail payload is fetched once, while the match is fresh. Keeping the parts
      // the page renders means a finished match keeps its lineups, stats and table
      // position forever instead of degrading to a bare scoreline the next day.
      try {
        const d0 = details[m.id];
        ARCHIVE.matches[m.id].detail = {
          boxscore: d0.boxscore || null,
          gameInfo: d0.gameInfo || null,
          lastFiveGames: d0.lastFiveGames || null,
          standings: d0.standings || null,
          rosters: d0.rosters || null,
          season: (d0.header && d0.header.season) || null,
          notes: (d0.header && d0.header.competitions && d0.header.competitions[0] && d0.header.competitions[0].notes) || null,
          competitors: (d0.header && d0.header.competitions && d0.header.competitions[0] && d0.header.competitions[0].competitors) || null,
        };
      } catch {}
    }
  }
  for (const id of Object.keys(ARCHIVE.events)) {
    const f = ARCHIVE.matches[id];
    if (!f || (f.date || '').slice(0, 10) < pruneBefore) delete ARCHIVE.events[id];
  }
  fs.writeFileSync(ARCHIVE_PATH, JSON.stringify(ARCHIVE));
  console.log('archive matches:', Object.keys(ARCHIVE.matches).length);


  // A transfers page only exists in a language that has stories to fill it. The bar is
  // three real deals rather than ten: the ticker is meant to start empty and fill as
  // the window moves, and a short honest list beats a 404 while the window is quiet.
  // The hreflang must never point at a page that was not written.
  const transferLangs = LANGS.map((L) => L.code).filter((code) => {
    const items = newsFor(code, news).filter((n) => (code === 'ar' ? isTransferAr(n.title || '') : n.kind === 'transfer'));
    return items.length >= 3;
  });
  console.log('transfers page langs:', transferLangs.join(',') || 'none');

  // PLAYERS: a page for a player we actually have coverage of, not one per name on a
  // squad list. The squad facts (club, position, number, nationality, birth date) come
  // from ESPN's roster through tools/players.mjs, the news comes from our own store,
  // and a name with neither is not a page. That keeps the count honest: a few dozen
  // pages with real content instead of thousands of stubs Google will never index.
  let PLAYER_DATA = { players: {} };
  try { PLAYER_DATA = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/players.json'), 'utf8')); } catch {}
  const deaccent = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const playerSlug = (pl) => `${deaccent(pl.name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${pl.id}`;
  const PLAYER_PAGES = [];
  const PLAYERS_BY_TEAM = {};
  // Matching a name needs care: a plain substring match put a Hoffenheim defender
  // called Bernardo on a page full of Bernardo Silva stories. So: whole words only,
  // and a one-word name is used only when no other player in the set starts with it.
  const ALL_PLAYERS = Object.values(PLAYER_DATA.players || {});
  const FIRST_TOKENS = new Set(ALL_PLAYERS.map((x) => deaccent(x.name).split(' ')[0]).filter(Boolean));
  const wordRe = (nm) => new RegExp(`(^|[^a-z0-9])${nm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`, 'i');
  for (const pl of ALL_PLAYERS) {
    const nm = deaccent(pl.name);
    if (nm.length < 6) continue;
    const oneWord = !nm.includes(' ');
    if (oneWord && FIRST_TOKENS.has(nm)) continue;
    const re = wordRe(nm);
    const hits = news.filter((n) => re.test(deaccent(n.title || '')));
    const moroccan = (pl.citizenship || '').toLowerCase() === 'morocco';
    if (hits.length < 2 && !(moroccan && hits.length >= 1)) continue;
    const rec = { p: pl, slug: playerSlug(pl), hits };
    PLAYER_PAGES.push(rec);
    (PLAYERS_BY_TEAM[pl.teamSlug] ||= []).push(rec);
  }
  console.log('player pages:', PLAYER_PAGES.length);

  // ---- team index: every team that appears in our tables or our matches ----
  // The team page used to exist only where an encyclopaedia paragraph existed, which
  // left 179 pages for 611 teams and six editions with none at all. The page is built
  // from what we hold - position, form, results, next match - and the paragraph is a
  // bonus on top, not the condition for having a page.
  const LEAGUE_SLUGS = new Set(LEAGUES.map((l) => l.slug));
  const slugify = (x) => String(x || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  const TEAM_SCHED = (() => {
    try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'data/team-schedules.json'), 'utf8')).clubs || {}; }
    catch { return {}; }
  })();
  const schedByName = new Map();
  for (const c of Object.values(TEAM_SCHED)) if (c && c.name) schedByName.set(c.name, c.matches || []);
  const teamIndex = new Map();
  const addTeam = (nm, logo) => {
    if (!nm) return null;
    let t = teamIndex.get(nm);
    if (!t) { t = { name: nm, logo: '', comps: new Set(), results: [], upcoming: [], table: null }; teamIndex.set(nm, t); }
    if (!t.logo && logo) t.logo = logo;
    return t;
  };
  for (const [slug, groups] of Object.entries(tables)) {
    for (const g of (groups || [])) for (const e of (g.entries || [])) {
      const t = addTeam(e.team, e.logo);
      if (!t) continue;
      t.comps.add(slug);
      if (!t.table) t.table = { slug, rank: e.rank, played: e.played, pts: e.pts, win: e.win, draw: e.draw, loss: e.loss };
    }
  }
  for (const m of [...Object.values(byDay).flat(), ...Object.values(ARCHIVE.matches || {})]) {
    const done = m.state === 'post' || m.completed || m.archived;
    for (const side of ['home', 'away']) {
      const me = m[side], other = side === 'home' ? m.away : m.home;
      const t = addTeam(me && me.name, me && me.logo);
      if (!t || !other) continue;
      if (m.leagueSlug) t.comps.add(m.leagueSlug);
      const rec = { date: m.date, opp: other.name, home: side === 'home', gf: me.score, ga: other.score, id: m.id, league: m.leagueSlug };
      if (done) t.results.push(rec); else t.upcoming.push(rec);
    }
  }
  const matchKey = (r) => `${String(r.date).slice(0, 10)}|${r.opp}`;
  for (const [nm, t] of teamIndex) {
    const sch = schedByName.get(nm);
    if (sch) for (const e of sch) {
      const past = new Date(e.date).getTime() < now.getTime();
      const rec = { date: e.date, opp: e.opponent, home: e.home, gf: e.gf, ga: e.ga, id: null, league: null, fromSchedule: true };
      if (past && e.gf !== null && e.gf !== undefined) t.results.push(rec);
      else if (!past) t.upcoming.push(rec);
    }
    const seenR = new Set();
    t.results = t.results.filter((r) => { const k = matchKey(r); if (seenR.has(k)) return false; seenR.add(k); return true; })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const seenU = new Set();
    t.upcoming = t.upcoming.filter((r) => { const k = matchKey(r); if (seenU.has(k)) return false; seenU.add(k); return true; })
      .sort((a, b) => new Date(a.date) - new Date(b.date));
  }
  const TEAM_SLUGS = new Map();
  const usedSlugs = new Set();
  for (const [nm, t] of teamIndex) {
    let sl = (TEAM_BY_NAME.get(nm) && TEAM_BY_NAME.get(nm).slug) || slugify(nm);
    if (!sl) continue;
    if (usedSlugs.has(sl)) sl = `${sl}-${slugify(t.comps.values().next().value || 'fc')}`;
    let n = 2;
    while (usedSlugs.has(sl)) sl = `${slugify(nm)}-${n++}`;
    usedSlugs.add(sl);
    TEAM_SLUGS.set(nm, sl);
  }
  // A page is written only for a team we actually hold something about: a table row, a
  // result, a fixture, or an encyclopaedia paragraph. A page carrying nothing but a name
  // is the empty page we refuse to publish; those teams keep their name unlinked in the
  // table, which is the honest state.
  const TEAM_PAGE_SET = new Set();
  for (const [nm, t] of teamIndex) {
    const wiki = TEAM_BY_NAME.get(nm) && TEAM_BY_NAME.get(nm).wiki;
    const hasWiki = !!(wiki && Object.values(wiki).some((x) => x && x.extract));
    if (t.table || t.results.length || t.upcoming.length || hasWiki) TEAM_PAGE_SET.add(nm);
  }
  console.log('teams indexed:', teamIndex.size, '| pages to write:', TEAM_PAGE_SET.size);
  // the page renderers below are module-level functions, so the two lookup tables are
  // handed to them here
  TEAM_SLUGS_UI = TEAM_SLUGS;
  TEAM_PAGE_SET_UI = TEAM_PAGE_SET;

  // The reels are read here, before any page renders, because the navigation has to
  // know whether the page exists at all.
  let REELS = [];
  try { REELS = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/reels.json'), 'utf8')).reels || []); } catch {}
  REELS = REELS.filter((r) => r && r.id && r.video && fs.existsSync(path.join(ROOT, r.video)));
  let VIDEOS = [];
  try { VIDEOS = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/reels.json'), 'utf8')).videos || []); } catch {}
  VIDEOS = VIDEOS.filter((v) => v && v.id && v.video && fs.existsSync(path.join(ROOT, v.video)));
  let CREDITS = [];
  try { CREDITS = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/reels.json'), 'utf8')).credits || []); } catch {}
  if (REELS.length || VIDEOS.length) HAS_REELS = true;

  // ---- pages ----
  for (const L of LANGS) {
    const lang = L.code;
    const todayKey = isoDay(DAYS[1]);
    const todayList = byDay[todayKey];
    const edList = editorialByLang[lang] || [];
    // Newest first, always. Editorial previews used to be concatenated ahead of the
    // feed, so the home page listed week-old previews above stories from this hour and
    // a visitor saw Friday's headline as the latest news. Merge, then sort by time.
    // The Arabic edition leads with Arabic written by Arabic desks: his own editorial
    // previews keep their place at the top, then the native Arabic items, then the
    // translated copy, each group newest first. Every other edition is by time alone.
    const edIds = new Set(edList.map((n) => n && n.id).filter(Boolean));
    const arabicFirst = lang === 'ar'
      ? (n) => ((n.arNative || edIds.has(n.id)) ? 1 : 0)
      : () => 0;
    // A story in a sport this edition has no section for never gets an article page
    // (the article loop below skips it), so listing it on the hub, the home page or the
    // transfers ticker put a link to a 404 on a page Google crawls: 24 Dec, the news
    // hub carried 80 such rows from the golf, athletics and NBA feeds. Drop them here,
    // once, so every list we write only links to a page that exists.
    const PAGE_SPORTS = new Set(['football', 'general', ...SPORTS_WITH_DATA.map((s) => s.id)]);
    const feed = dedupeNews([...edList, ...newsFor(lang, news)]
      .filter((n) => n && n.id)
      .filter((n) => n.local || PAGE_SPORTS.has(n.sport || 'football'))
      .sort((a, b) => (arabicFirst(b) - arabicFirst(a))
        || (bigLeague(b) - bigLeague(a))
        || (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)));
    // The home page is a football page (the owner's decision, 27 Dec: football, the
    // strong competitions first). Cricket, rugby and golf still have their own sections
    // and their own hub rows, but they do not sit in the home page's news column: a
    // second-Test live blog between football headlines reads as the wrong site.
    const homeFeed = feed.filter((n) => (n.sport || 'football') === 'football');

    // The hero analysis is a match preview, so it has to be about a match still to
    // come: a preview from a week ago sitting at the top of the home page reads as
    // today's story. Only an editorial whose match starts inside the window below is
    // shown, soonest first; with none, the block is left out entirely.
    const HERO_ED_WINDOW_MS = 7 * 24 * 3600 * 1000;
    const HERO_ED_GRACE_MS = 6 * 3600 * 1000;
    const heroEd = edList
      .filter((n) => {
        const ts = Date.parse(n.date);
        return Number.isFinite(ts)
          && ts >= now.getTime() - HERO_ED_GRACE_MS
          && ts <= now.getTime() + HERO_ED_WINDOW_MS;
      })
      .sort((a, b) => (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0))[0] || null;
    // A day without matches must not leave the home page with nothing to read. When no
    // preview is due, the newest analysis of a match already played is shown instead,
    // under its own label and with its date, so it can never be read as an upcoming
    // fixture. Past that window it is dropped rather than presented as news.
    const POST_ED_WINDOW_MS = 21 * 24 * 3600 * 1000;
    const postEd = (edList
      .filter((n) => {
        const ts = Date.parse(n.date);
        return Number.isFinite(ts)
          && ts < now.getTime() - HERO_ED_GRACE_MS
          && ts >= now.getTime() - POST_ED_WINDOW_MS;
      })
      .sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0))[0] || null);
    const liveList = todayList.filter((m) => m.state === 'in');

    // HOME
    const homeBody = `
<div data-pinned-slot data-team-base="${BASE}/${lang}/team/" data-label="${esc(t(lang, 'myTeam'))}"></div>
<section class="hero">
  <h1>${esc(t(lang, 'metaHome', todayList.length))}</h1>
  ${/* the headline already carries the site's description: repeating it as a line
        underneath reads like a template artefact, so the home page drops it */''}
  <p class="muted small">${esc(t(lang, 'updated'))}: <time datetime="${now.toISOString()}" data-role="updated">${fmtTime(now.toISOString())}</time> · ${esc(t(lang, 'autoRefresh'))}</p>
</section>
${adSlot(lang, 'top')}
${heroEd ? `<section class="block analysis">
  <span class="klabel">${lang === 'ar' ? 'تحليلنا' : 'Our analysis'}</span>
  <a href="${u.article(lang, heroEd.id)}"><h2>${esc(heroEd.title)}</h2></a>
  <p class="muted">${esc(heroEd.desc || '')}</p>
  <a class="more" href="${u.news(lang)}">${esc(t(lang, 'readMore'))} →</a>
</section>` : ''}
${postEd ? `<section class="block analysis post">
  <span class="klabel">${lang === 'ar' ? 'بعد الماتش' : 'After the whistle'}</span>
  <a href="${u.article(lang, postEd.id)}"><h2>${esc(postEd.title)}</h2></a>
  <p class="muted">${esc(postEd.desc || '')}</p>
  <p class="muted small">${lang === 'ar' ? 'الماتش' : 'Match'}: <time datetime="${esc(postEd.date)}">${esc(fmtDate(postEd.date, lang))}</time></p>
  <a class="more" href="${u.news(lang)}">${esc(t(lang, 'readMore'))} →</a>
</section>` : ''}
<section class="block" id="live">
  <h2>${esc(t(lang, 'liveNow'))} <span class="pill" data-role="livecount">${liveList.length}</span></h2>
  <div data-live-container data-date="${todayKey}">${liveList.length ? liveList.map((m) => matchRow(lang, m, true)).join('') : `<p class="muted">${esc(lang === 'ar' ? 'لا مباريات مباشرة الآن.' : 'No matches in play right now.')}</p>`}</div>
</section>
<section class="block">
  <div class="blockhead"><h2>${esc(t(lang, 'today'))}</h2><a class="more" href="${u.date(lang, todayKey)}">${esc(t(lang, 'matches'))} →</a></div>
  ${matchesByLeague(lang, todayList)}
</section>
${adSlot(lang, 'mid')}
${hasNews(lang) ? `<section class="block two">
  <div>
    <div class="blockhead"><h2>${esc(t(lang, 'latestNews'))}</h2><a class="more" href="${u.news(lang)}">${esc(t(lang, 'allNews'))} →</a></div>
    <div class="news">${newsList(lang, homeFeed, 24)}</div>
  </div>
  <aside class="side">
    <h3>${esc(t(lang, 'topLeagues'))}</h3>
    <ul class="leagues">${LEAGUES.slice(0, 14).map((l) => `<li><a href="${u.league(lang, l.slug)}">${esc(leagueName(lang, l.slug))}</a></li>`).join('')}</ul>
    ${adSlot(lang, 'side')}
  </aside>
</section>` : `<section class="block">
  <h2>${esc(t(lang, 'topLeagues'))}</h2>
  <ul class="leagues">${LEAGUES.slice(0, 14).map((l) => `<li><a href="${u.league(lang, l.slug)}">${esc(leagueName(lang, l.slug))}</a></li>`).join('')}</ul>
  ${adSlot(lang, 'side')}
</section>`}`;

    // The home title and description said "0 matches today" on a day without matches, and
    // the description ran the tagline twice ("...football Today's football: 12 matches...").
    // Both are the first thing a search result shows, so the count only appears when there
    // is a count, and the tagline is not repeated.
    const homeTitle = todayList.length
      ? `${BRAND} · ${t(lang, 'metaHome', todayList.length)}`
      : `${BRAND} · ${t(lang, 'tagline')}`;
    const homeDesc = todayList.length ? t(lang, 'metaHome', todayList.length) : t(lang, 'tagline');
    write(`${lang}/index.html`, layout({
      lang, title: homeTitle,
      desc: homeDesc,
      canonical: u.home(lang), altFor: (l) => u.home(l), active: 'home',
      body: homeBody,
      jsonld: [
        { '@context': 'https://schema.org', '@type': 'WebSite', name: BRAND, url: SITE + u.home(lang), inLanguage: lang,
          potentialAction: { '@type': 'SearchAction', target: `${SITE}${P(`/${lang}/date/{date}/`)}`, 'query-input': 'required name=date' } },
        { '@context': 'https://schema.org', '@type': 'Organization', name: BRAND, url: SITE, sameAs: [] },
      ],
    }));

    // DATE PAGES
    for (const d of DAYS) {
      const key = isoDay(d);
      const list = byDay[key];
      // relative words go stale the moment the clock rolls, so the page carries the weekday and date
      const label = DAY_KEYS[key] === 'today' ? `${t(lang, 'today')} · ${fmtDate(d.toISOString(), lang)}` : fmtDate(d.toISOString(), lang);
      const prev = isoDay(new Date(d.getTime() - 864e5));
      const next = isoDay(new Date(d.getTime() + 864e5));
      // The day's stories belong on the day page: a visitor who lands on a date wants
      // what happened that day, and until now an article that fell off the front page
      // was reachable from no page at all - 259 of them had zero inbound links when I
      // measured the built site. This is the honest internal link, not a link farm: the
      // day's own articles, newest first, capped so the page stays a page.
      const dayNews = newsFor(lang, news)
        .filter((n) => n && n.id && isoDay(new Date(n.date)) === key)
        .slice(0, 300);
      const dayNewsBlock = dayNews.length ? `
<section class="block"><div class="blockhead"><h2>${esc(t(lang, 'news'))}</h2><a class="more" href="${u.home(lang)}">${esc(t(lang, 'home'))} →</a></div>
<ul class="leagues">${dayNews.map((n) => `<li><a href="${u.article(lang, n.id)}">${esc(n.titleTr || n.title)}</a></li>`).join('')}</ul></section>` : '';
      const body = `
<section class="hero"><h1>${esc(label)}</h1>
<p class="muted">${list.length} ${esc(t(lang, 'matches'))} · ${esc(t(lang, 'allTimesNote'))}</p></section>
<nav class="days"><a href="${u.date(lang, prev)}">← ${esc(t(lang, 'yesterday'))}</a><a href="${u.home(lang)}">${esc(t(lang, 'home'))}</a><a href="${u.date(lang, next)}">${esc(t(lang, 'tomorrow'))} →</a></nav>
${adSlot(lang, 'top')}
<section class="block">${list.length ? matchesByLeague(lang, list) : `<p class="muted">${esc(t(lang, 'noMatches'))}</p>`}</section>
${dayNewsBlock}
${adSlot(lang, 'mid')}`;
      write(`${lang}/date/${key}/index.html`, layout({
        lang, title: `${label} · ${fmtDate(d.toISOString(), lang)} — ${BRAND}`,
        desc: `${list.length} ${t(lang, 'matches')} · ${fmtDate(d.toISOString(), lang)} · ${t(lang, 'tagline')}`,
        canonical: u.date(lang, key), altFor: (l) => u.date(l, key), active: 'scores', body, ogImage: `/assets/og/day-${key}.png`,
        jsonld: [
          { '@context': 'https://schema.org', '@type': 'ItemList', name: `${label} ${fmtDate(d.toISOString(), lang)}`,
            numberOfItems: list.length,
            itemListElement: list.slice(0, 60).map((m, i) => ({
              '@type': 'ListItem', position: i + 1, url: matchUrlOrDay(lang, m),
              name: `${tn(lang, m.home.name)} - ${tn(lang, m.away.name)}`,
              item: {
                '@type': 'SportsEvent', name: `${tn(lang, m.home.name)} vs ${tn(lang, m.away.name)}`,
                startDate: m.date, url: matchUrlOrDay(lang, m),
                eventStatus: 'https://schema.org/EventScheduled',
                competitor: [{ '@type': 'SportsTeam', name: tn(lang, m.home.name) }, { '@type': 'SportsTeam', name: tn(lang, m.away.name) }],
              },
            })) },
          { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
            { '@type': 'ListItem', position: 1, name: t(lang, 'home'), item: SITE + u.home(lang) },
            { '@type': 'ListItem', position: 2, name: t(lang, 'scores'), item: SITE + u.date(lang, isoDay(DAYS[1])) },
            { '@type': 'ListItem', position: 3, name: `${label} ${fmtDate(d.toISOString(), lang)}`, item: SITE + u.date(lang, key) },
          ] },
        ],
      }));
    }

    // MATCH PAGES
    // A page that has existed must stay at the same URL: a match page that falls out
    // of the fixture window used to 404 the night after we submitted it to the
    // search engines. Every match that ever got a page is remembered here and is
    // rebuilt from that record even when it is no longer in the window.
    let MATCH_PAGES = {};
    try { MATCH_PAGES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/match-pages.json'), 'utf8')); } catch {}
    const windowIds = new Set(uniquePool.map((m) => m.id));
    const archivedExtra = (lang === 'ar' || lang === 'en')
      ? Object.values(ARCHIVE.matches).filter((f) => !windowIds.has(f.id)).map((f) => ({
          id: f.id, date: f.date, leagueSlug: f.leagueSlug, leagueTitle: f.leagueTitle,
          home: { name: f.home.name, logo: f.home.logo, score: f.score.h },
          away: { name: f.away.name, logo: f.away.logo, score: f.score.a },
          state: 'post', completed: true, clock: '', venue: f.venue, city: f.city,
          broadcasts: f.broadcasts || [], archived: true,
        }))
      : [];
    // every match we have ever published a page for, kept forever
    const seenIds = new Set([...uniquePool, ...archivedExtra].map((m) => String(m.id)));
    const persistedExtra = (lang === 'ar' || lang === 'en')
      ? Object.entries(MATCH_PAGES).filter(([id]) => !seenIds.has(String(id))).map(([id, f]) => ({
          id, date: f.date, leagueSlug: f.leagueSlug, leagueTitle: f.leagueTitle,
          home: { name: f.home.name, logo: f.home.logo, score: f.home.score },
          away: { name: f.away.name, logo: f.away.logo, score: f.away.score },
          state: 'post', completed: true, clock: '', venue: f.venue, city: f.city,
          broadcasts: f.broadcasts || [], archived: true,
        }))
      : [];
    if (lang === 'ar' || lang === 'en') {
      MATCH_PAGES_SAVED = MATCH_PAGES;
    for (const m of [...uniquePool, ...archivedExtra, ...persistedExtra]) {
        if (MATCH_PAGES[m.id]) continue;
        MATCH_PAGES[m.id] = {
          date: m.date, leagueSlug: m.leagueSlug, leagueTitle: m.leagueTitle,
          home: { name: m.home?.name, logo: m.home?.logo, score: m.home?.score },
          away: { name: m.away?.name, logo: m.away?.logo, score: m.away?.score },
          venue: m.venue, city: m.city, broadcasts: (m.broadcasts || []).slice(0, 8),
        };
      }
    }
    for (const m of [...uniquePool, ...archivedExtra, ...persistedExtra]) {
      const det = details[m.id] || (ARCHIVE.matches[m.id] && ARCHIVE.matches[m.id].detail) || null;
      const homeName = m.home.name, awayName = m.away.name;
      const homeDisp = tn(lang, homeName), awayDisp = tn(lang, awayName);
      const scoreText = `${homeName} ${m.home.score ?? 0}-${m.away.score ?? 0} ${awayName}`;
      let commHtml = '';
      let hasLines = false;
      let lineupHtml = '';
      let statsHtml = '';
      const storedEvents = (!det && ARCHIVE.events[m.id]) ? ARCHIVE.events[m.id] : null;
      if (det || storedEvents) {
        const events = det ? commentaryEvents(det).events : storedEvents;
        const ctx = { homeName: homeDisp, awayName: awayDisp, scoreText };
        let rh = 0, ra = 0;
        const lines = events.map((ev) => {
          if (ev.kind === 'goal' || ev.kind === 'penalty') { if (ev.team === homeName) rh++; else if (ev.team === awayName) ra++; }
          if (ev.kind === 'ownGoal') { if (ev.team === homeName) ra++; else if (ev.team === awayName) rh++; }
          const running = `${homeDisp} ${rh}-${ra} ${awayDisp}`;
          const evDisp = { ...ev, team: tn(lang, ev.team), player: pn(lang, ev.player), player2: pn(lang, ev.player2) };
          return { min: ev.minute, text: commentaryLine(lang, evDisp, { ...ctx, scoreText: running }) };
        }).filter((x) => x.text);
        hasLines = lines.length > 0;
        commHtml = lines.length
          ? lines.map((l) => `<li><span class="min">${esc(l.min)}</span><span>${esc(l.text)}</span></li>`).join('')
          : `<li class="muted">${esc(m.completed ? resultLine(lang, homeDisp, m.home.score, m.away.score, awayDisp) : t(lang, 'noCommentary'))}</li>`;
        const rosters = (det && det.rosters) || [];
        const haveStarters = rosters.length === 2 && rosters.every((r) => (r.roster || []).some((p) => p.starter));
        if (haveStarters) {
          lineupHtml = rosters.map((r) => {
            const starters = (r.roster || []).filter((p) => p.starter);
            const subs = (r.roster || []).filter((p) => !p.starter);
            return `<div class="lineup"><h3>${esc(tn(lang, r.team?.displayName || ''))} <span class="muted small">${esc(r.formation || '')}</span></h3>
              <ul>${starters.map((p) => `<li><span class="num">${esc(p.jersey || '')}</span> ${esc(pn(lang, p.athlete?.displayName || ''))}</li>`).join('')}</ul>
              <h4>${esc(t(lang, 'substitutes'))}</h4>
              <ul class="subs">${subs.map((p) => `<li><span class="num">${esc(p.jersey || '')}</span> ${esc(pn(lang, p.athlete?.displayName || ''))}</li>`).join('')}</ul></div>`;
          }).join('');
        }
        const teams = ((det && det.boxscore && det.boxscore.teams) || []);
        if (teams.length === 2) {
          const wanted = ['possessionPct', 'totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards', 'redCards', 'offsides', 'saves'];
          const pick = (team) => Object.fromEntries((team.statistics || []).map((s) => [s.name, s.displayValue]));
          const a = pick(teams[0]), b = pick(teams[1]);
          const statRows = wanted.filter((k) => a[k] !== undefined || b[k] !== undefined);
          statsHtml = statRows.length ? `<table class="stats"><thead><tr><th>${esc(tn(lang, teams[0].team?.displayName || ''))}</th><th></th><th>${esc(tn(lang, teams[1].team?.displayName || ''))}</th></tr></thead><tbody>
            ${statRows.map((k) => `<tr><td>${esc(a[k] ?? '-')}</td><th>${esc(statLabel(lang, k))}</th><td>${esc(b[k] ?? '-')}</td></tr>`).join('')}
          </tbody></table>` : '';
        }
      }
      const watch = (m.broadcasts || []).length
        ? `<ul class="watch">${m.broadcasts.slice(0, 8).map((b) => `<li><b>${esc(b.media)}</b> <span class="muted small">${esc(b.type)} · ${esc(b.region.toUpperCase())}</span></li>`).join('')}</ul>`
        : `<p class="muted">${esc(t(lang, 'whereWatchNote'))}</p>`;
      // Everything below is built only from what the feed actually returned for this
      // match. A field the feed does not carry is left out, never shown as a dash or a
      // zero: eight real numbers read as professional, six blank boxes read as broken.
      const gi = (det && det.gameInfo) || {};
      const officials = (gi.officials || []).map((o) => o.displayName).filter(Boolean).join(' · ');
      const attendance = gi.attendance ? String(gi.attendance).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '';
      const venueName = (gi.venue && gi.venue.fullName) || m.venue || '';
      // On the Arabic edition the competition name comes from our own Arabic registry,
      // never from the feed's English season string: "2026-27 Italian Serie A" in the
      // middle of an Arabic match card is the same defect as an English round note.
      const seasonName = lang === 'ar'
        ? ((m.leagueSlug ? leagueName(lang, m.leagueSlug) : '') || (det && det.season && det.season.name) || m.leagueTitle || '')
        : ((det && ((det.header && det.header.season && det.header.season.name) || (det.season && det.season.name))) || m.leagueTitle || (m.leagueSlug ? leagueName(lang, m.leagueSlug) : ''));
      const rawRound = ((((det && det.header && det.header.competitions && det.header.competitions[0] && det.header.competitions[0].notes) || (det && det.notes) || [])[0]) || {}).text || '';
      // The feed writes these notes in English ("Parma advances."). On an Arabic page
      // that is a machine field leaking through, so the common phrasings are written in
      // Arabic here, the match's own teams are swapped for their Arabic names, and
      // anything still in Latin script is dropped rather than shown.
      const roundNote = (() => {
        if (!rawRound) return '';
        if (lang !== 'ar') return rawRound;
        let r = rawRound
          .replace(/\badvances?\b/gi, 'يتأهل').replace(/\beliminated\b/gi, 'يخرج')
          .replace(/\baggregate\b/gi, 'المجموع الكلي').replace(/\b1st leg\b/gi, 'مباراة الذهاب')
          .replace(/\b2nd leg\b/gi, 'مباراة العودة').replace(/\bafter extra time\b/gi, 'بعد الوقت الإضافي')
          .replace(/\bon penalties\b/gi, 'بركلات الترجيح').replace(/\bpenalties\b/gi, 'ركلات الترجيح')
          .replace(/\bwins?\b/gi, 'يفوز').replace(/\bqualified\b/gi, 'يتأهل');
        for (const [en, ar] of [[homeName, homeDisp], [awayName, awayDisp]]) {
          if (en && ar) r = r.split(en).join(ar);
        }
        return /[A-Za-z]{3,}/.test(r) ? '' : r;
      })();
      // Head to head, from the matches we already hold: never from an outside claim.
      // Two meetings is the floor, because one result is not a head-to-head.
      const pairMeets = Object.values(ARCHIVE.matches).filter((f) => {
        const h = f.home && f.home.name; const a = f.away && f.away.name;
        return h && a && ((h === m.home.name && a === m.away.name) || (h === m.away.name && a === m.home.name));
      }).sort((x, y) => new Date(y.date) - new Date(x.date)).slice(0, 5);
      const h2hHtml = pairMeets.length >= 2 ? `<section class="block"><h2>${esc(t(lang, 'headToHead'))}</h2>${
        pairMeets.map((f) => {
          const hs = f.score && f.score.h != null ? f.score.h : '';
          const as = f.score && f.score.a != null ? f.score.a : '';
          const inner = `<span class="mday">${esc(fmtDate(f.date, lang))}</span><span class="mteam">${esc(tn(lang, f.home.name))} - ${esc(tn(lang, f.away.name))}</span><b class="mscore">${esc(hs)}-${esc(as)}</b>`;
          return f.id && MATCH_PAGE_IDS.has(String(f.id)) ? `<a class="mrow" href="${u.match(lang, f.id)}">${inner}</a>` : `<div class="mrow">${inner}</div>`;
        }).join('')
      }</section>` : '';
      // The standings around both teams: the rows a visitor opens the page to see, not a
      // full twenty-team table they have to hunt through.
      const tblGroups = tables[m.leagueSlug] || [];
      const grp = tblGroups.find((g) => g.entries.some((e) => e.team === m.home.name || e.team === m.away.name));
      let aroundHtml = '';
      if (grp) {
        const rows = grp.entries;
        const picks = new Set();
        for (const nm of [m.home.name, m.away.name]) {
          const i = rows.findIndex((e) => e.team === nm);
          if (i >= 0) for (let k = Math.max(0, i - 2); k <= Math.min(rows.length - 1, i + 2); k++) picks.add(k);
        }
        const list = [...picks].sort((a2, b2) => a2 - b2).map((i) => rows[i]);
        if (list.length) aroundHtml = `<section class="block"><h2>${esc(t(lang, 'standings'))}</h2><table class="stand"><thead><tr><th>${esc(t(lang, 'pos'))}</th><th>${esc(t(lang, 'team'))}</th><th>${esc(t(lang, 'played'))}</th><th>${esc(t(lang, 'gd'))}</th><th>${esc(t(lang, 'pts'))}</th></tr></thead><tbody>${
          list.map((e) => `<tr><td>${esc(e.rank)}</td><td class="tn">${TEAM_PAGE_SET.has(e.team) ? `<a href="${u.team(lang, TEAM_SLUGS.get(e.team))}">${esc(tn(lang, e.team))}</a>` : esc(tn(lang, e.team))}</td><td>${esc(e.played ?? '')}</td><td dir="ltr">${esc(e.gd ?? '')}</td><td><b>${esc(e.pts ?? '')}</b></td></tr>`).join('')
        }</tbody></table></section>`;
      }

      const factRow = (label, value) => (value ? `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>` : '');
      const factsHtml = (seasonName || venueName || attendance || officials)
        ? `<section class="block"><h2>${esc(t(lang, 'matchFacts'))}</h2><table class="facts"><tbody>${
          factRow(t(lang, 'competition'), seasonName)
        }${factRow(t(lang, 'round'), roundNote)
        }${factRow(t(lang, 'venue'), venueName)
        }${factRow(t(lang, 'attendance'), attendance)
        }${factRow(lang === 'ar' ? 'الحكم' : 'Referee', officials)}</tbody></table></section>`
        : '';

      const lf = (det && det.lastFiveGames) || [];
      const formChip = (e) => {
        const r = String(e.gameResult || '').toUpperCase().slice(0, 1);
        const bg = r === 'W' ? '#1f8f5f' : r === 'L' ? '#b3392f' : '#5b6472';
        const lbl = r === 'W' ? (lang === 'ar' ? 'ف' : 'W') : r === 'L' ? (lang === 'ar' ? 'خ' : 'L') : (lang === 'ar' ? 'ت' : 'D');
        const at = e.atVs === '@' ? (lang === 'ar' ? 'خارج' : 'away') : (lang === 'ar' ? 'داخل' : 'home');
        return `<span title="${esc(at + ' ' + (e.score || ''))}" style="display:inline-block;min-width:20px;text-align:center;padding:2px 6px;border-radius:6px;background:${bg};color:#fff;font-weight:700;font-size:12px;margin-inline-end:4px">${esc(lbl)}</span>`;
      };
      const formHtml = lf.length ? `<section class="block"><h2>${esc(t(lang, 'lastFive'))}</h2>${
        lf.map((t2) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:6px 0;border-bottom:1px solid var(--line)"><span>${esc(tn(lang, (t2.team && t2.team.displayName) || ''))}</span><span>${(t2.events || []).slice(0, 5).map(formChip).join('')}</span></div>`).join('')
      }</section>` : '';

      const groups = (det && det.standings && det.standings.groups) || [];
      const comps0 = ((det && det.header && det.header.competitions) || [])[0] || { competitors: (det && det.competitors) || [] };
      const sideId = (side) => {
        const c = (comps0.competitors || []).find((x) => x.homeAway === side);
        return c && c.id ? String(c.id) : null;
      };
      const posFor = (teamId) => {
        if (!teamId) return null;
        for (const g of groups) {
          const e = (((g.standings || {}).entries) || []).find((x) => String(x.id) === teamId);
          if (!e) continue;
          const val = (n) => ((e.stats || []).find((s2) => s2.name === n) || {}).displayValue;
          if (!val('rank')) continue;
          return { rank: val('rank'), played: val('gamesPlayed'), points: val('points') };
        }
        return null;
      };
      const ph = posFor(sideId('home')), pa = posFor(sideId('away'));
      const tableHtml = (ph || pa) ? `<section class="block"><h2>${esc(t(lang, 'inTable'))}</h2><table class="facts"><thead><tr><th>${esc(t(lang, 'team'))}</th><th>${esc(t(lang, 'pos'))}</th><th>${esc(t(lang, 'played'))}</th><th>${esc(t(lang, 'pts'))}</th></tr></thead><tbody>${
        [[homeDisp, ph], [awayDisp, pa]].filter(([, v]) => v).map(([n2, v]) => `<tr><th>${esc(n2)}</th><td>${esc(v.rank)}</td><td>${esc(v.played || '')}</td><td>${esc(v.points || '')}</td></tr>`).join('')
      }</tbody></table></section>` : '';

      const related = newsFor(lang, news).filter((n) => {
        const tt = n.title.toLowerCase();
        return [homeName, awayName].some((team) => team && tt.includes(team.toLowerCase().split(' ')[0]));
      }).slice(0, 4);

      const body = `
<nav class="crumbs"><a href="${u.home(lang)}">${esc(t(lang, 'home'))}</a> / <a href="${u.date(lang, isoDay(new Date(m.date)))}">${esc(fmtDate(m.date, lang))}</a>${m.leagueSlug ? ` / <a href="${u.league(lang, m.leagueSlug)}">${esc(leagueName(lang, m.leagueSlug, m.leagueTitle))}</a>` : ''}</nav>
<section class="score" data-match-page="${m.id}" data-league="${esc(m.leagueSlug || 'all')}">
  <h1 class="vh">${esc(homeDisp)} ${m.state === 'pre' ? (lang === 'ar' ? 'ضد' : 'vs') : `${esc(m.home.score ?? '')}-${esc(m.away.score ?? '')}`} ${esc(awayDisp)}</h1>
  <div class="scoreline">
    <div class="side team">${teamOpen(lang, m.home.name)}<img src="${esc(m.home.logo)}" alt="${esc(homeDisp)}" width="56" height="56"><span>${esc(homeDisp)}</span>${teamClose(lang, m.home.name)}${m.state === 'pre' ? '' : `<b class="tscore" data-role="hs">${esc(m.home.score ?? '-')}</b>`}</div>
    <div class="mid">
      ${m.state === 'pre' ? `<div class="sc vs">${lang === 'ar' ? 'ضد' : 'vs'}</div>` : ''}
      <div class="status ${m.state === 'in' ? 'live' : ''}" data-role="status">${esc(m.state === 'in' ? (m.clock || t(lang, 'live')) : m.completed ? t(lang, 'fullTime') : '')}</div>
      <div class="kick"><time datetime="${esc(m.date)}" data-role="kick">${fmtTime(m.date)}</time></div>
    </div>
    <div class="side team">${teamOpen(lang, m.away.name)}<img src="${esc(m.away.logo)}" alt="${esc(awayDisp)}" width="56" height="56"><span>${esc(awayDisp)}</span>${teamClose(lang, m.away.name)}${m.state === 'pre' ? '' : `<b class="tscore" data-role="as">${esc(m.away.score ?? '-')}</b>`}</div>
  </div>
  <p class="muted small center">${esc(m.venue || '')}${m.city ? ' · ' + esc(m.city) : ''}</p>
  <p class="muted small center tznote">${esc(t(lang, 'allTimesNote'))}</p>
</section>
${adSlot(lang, 'top')}
${factsHtml}
${h2hHtml}
${aroundHtml}
<section class="block comm-block${hasLines ? '' : ' slim'}">
  <h2>${esc(t(lang, 'commentary'))}</h2>
  <ol class="comm" data-comm data-home="${esc(homeName)}" data-away="${esc(awayName)}" data-ar="${esc(JSON.stringify({ [homeName]: homeDisp, [awayName]: awayDisp }))}">${commHtml || `<li class="muted">${esc(m.completed ? resultLine(lang, homeDisp, m.home.score, m.away.score, awayDisp) : t(lang, 'noCommentary'))}</li>`}</ol>
</section>
${(m.completed && (lang === 'en' || lang === 'ar') && reportAllowed(m.id)) ? reportEmbed(lang, { ...m, score: { h: m.home?.score ?? m.score?.h, a: m.away?.score ?? m.score?.a }, leagueTitle: m.leagueTitle || leagueName(lang, m.leagueSlug) }, ARCHIVE.events[m.id] || [], contextFor(ARCHIVE, STANDINGS_HISTORY, { ...m, home: { name: m.home?.name }, away: { name: m.away?.name }, date: m.date, leagueSlug: m.leagueSlug }, TEAM_SCHEDULES)) : ''}
${lineupHtml ? `<section class="block"><h2>${esc(t(lang, 'lineups'))}</h2><div class="lineups">${lineupHtml}</div></section>` : ''}
${statsHtml ? `<section class="block"><h2>${esc(t(lang, 'stats'))}</h2>${statsHtml}</section>` : ''}
${formHtml}
${tableHtml}
${adSlot(lang, 'mid')}
<section class="block">
  <h2>${esc(t(lang, 'whereToWatch'))}</h2>
  ${watch}
  <p class="muted small">${esc(t(lang, 'whereWatchNote'))}</p>
</section>
${related.length ? `<section class="block"><h2>${esc(t(lang, 'relatedNews'))}</h2><div class="news">${newsList(lang, related.map((n) => ({ ...n, titleTr: n.tr?.[lang] })), 4)}</div></section>` : ''}
<p><a class="back" href="${u.date(lang, isoDay(new Date(m.date)))}">← ${esc(t(lang, 'backToMatches'))}</a></p>`;

      write(`${lang}/match/${m.id}/index.html`, layout({
        lang, title: m.completed
          ? `${homeDisp} ${m.home.score ?? ''}-${m.away.score ?? ''} ${awayDisp} · ${t(lang, 'results')} — ${BRAND}`
          : t(lang, 'metaMatch', homeDisp, awayDisp),
        desc: `${homeDisp} - ${awayDisp} · ${m.leagueTitle || leagueName(lang, m.leagueSlug)} · ${t(lang, 'commentary')}, ${t(lang, 'lineups')}, ${t(lang, 'whereToWatch')}`,
        canonical: u.match(lang, m.id), altFor: (l) => u.match(l, m.id), body,
        bodyClass: 'matchpage', ogImage: `/assets/og/match-${m.id}.png`,
        extraHead: `<meta property="og:type" content="article">`,
        jsonld: [{
          '@context': 'https://schema.org', '@type': 'SportsEvent',
          name: m.completed ? `${homeName} ${m.home.score ?? ''}-${m.away.score ?? ''} ${awayName}` : `${homeName} vs ${awayName}`,
          startDate: m.date,
          endDate: m.completed ? m.date : undefined,
          eventStatus: m.completed ? 'https://schema.org/EventScheduled' : 'https://schema.org/EventScheduled',
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
          location: m.venue ? { '@type': 'Place', name: m.venue, address: { '@type': 'PostalAddress', addressLocality: m.city } } : undefined,
          competitor: [
            { '@type': 'SportsTeam', name: homeName },
            { '@type': 'SportsTeam', name: awayName },
          ],
          organizer: { '@type': 'Organization', name: m.leagueTitle || leagueName(lang, m.leagueSlug) },
          url: SITE + u.match(lang, m.id),
          inLanguage: lang,
        }],
      }), m.date);
    }

    // COMPETITIONS WITH NO FEED: a page that is honest instead of empty
    for (const NS of NO_SOURCE_LEAGUES) {
      const name = lang === 'ar' ? NS.ar : NS.en;
      const country = lang === 'ar' ? NS.countryAr : NS.country;
      // The Moroccan league has a table, from the one source that publishes it.
      if (NS.slug === 'mar.1' && BOTOLA) {
        // The Arabic name comes from the club's own article on the Arabic Wikipedia,
        // resolved through its interlanguage link by tools/botola.mjs. A club without
        // one keeps its Latin name rather than a name we invented.
        const clubName = (e) => (lang === 'ar' && e.teamAr ? e.teamAr.replace(/^نادي\s+/, '').replace(/\s*\([^)]*\)\s*$/, '') : e.team);
        const rowsHtml = BOTOLA.entries.map((e) => `<tr><td>${esc(e.rank)}</td><td class="tn">${esc(clubName(e))}</td><td>${esc(e.played ?? '')}</td><td>${esc(e.win ?? '')}</td><td>${esc(e.draw ?? '')}</td><td>${esc(e.loss ?? '')}</td><td>${esc(e.gf ?? '')}</td><td>${esc(e.ga ?? '')}</td><td dir="ltr">${esc(e.gd > 0 ? '+' + e.gd : e.gd ?? '')}</td><td><b>${esc(e.pts ?? '')}</b></td></tr>`).join('');
        const tableBody = `<section class="hero"><h1>${esc(name)}</h1>
<p class="muted">${esc(country)} · ${esc(lang === 'ar' ? 'الموسم 2026-27' : '2026-27 season')} · ${esc(t(lang, 'table'))}</p></section>
${adSlot(lang, 'top')}
<section class="block"><table class="stand"><thead><tr><th>${esc(t(lang, 'pos'))}</th><th>${esc(t(lang, 'team'))}</th><th>${esc(t(lang, 'played'))}</th><th>${esc(t(lang, 'won'))}</th><th>${esc(t(lang, 'drawn'))}</th><th>${esc(t(lang, 'lost'))}</th><th>GF</th><th>GA</th><th>${esc(t(lang, 'gd'))}</th><th>${esc(t(lang, 'pts'))}</th></tr></thead><tbody>${rowsHtml}</tbody></table>
<p class="muted small">${esc(lang === 'ar' ? 'الترتيب حسب آخر تحديث للمصدر' : 'Table as of the source\'s last update')}: ${esc(BOTOLA.pageUpdated || BOTOLA.fetchedAt.slice(0, 10))} · ${esc(lang === 'ar' ? 'المصدر' : 'Source')}: <a href="${esc(BOTOLA.sourceUrl)}" rel="nofollow noopener">${esc(BOTOLA.source)}</a> · ${esc(lang === 'ar' ? 'سحب' : 'Fetched')}: ${esc(BOTOLA.fetchedAt.slice(0, 10))}</p>
<p class="muted small">${esc(lang === 'ar'
  ? 'لا نوفر بعد مواعيد هذه البطولة ولا نتائجها: لا مصدر حر يعطيها بالتواريخ، وما نعرضش أرقام غير مؤكدة.'
  : 'Fixtures and results for this league are not carried yet: no free source gives them with dates, and we will not show unconfirmed numbers.')}</p>
</section>
${adSlot(lang, 'mid')}
<section class="block"><h2>${esc(lang === 'ar' ? 'ما نغطيه الآن' : 'What we do cover')}</h2><ul class="leagues">
<li><a href="${u.league(lang, 'caf.nations')}">${esc(leagueName(lang, 'caf.nations'))}</a></li>
<li><a href="${u.league(lang, 'caf.champions')}">${esc(leagueName(lang, 'caf.champions'))}</a></li>
<li><a href="${u.league(lang, 'fifa.world')}">${esc(leagueName(lang, 'fifa.world'))}</a></li>
<li><a href="${u.league(lang, 'ksa.1')}">${esc(leagueName(lang, 'ksa.1'))}</a></li>
${hasNews(lang) ? `<li><a href="${u.news(lang)}">${esc(t(lang, 'news'))}</a></li>` : ''}
</ul></section>`;
        write(`${lang}/league/${NS.slug}/index.html`, layout({
          lang,
          title: `${name} — ${t(lang, 'standings')} · ${BRAND}`,
          desc: (lang === 'ar'
            ? `${name}: الترتيب الكامل للموسم 2026-27، ${BOTOLA.entries.length} فريقاً، آخر تحديث ${BOTOLA.pageUpdated || BOTOLA.fetchedAt.slice(0, 10)}، مع المصدر.`
            : `${name}: the full 2026-27 table, ${BOTOLA.entries.length} teams, as of ${BOTOLA.pageUpdated || BOTOLA.fetchedAt.slice(0, 10)}, with its source.`).slice(0, 155),
          canonical: u.league(lang, NS.slug), altFor: (l) => u.league(l, NS.slug), active: 'leagues', body: tableBody,
          jsonld: [
            { '@context': 'https://schema.org', '@type': 'SportsOrganization', name, sport: 'Soccer', url: SITE + u.league(lang, NS.slug) },
            { '@context': 'https://schema.org', '@type': 'ItemList', name: `${name} — ${t(lang, 'standings')}`,
              itemListOrder: 'https://schema.org/ItemListOrderAscending',
              numberOfItems: BOTOLA.entries.length,
              itemListElement: BOTOLA.entries.map((e) => ({ '@type': 'ListItem', position: e.rank, name: clubName(e) })) },
          ],
        }));
        continue;
      }
      const body = `<section class="hero"><h1>${esc(name)}</h1>
<p class="muted">${esc(country)}${lang === 'ar' ? ' · ' : ' · '}${esc(lang === 'ar' ? 'الموسم 2026-27' : '2026-27 season')}</p></section>
${adSlot(lang, 'top')}
<section class="block"><h2>${esc(lang === 'ar' ? 'ماذا لدينا لهذه البطولة' : 'What we have for this competition')}</h2>
<p>${esc(lang === 'ar'
  ? 'لا نوفر بعد بيانات مباشرة لهذه البطولة: لا نتائج ولا مواعيد ولا ترتيب، لأن المصدر الذي نثق به لا يغطيها. ننشرها عندما يتوفر مصدر سليم، ولا نعرض أرقاماً غير مؤكدة.'
  : 'We do not carry live data for this competition yet: no results, fixtures or table, because no source we trust covers it. We will publish it when a reliable source exists, and we will not show unconfirmed numbers.')}</p>
<p class="muted small">${esc(lang === 'ar' ? 'آخر تحقق' : 'Last checked')}: ${esc(now.toISOString().slice(0, 10))}</p>
</section>
${adSlot(lang, 'mid')}
<section class="block"><h2>${esc(lang === 'ar' ? 'ما نغطيه الآن' : 'What we do cover')}</h2><ul class="leagues">
<li><a href="${u.league(lang, 'caf.nations')}">${esc(leagueName(lang, 'caf.nations'))}</a></li>
<li><a href="${u.league(lang, 'caf.champions')}">${esc(leagueName(lang, 'caf.champions'))}</a></li>
<li><a href="${u.league(lang, 'fifa.world')}">${esc(leagueName(lang, 'fifa.world'))}</a></li>
<li><a href="${u.league(lang, 'ksa.1')}">${esc(leagueName(lang, 'ksa.1'))}</a></li>
<li><a href="${P(`/${lang}/archive/`)}">${esc(lang === 'ar' ? 'أرشيف النتائج' : 'Results archive')}</a></li>
${hasNews(lang) ? `<li><a href="${u.news(lang)}">${esc(t(lang, 'news'))}</a></li>` : ''}
</ul></section>`;
      write(`${lang}/league/${NS.slug}/index.html`, layout({
        lang,
        title: `${name} · ${BRAND}`,
        desc: (lang === 'ar' ? `${name}: لا نوفر بيانات مباشرة بعد. ما نغطيه الآن وما ننشره عند توفر مصدر موثوق.` : `${name}: we do not carry live data yet. What we cover now, and what we publish once a reliable source exists.`).slice(0, 155),
        canonical: u.league(lang, NS.slug), altFor: (l) => u.league(l, NS.slug), active: 'leagues', body,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'WebPage', name, inLanguage: lang, url: SITE + u.league(lang, NS.slug) }],
      }));
    }

    // LEAGUE PAGES
    for (const L2 of LEAGUES) {
      const slug = L2.slug;
      const groups = tables[slug] || [];
      const fixtures = [];
      for (const d of DAYS) {
        const key = isoDay(d);
        for (const e of (leagueEvents[slug]?.[key] || [])) fixtures.push(e);
      }
      const tableHtml = groups.map((g) => `<h3>${esc(g.name)}</h3>
<table class="stand"><thead><tr><th>${esc(t(lang, 'pos'))}</th><th>${esc(t(lang, 'team'))}</th><th>${esc(t(lang, 'played'))}</th><th>${esc(t(lang, 'won'))}</th><th>${esc(t(lang, 'drawn'))}</th><th>${esc(t(lang, 'lost'))}</th><th>${esc(t(lang, 'gd'))}</th><th>${esc(t(lang, 'pts'))}</th></tr></thead>
<tbody>${g.entries.map((e) => `<tr><td>${esc(e.rank)}</td><td class="tn"><img src="${esc(e.logo)}" alt="" loading="lazy" width="18" height="18"> ${TEAM_PAGE_SET.has(e.team) ? `<a href="${u.team(lang, TEAM_SLUGS.get(e.team))}">${esc(tn(lang, e.team))}</a>` : esc(tn(lang, e.team))}</td><td>${esc(e.played ?? '')}</td><td>${esc(e.win ?? '')}</td><td>${esc(e.draw ?? '')}</td><td>${esc(e.loss ?? '')}</td><td dir="ltr">${esc(e.gd ?? '')}</td><td><b>${esc(e.pts ?? '')}</b></td></tr>`).join('')}</tbody></table>`).join('');
      const body = `
<section class="hero"><h1>${esc(leagueName(lang, slug, L2.en))}</h1>
<p class="muted">${esc(lang === 'ar' ? L2.countryAr : L2.country)} · ${esc(t(lang, 'table'))}</p></section>
${adSlot(lang, 'top')}
<section class="block">${tableHtml || `<p class="muted">—</p>`}</section>
${adSlot(lang, 'mid')}
<section class="block"><h2>${esc(t(lang, 'fixtures'))} & ${esc(t(lang, 'results'))}</h2>
${fixtures.length ? matchesByLeague(lang, fixtures) : `<p class="muted">${esc(t(lang, 'noMatches'))}</p>`}</section>
${(() => {
  // A league page is the hub a crawler walks through: the standings already link the
  // clubs, and this list links the stories about those clubs. Without it the league
  // pages and the article pages were two islands, which is what a new site cannot
  // afford: Google needs a path from an indexed page to every page it should index.
  const names = (tables[slug] || []).flatMap((g) => g.entries.map((e) => e.team)).filter(Boolean);
  if (!names.length || !hasNews(lang)) return '';
  const hits = feed.filter((x) => {
    const xt = x.tr?.[lang] || x.title || '';
    return names.some((tm) => { const nm = tn(lang, tm); return nm && nm.length > 3 && xt.includes(nm); });
  }).slice(0, 12);
  if (!hits.length) return '';
  return `<section class="block"><h2>${esc(lang === 'ar' ? 'أخبار هذا الدوري' : 'News from this competition')}</h2><ul class="leagues">${hits.map((x) => `<li><a href="${u.article(lang, x.id)}">${esc(x.tr?.[lang] || x.title)}</a></li>`).join('')}</ul></section>`;
})()}`;
      write(`${lang}/league/${slug}/index.html`, layout({
        lang, title: `${leagueName(lang, slug, L2.en)} — ${t(lang, 'standings')} · ${BRAND}`,
        desc: t(lang, 'metaLeague', leagueName(lang, slug, L2.en)),
        canonical: u.league(lang, slug), altFor: (l) => u.league(l, slug), active: 'leagues', body, ogImage: `/assets/og/league-${slug}.png`,
        jsonld: [
          { '@context': 'https://schema.org', '@type': 'SportsOrganization', name: leagueName(lang, slug, L2.en), sport: 'Soccer', url: SITE + u.league(lang, slug) },
          { '@context': 'https://schema.org', '@type': 'ItemList', name: `${leagueName(lang, slug, L2.en)} — ${t(lang, 'fixtures')}`,
            itemListElement: fixtures.slice(0, 40).map((m, i) => ({
              '@type': 'ListItem', position: i + 1, url: matchUrlOrDay(lang, m),
              name: `${tn(lang, m.home.name)} - ${tn(lang, m.away.name)}`,
              item: { '@type': 'SportsEvent', name: `${tn(lang, m.home.name)} vs ${tn(lang, m.away.name)}`, startDate: m.date, url: matchUrlOrDay(lang, m),
                competitor: [{ '@type': 'SportsTeam', name: tn(lang, m.home.name) }, { '@type': 'SportsTeam', name: tn(lang, m.away.name) }] },
            })) },
          // The table itself as a list: this is the block Google reads for "league table"
          // style results, and it costs nothing because the rows are already rendered.
          ...(groups.length ? [{
            '@context': 'https://schema.org', '@type': 'ItemList',
            name: `${leagueName(lang, slug, L2.en)} — ${t(lang, 'standings')}`,
            itemListOrder: 'https://schema.org/ItemListOrderAscending',
            numberOfItems: groups.reduce((n, g) => n + g.entries.length, 0),
            itemListElement: groups.flatMap((g) => g.entries).slice(0, 30).map((e, i) => ({
              '@type': 'ListItem', position: Number(e.rank) || i + 1, name: tn(lang, e.team),
            })),
          }] : []),
        ],
      }));
    }

    // TEAM PAGES — every team in our tables and our matches, in every edition.
    // Position and points come from the table, form and results from the match record,
    // the next match from the fixture window and the cached team schedule, and the
    // encyclopaedia paragraph only where it exists. Nothing is invented and no field is
    // left as an empty box: a section we have no data for is simply not rendered.
    for (const [nm, T] of teamIndex) {
      const slug = TEAM_SLUGS.get(nm);
      if (!slug || !TEAM_PAGE_SET.has(nm)) continue;
      const w = TEAM_BY_NAME.get(nm) && TEAM_BY_NAME.get(nm).wiki && TEAM_BY_NAME.get(nm).wiki[lang];
      const name = (w && w.title) || tn(lang, nm);
      const paras = (w && w.extract) ? w.extract.split(/\n\n+/).map((x) => x.trim()).filter(Boolean).slice(0, 3) : [];
      const comps = [...T.comps].filter((c) => LEAGUE_SLUGS.has(c)).map((c) => ({ slug: c, name: leagueName(lang, c) }));
      const results = T.results.slice(0, 8);
      const upcoming = T.upcoming.slice(0, 5);
      const form = T.results.slice(0, 5).map((r) => {
        const gf = Number(r.gf), ga = Number(r.ga);
        if (Number.isNaN(gf) || Number.isNaN(ga)) return '';
        return gf > ga ? 'W' : gf < ga ? 'L' : 'D';
      }).filter(Boolean);
      const formColor = { W: '#1a7f37', D: '#8a6d1a', L: '#a12626' };
      const formHtml = form.length ? `<p class="muted small">${esc(t(lang, 'lastFive'))}: ${form.map((f) => `<span style="display:inline-block;min-width:18px;text-align:center;padding:1px 5px;margin-inline-start:4px;border-radius:4px;background:${formColor[f]};color:#fff;font-size:11px;font-weight:700">${f}</span>`).join('')}</p>` : '';
      const posHtml = T.table ? `<p><b>${esc(t(lang, 'position'))} ${esc(T.table.rank)}</b> · ${esc(T.table.played)} ${esc(t(lang, 'played'))} · ${esc(T.table.pts)} ${esc(t(lang, 'pts'))}${T.table.slug ? ` · <a href="${u.league(lang, T.table.slug)}">${esc(leagueName(lang, T.table.slug))}</a>` : ''}</p>` : '';
      const line = (r, withScore) => {
        const gf = Number(r.gf), ga = Number(r.ga);
        const known = r.gf !== undefined && r.gf !== null && r.ga !== undefined && r.ga !== null && !Number.isNaN(gf) && !Number.isNaN(ga);
        const opp = tn(lang, r.opp);
        const where = r.home ? (lang === 'ar' ? 'ضد' : 'vs') : (lang === 'ar' ? 'على' : 'at');
        const score = known && withScore ? `${gf}-${ga}` : fmtTime(r.date, lang);
        const badge = known && withScore ? `<span style="display:inline-block;min-width:18px;text-align:center;padding:1px 5px;border-radius:4px;background:${formColor[gf > ga ? 'W' : gf < ga ? 'L' : 'D']};color:#fff;font-size:11px;font-weight:700">${gf > ga ? 'W' : gf < ga ? 'L' : 'D'}</span>` : '';
        const has = r.id && MATCH_PAGE_IDS.has(String(r.id));
        const inner = `<span class="mday">${esc(fmtDate(r.date, lang))}</span><span class="mteam">${esc(where)} ${esc(opp)}</span><b class="mscore">${esc(score)}</b>${badge}`;
        return has ? `<a class="mrow" href="${u.match(lang, r.id)}">${inner}</a>` : `<div class="mrow">${inner}</div>`;
      };
      const resultsHtml = results.length
        ? `<section class="block"><h2>${esc(t(lang, 'recentResults'))}</h2>${formHtml}${results.map((r) => line(r, true)).join('')}</section>`
        : '';
      const upcomingHtml = upcoming.length
        ? `<section class="block"><h2>${esc(t(lang, 'nextMatches'))}</h2>${upcoming.map((r) => line(r, false)).join('')}</section>`
        : '';
      const relNews = hasNews(lang) ? feed.filter((n) => (n.title || '').includes(nm) || (n.title || '').includes(name)).slice(0, 4) : [];
      const body = `
<section class="hero">
  <h1>${T.logo ? `<img src="${esc(T.logo)}" alt="" width="40" height="40" loading="lazy" style="vertical-align:middle;margin-inline-end:10px">` : ''}${esc(name)}</h1>
  ${comps.length ? `<p class="muted">${comps.map((c) => `<a href="${u.league(lang, c.slug)}">${esc(c.name)}</a>`).join(' · ')}</p>` : ''}
  <p><button class="pinbtn" type="button" data-pin-slug="${esc(slug)}" data-pin-name="${esc(name)}"
     data-label-pin="${esc(t(lang, 'pinTeam'))}" data-label-pinned="${esc(t(lang, 'unpin'))}">${esc(t(lang, 'pinTeam'))}</button></p>
</section>
${adSlot(lang, 'top')}
${posHtml ? `<section class="block">${posHtml}</section>` : ''}
${paras.length ? `<section class="block prose">${paras.map((x) => `<p>${esc(x)}</p>`).join('')}</section>` : ''}
${upcomingHtml}
${adSlot(lang, 'mid')}
${resultsHtml}
${(() => { const list = (PLAYERS_BY_TEAM[slug] || []).slice(0, 40); return list.length ? `<section class="block"><h2>${esc(lang === 'ar' ? 'لاعبون' : 'Players')}</h2><ul class="leagues">${list.map((r) => `<li><a href="${P(`/${lang}/player/${r.slug}/`)}">${esc(r.p.name)}</a></li>`).join('')}</ul></section>` : ''; })()}
${relNews.length ? `<section class="block"><div class="blockhead"><h2>${esc(t(lang, 'relatedNews'))}</h2><a class="more" href="${u.news(lang)}">${esc(t(lang, 'allNews'))} →</a></div>
<div class="news">${newsList(lang, relNews.map((n) => ({ ...n, titleTr: n.local ? n.title : (n.tr?.[lang] || n.title) })), 4)}</div></section>` : ''}
<p class="muted small">${esc(t(lang, 'legalNote'))}</p>`;
      const tTitle = `${name}${lang === 'ar' ? ': النتائج والمواعيد والترتيب' : ': results, fixtures and position'} · ${BRAND}`;
      const tDesc = (lang === 'ar'
        ? `${name} — آخر النتائج، المباريات القادمة، المركز في الترتيب، والشكل الحالي.`
        : `${name} — latest results, upcoming fixtures, league position and current form.`).slice(0, 155);
      write(`${lang}/team/${slug}/index.html`, layout({
        lang, title: tTitle, desc: tDesc,
        canonical: u.team(lang, slug), altFor: (l) => u.team(l, slug), body,
        jsonld: [{
          '@context': 'https://schema.org', '@type': 'SportsTeam', name, sport: 'Soccer',
          url: SITE + u.team(lang, slug), ...(w && w.url ? { sameAs: w.url } : {}),
          ...(comps.length ? { memberOf: comps.map((c) => ({ '@type': 'SportsOrganization', name: c.name, url: SITE + u.league(lang, c.slug) })) } : {}),
        }],
      }));
    }


    // LIVE PAGES — what is on now, where it is legally shown, official embeds only
    const yt = await liveStatus(CHANNELS.map((c) => c.id));
    const nowMs = Date.now();
    const inWindow = (iso) => {
      const t2 = new Date(iso).getTime();
      return t2 >= nowMs - 3 * 3600e3 && t2 <= nowMs + 6 * 3600e3;
    };
    const liveFootball = (byDay[isoDay(new Date())] || []).filter((m) => (m.state === 'in') || (m.state === 'pre' && inWindow(m.date)));
    // In-play first: a page called "live" that opens with a 21:00 kick-off reads
    // like nothing is happening. Anything actually in play comes before anything upcoming.
    const liveFirst = (list) => [...list].sort((a, b) => {
      const ai = a.state === 'in' ? 0 : 1, bi = b.state === 'in' ? 0 : 1;
      return ai - bi || new Date(a.date) - new Date(b.date);
    });
    const sportLiveEvents = (sp) => {
      if (sp.football) return liveFirst(liveFootball);
      return liveFirst(Object.entries(otherSports[sp.id] || {}).flatMap(([slug, days]) =>
        Object.values(days).flat().filter((e) => e.state === 'in' || (e.state === 'pre' && inWindow(e.date))).map((e) => ({ ...e, compSlug: slug }))));
    };
    // Each edition speaks for its own audience: the broadcaster is the one that
    // edition's country actually has, and is only named where we verified it.
    const LS = liveStr(lang);
    let rightsMissing = 0;
    const rightsLine = (m) => {
      if (!m || !m.leagueSlug) return '';
      const r = rightsFor(m.leagueSlug, LS.country);
      if (!r) { rightsMissing += 1; return ''; }
      return LS.watchOn(esc(r.label), r.url);
    };
    const rightsNote = () => (rightsMissing
      ? `<section class="block"><p class="muted small">${esc(LS.watchVaries)}</p></section>`
      : '');
    const liveRow = (e, compLabel, extra) => {
      const hs = e.home.score ?? '', as = e.away.score ?? '';
      const live = e.state === 'in';
      const score = (live || e.state === 'post' || e.completed) && hs !== '' && as !== ''
        ? `${hs} - ${as}` : fmtTime(e.date);
      return `<div class="mrow${live ? ' live' : ''}">
  <span class="mtime" data-role="status">${esc(live ? (localizeStatus(lang, e.detail) || t(lang, 'live')) : fmtTime(e.date))}</span>
  <span class="mteams">${compLabel ? `<span class="mleague">${esc(compLabel)}</span>` : ''}
    <span class="t">${esc(tn(lang, e.home.name))}</span>
    <span class="t">${esc(tn(lang, e.away.name))}</span>
    ${extra ? `<span class="muted small">${extra}</span>` : ''}</span>
  <span class="mscore"><b>${esc(score)}</b></span>
</div>`;
    };
    const embedBlock = (sportsList, yt) => {
      const chans = [...new Set(sportsList.flatMap((sp) => channelsFor(sp.id).map((c) => c.id)))]
        .map((id) => CHANNELS.find((c) => c.id === id));
      if (!chans.length) return '';
      const rows = chans.map((c) => {
        const st = yt[c.id] || { state: 'unknown' };
        if (st.state === 'live' && st.videoId) {
          return `<div class="ad"><iframe width="100%" height="215" src="https://www.youtube.com/embed/${st.videoId}" title="${esc(c.name)}" loading="lazy" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
<span class="ad-label">${esc(c.name)}</span></div>`;
        }
        if (st.state === 'off') {
          return `<div class="ad"><a class="chan" href="https://www.youtube.com/channel/${c.id}" rel="noopener nofollow" target="_blank"><b>${esc(c.name)}</b><br><span class="muted small">${esc(LS.channelOffline)} · ${esc(LS.channelPage)}</span></a></div>`;
        }
        // The API did not answer, so we cannot say whether the channel is on air.
        // YouTube's own player shows its offline state by itself.
        return `<div class="ad"><iframe width="100%" height="215" src="https://www.youtube.com/embed/live_stream?channel=${c.id}" title="${esc(c.name)}" loading="lazy" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>
<span class="ad-label">${esc(c.name)}</span></div>`;
      }).join('\n');
      return `<section class="block"><div class="blockhead"><h2>${esc(LS.official)}</h2></div>
<p class="muted small">${esc(LS.officialNote)}</p>
${rows}
</section>`;
    };

    // hub
    const hubLive = SPORTS.map((sp) => {
      const evs = sportLiveEvents(sp);
      if (!evs.length) return '';
      return `<section class="block"><div class="blockhead"><h2><a href="${u.sportLive(lang, sp.id)}">${esc(sportName(lang, sp.id))}</a></h2>
<a class="more" href="${u.sportLive(lang, sp.id)}">${esc(t(lang, 'live'))} →</a></div>
${evs.slice(0, 8).map((e) => liveRow(e, sp.football ? leagueName(lang, e.leagueSlug, '') : compName(lang, sp.id, e.compSlug || ''), sp.football ? rightsLine(e) : '')).join('')}</section>`;
    }).filter(Boolean).join('');
    const liveHubTitle = {
      ar: 'مباشر: النتائج وأين تشاهد', en: 'Live: scores and where to watch',
      fr: 'En direct : scores et où regarder', es: 'En directo: resultados y dónde verlo',
      pt: 'Ao vivo: resultados e onde ver', de: 'Live: Ergebnisse und wo du schaust',
      it: 'Live: risultati e dove vederla', tr: 'Canlı: sonuçlar ve nerede izlenir',
    }[lang] || t(lang, 'live');
    const liveHubBody = `<section class="hero"><h1>${esc(liveHubTitle)}</h1>
<p class="muted">${esc(LS.subtitle)}<br><span class="small">${esc(tzNote(lang))}</span></p></section>
${adSlot(lang, 'top')}
${hubLive || `<section class="block"><p class="muted">${esc(LS.nothingLive)}</p></section>`}
${rightsNote()}
${adSlot(lang, 'mid')}
${embedBlock(SPORTS, yt)}`;
    write(`${lang}/live/index.html`, layout({
      lang, title: `${t(lang, 'live')} — ${LS.titleSuffix} · ${BRAND}`,
      desc: LS.descHub.slice(0, 155),
      canonical: u.live(lang), altFor: (l) => u.live(l), active: 'live', body: liveHubBody,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t(lang, 'live'), inLanguage: lang, url: SITE + u.live(lang) }],
    }));

    // REELS — our own vertical videos, hosted in media/
    if (REELS.length || VIDEOS.length) {
      for (const L3 of LANGS) {
        const lang = L3.code;
        write(`${lang}/reels/index.html`, layout({
          lang, title: `${t(lang, 'reels')} · ${BRAND}`, desc: t(lang, 'reelsIntro').slice(0, 155),
          canonical: u.reels(lang), altFor: (l) => u.reels(l), active: 'reels', body: reelsPage(lang, REELS, VIDEOS, CREDITS),
          jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t(lang, 'reels'), inLanguage: lang, url: SITE + u.reels(lang),
            hasPart: REELS.map((r) => ({ '@type': 'VideoObject', name: (r.title && (r.title[lang] || r.title.en)) || r.id, duration: `PT${r.seconds}S`, uploadDate: r.date, thumbnailUrl: SITE + BASE + '/' + r.poster, contentUrl: SITE + BASE + '/' + r.video })) }],
        }));
      }
      console.log('reels: pages written for', REELS.length, 'reels');
    }

    // per sport
    for (const sp of SPORTS) {
      const evs = sportLiveEvents(sp);
      const body = `<section class="hero"><h1>${esc(t(lang, 'live'))} — ${esc(sportName(lang, sp.id))}</h1>
<p class="muted">${esc(LS.subtitle)}<br><span class="small">${esc(tzNote(lang))}</span></p></section>
${adSlot(lang, 'top')}
<section class="block"><h2>${esc(LS.nowSoon)}</h2>
${evs.length ? evs.slice(0, 20).map((e) => liveRow(e, sp.football ? leagueName(lang, e.leagueSlug, '') : compName(lang, sp.id, e.compSlug || ''), sp.football ? rightsLine(e) : '')).join('') : `<p class="muted">${esc(t(lang, 'noMatches'))}</p>`}</section>
${rightsNote()}
${adSlot(lang, 'mid')}
${embedBlock([sp], yt)}
<section class="block"><p class="muted small">${esc(LS.noPiracy)}</p></section>`;
      write(`${lang}/${sp.id}/live/index.html`, layout({
        lang, title: `${t(lang, 'live')} — ${sportName(lang, sp.id)}: ${LS.titleSuffix} · ${BRAND}`,
        desc: LS.descSport(sportName(lang, sp.id)).slice(0, 155),
        canonical: u.sportLive(lang, sp.id), altFor: (l) => u.sportLive(l, sp.id), active: 'live', body,
      }));
    }



    // LINK IN BIO: one short URL for the Instagram bio, on our own domain.
    {
      const LS2 = linksStr(lang);
      const socials = liveSocials();
      const row = (href, label, kind) => `<a class="linkrow ${kind || ''}" href="${href}">${esc(label)}</a>`;
      const body = `<section class="hero"><h1>${esc(LS2.title)}</h1>
<p class="muted">${esc(LS2.lead)}</p></section>
<section class="block"><div class="linklist">
${row(u.home(lang), LS2.site, 'primary')}
${row(u.live(lang), LS2.live)}
${row(P(`/${lang}/app/`), LS2.app)}
${COURSE_LANGS.includes(lang) ? row(P(`/${lang}/courses/`), LS2.courses) : ''}
</div></section>
${socials.length ? `<section class="block"><h2>${esc(LS2.follow)}</h2><div class="linklist">
${socials.map((s2) => row(s2.url, s2.label, 'social')).join('')}
</div></section>` : ''}
<p class="muted small">${esc(LS2.note)}</p>`;
      write(`${lang}/links/index.html`, layout({
        lang, title: `${LS2.title} · ${BRAND}`, desc: LS2.lead.slice(0, 155),
        canonical: P(`/${lang}/links/`), altFor: (l) => P(`/${l}/links/`), active: 'links', body,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: LS2.title, inLanguage: lang, url: SITE + P(`/${lang}/links/`) }],
      }));
    }

    // COURSES — extra income next to the ads, halal subjects only.
    if (COURSE_LANGS.includes(lang)) {
      const CS = COURSE_STR[lang];
      const priceJson = JSON.stringify({
        tiers: Object.fromEntries(Object.entries(TIERS).map(([id, t2]) => [id, t2.usd])),
        tierOf: Object.fromEntries(Object.entries(TIERS).flatMap(([id, t2]) => t2.countries.map((c) => [c, id]))),
        defaultTier: DEFAULT_TIER,
        paypal: (CHECKOUT.enabled ? (CHECKOUT.paypal || '') : ''),
        paypalMe: (CHECKOUT.enabled ? (CHECKOUT.paypalMe || '') : ''),
        payhip: (COURSE_CFG.payhip || {}),
        returnUrl: `${SITE}${P(`/${lang}/courses/`)}`,
        itemPrefix: (lang === 'ar' ? 'دورة: ' : 'Course: '),
      });
      const CC_NAMES = {
        ar: { MA: 'المغرب', DZ: 'الجزائر', TN: 'تونس', EG: 'مصر', JO: 'الأردن', SA: 'السعودية', AE: 'الإمارات', QA: 'قطر', KW: 'الكويت', IN: 'الهند', PK: 'باكستان', NG: 'نيجيريا', KE: 'كينيا', ID: 'إندونيسيا', PH: 'الفلبين', TR: 'تركيا', BR: 'البرازيل', MX: 'المكسيك', US: 'الولايات المتحدة', CA: 'كندا', GB: 'المملكة المتحدة', EU: 'أوروبا' },
        en: { MA: 'Morocco', DZ: 'Algeria', TN: 'Tunisia', EG: 'Egypt', JO: 'Jordan', SA: 'Saudi Arabia', AE: 'UAE', QA: 'Qatar', KW: 'Kuwait', IN: 'India', PK: 'Pakistan', NG: 'Nigeria', KE: 'Kenya', ID: 'Indonesia', PH: 'Philippines', TR: 'Türkiye', BR: 'Brazil', MX: 'Mexico', US: 'United States', CA: 'Canada', GB: 'United Kingdom', EU: 'Europe' },
      };
      const ccNames = CC_NAMES[lang] || CC_NAMES.en;
      const ALL_CC = Object.values(TIERS).flatMap((t2) => t2.countries).filter((c) => c !== 'EU');
      const countryOptions = ALL_CC.map((c) => `<option value="${c}">${esc(ccNames[c] || c)}</option>`).join('');
      const priceBlock = (slug, factor, titleForBuy) => `<div class="course-price">
  <p class="price" data-price data-slug="${esc(slug)}">${FALLBACK_PRICE.amount} ${FALLBACK_PRICE.currency}</p>
  <label class="muted small" for="price-country">${esc(CS.priceNote)}</label>
  <select id="price-country" class="cc-select">${countryOptions}</select>
  ${CHECKOUT_ON
    ? `<a class="btn buy" id="buy-btn" href="#" hidden rel="noopener" data-title="${esc(titleForBuy)}">${esc(CS.buy)}</a>
  <noscript><p class="muted small">${esc(CS.buyNoJs)}</p></noscript>
  <p class="muted small">${esc(CS.afterPay)}</p>`
    : `<p class="muted small">${esc(CS.soon)}</p>`}
</div>`;
      const card = (c) => {
        const p = coursePrice(c.slug, lang === 'ar' ? 'MA' : 'US');
        return `<a class="course-card" href="${P(`/${lang}/courses/${c.slug}/`)}">
  <h3>${esc(c.title[lang])}</h3>
  <p class="muted small">${esc(c.summary[lang])}</p>
  <p class="small">${c.lessons[lang].length} ${esc(CS.lessons)} · ${c.hours} ${esc(CS.hours)} · ${esc(c.level[lang])}</p>
</a>`;
      };
      const idxBody = `<section class="hero"><h1>${esc(CS.h1)}</h1>
<p class="muted">${esc(CS.lead)}</p></section>
${adSlot(lang, 'top')}
<section class="block"><div class="course-grid">${COURSES.map(card).join('')}</div></section>
<section class="block"><p class="muted small">${esc(CS.market)}: ${(COURSE_CFG.marketplaces || []).map((m) => `<a href="${esc(m.url)}" rel="noopener nofollow" target="_blank">${esc(m.name)}</a>`).join(', ')}</p>
<p class="muted small">${esc(CS.checked)}: ${esc(COURSE_CFG.pricesChecked || '')}</p></section>
${adSlot(lang, 'mid')}
<script type="application/json" id="price-table">${priceJson}</script>
<script src="${BASE}/assets/courses.js" defer></script>`;
      write(`${lang}/courses/index.html`, layout({
        lang, title: `${CS.h1} · ${BRAND}`, desc: CS.lead.slice(0, 155),
        canonical: P(`/${lang}/courses/`), altFor: (l) => (COURSE_LANGS.includes(l) ? P(`/${l}/courses/`) : u.home(l)), altCodes: COURSE_LANGS,
        active: 'courses', body: idxBody,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: CS.h1, inLanguage: lang, url: SITE + P(`/${lang}/courses/`) }],
      }));

      for (const c of COURSES) {
        const body = `<section class="hero"><h1>${esc(c.title[lang])}</h1>
<p class="muted">${esc(c.summary[lang])}</p>
<p class="small">${c.lessons[lang].length} ${esc(CS.lessons)} · ${c.hours} ${esc(CS.hours)} · ${esc(CS.level)}: ${esc(c.level[lang])}</p></section>
${adSlot(lang, 'top')}
<section class="block"><h2>${esc(CS.curriculum)}</h2>
<ol class="lessons">${c.lessons[lang].map((l2) => `<li>${esc(l2)}</li>`).join('')}</ol></section>
<section class="block"><h2>${esc(CS.includes)}</h2>
<ul>${CS.includesList.map((i) => `<li>${esc(i)}</li>`).join('')}</ul>
${priceBlock(c.slug, 1, c.title[lang])}
<p class="muted small">${esc(CS.market)}: ${(COURSE_CFG.marketplaces || []).map((m) => `<a href="${esc(m.url)}" rel="noopener nofollow" target="_blank">${esc(m.name)}</a>`).join(', ')}</p></section>
<p><a class="more" href="${P(`/${lang}/courses/`)}">← ${esc(CS.allCourses)}</a></p>
<script type="application/json" id="price-table">${priceJson}</script>
<script src="${BASE}/assets/courses.js" defer></script>`;
        write(`${lang}/courses/${c.slug}/index.html`, layout({
          lang, title: `${c.title[lang]} · ${BRAND}`, desc: c.summary[lang].slice(0, 155),
          canonical: P(`/${lang}/courses/${c.slug}/`),
          altFor: (l) => (COURSE_LANGS.includes(l) ? P(`/${l}/courses/${c.slug}/`) : u.home(l)), altCodes: COURSE_LANGS,
          active: 'courses', body,
          jsonld: [{
            '@context': 'https://schema.org', '@type': 'Course', name: c.title[lang], description: c.summary[lang],
            inLanguage: lang, url: SITE + P(`/${lang}/courses/${c.slug}/`),
            provider: { '@type': 'Organization', name: BRAND, url: SITE + P(`/${lang}/`) },
            offers: { '@type': 'Offer', priceCurrency: 'USD', price: coursePrice(c.slug, lang === 'ar' ? 'MA' : 'US').amount, availability: 'https://schema.org/InStock', url: SITE + P(`/${lang}/courses/${c.slug}/`) },
          }],
        }));
      }
    }

    // SPORTS HUB, SPORT SECTIONS, COMPETITION PAGES
    const sportRow = (e) => {
      const hs = e.home.score ?? '', as = e.away.score ?? '';
      const done = e.state === 'post' || e.completed;
      const live = e.state === 'in';
      const score = (done || live) && hs !== '' && as !== '' ? `${hs} - ${as}` : (live ? (e.detail || '') : '');
      return `<div class="mrow${live ? ' live' : ''}">
  <span class="mtime" data-role="status">${esc(live ? (e.detail || '') : fmtTime(e.date))}</span>
  <span class="mteams"><span class="mleague">${esc(e.leagueTitle || '')}</span>
    <span class="t">${esc(tn(lang, e.home.name))}</span>
    <span class="t">${esc(tn(lang, e.away.name))}</span></span>
  <span class="mscore"><b>${esc(score)}</b></span>
</div>`;
    };
    const sportCount = (sp) => {
      if (sp.football) return byDay[isoDay(new Date())] ? byDay[isoDay(new Date())].length : 0;
      return Object.values(otherSports[sp.id] || {}).reduce((n, d) => n + Object.values(d).reduce((m, arr) => m + arr.length, 0), 0);
    };
    const hubBody = `<section class="hero"><h1>${esc(t(lang, 'sports'))}</h1>
<p class="muted">${esc(lang === 'ar' ? 'كل رياضة في قسمها: النتائج، المواعيد، البطولات والأخبار.' : 'Every sport in its own section: results, fixtures, competitions and news.')}</p></section>
${adSlot(lang, 'top')}
<section class="block"><ul class="leagues">${SPORTS.filter((sp) => sp.football || sp.path).map((sp) => `<li><a href="${u.sport(lang, sp.id)}"><b>${esc(sportName(lang, sp.id))}</b></a> <span class="muted small">— ${sportCount(sp)} ${esc(lang === 'ar' ? 'مباراة في البيانات' : 'events in the feed')}</span></li>`).join('')}</ul></section>
${(() => {
  const gen = newsFor(lang, news.filter((n) => n.sport === 'general'));
  if (!gen.length) return '';
  return `<section class="block"><h2>${esc(lang === 'ar' ? 'أخبار الرياضة' : 'Sport news')}</h2><div class="news">${newsList(lang, gen, 12)}</div></section>`;
})()}`;
    write(`${lang}/sports/index.html`, layout({
      lang, title: `${t(lang, 'sports')} · ${BRAND}`, desc: (lang === 'ar' ? 'كل الرياضات في مكان واحد: كرة القدم، السلة، التنس، السيارات، القتالية والمزيد.' : 'Every sport in one place: football, basketball, tennis, motorsport, combat sports and more.').slice(0, 155),
      canonical: u.sports(lang), altFor: (l) => u.sports(l), active: 'sports', body: hubBody,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t(lang, 'sports'), inLanguage: lang, url: SITE + u.sports(lang) }],
    }));

    // A section only exists where there is data behind it: an empty section tells a
    // visitor the site is dead, which is worse than no link at all.
    for (const sp of SPORTS.filter((x) => x.football || x.path)) {
      const compsHtml = sp.football
        ? LEAGUES.map((L2) => `<li><a href="${u.league(lang, L2.slug)}">${esc(leagueName(lang, L2.slug, L2.en))}</a></li>`).join('')
        : sp.comps.map((c) => `<li><a href="${u.sportComp(lang, sp.id, c.slug)}">${esc(compName(lang, sp.id, c.slug))}</a></li>`).join('');
      const todayEvents = sp.football
        ? (byDay[isoDay(new Date())] || [])
        : Object.values(otherSports[sp.id] || {}).flatMap((d) => d[isoDay(new Date())] || []);
      const body = `<section class="hero"><h1>${esc(sportName(lang, sp.id))}</h1>
<p class="muted">${esc(lang === 'ar' ? 'النتائج والمواعيد والبطولات' : 'Results, fixtures and competitions')}</p></section>
${adSlot(lang, 'top')}
<section class="block"><div class="blockhead"><h2>${esc(lang === 'ar' ? 'اليوم' : 'Today')}</h2></div>
${todayEvents.length ? todayEvents.slice(0, 30).map(sportRow).join('') : `<p class="muted">${esc(t(lang, 'noMatches'))}</p>`}</section>
${adSlot(lang, 'mid')}
<section class="block"><h2>${esc(t(lang, 'leagues'))}</h2><ul class="leagues">${compsHtml || `<li class="muted">${esc(lang === 'ar' ? 'لا توجد بطولات مربوطة بعد.' : 'No competitions wired yet.')}</li>`}</ul></section>
${(() => {
  const items = newsFor(lang, news.filter((n) => n.sport === sp.id));
  if (!items.length) return '';
  if (!hasNews(lang) || !items.length) return '';
  return `<section class="block"><div class="blockhead"><h2>${esc(lang === 'ar' ? 'أخبار' : 'News')}</h2><a class="more" href="${u.news(lang)}">${esc(t(lang, 'readMore'))} →</a></div><div class="news">${newsList(lang, items, 12)}</div></section>`;
})()}`;
      write(`${lang}/${sp.id}/index.html`, layout({
        lang, title: `${sportName(lang, sp.id)} — ${lang === 'ar' ? 'النتائج والمواعيد والبطولات' : 'results, fixtures and competitions'} · ${BRAND}`,
        desc: (lang === 'ar' ? `${sportName(lang, sp.id)}: النتائج المباشرة، المواعيد، البطولات والأخبار.` : `${sportName(lang, sp.id)}: live scores, fixtures, competitions and news.`).slice(0, 155),
        canonical: u.sport(lang, sp.id), altFor: (l) => u.sport(l, sp.id), active: 'sports', body,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: sportName(lang, sp.id), inLanguage: lang, url: SITE + u.sport(lang, sp.id) }],
      }));
      for (const c of sp.comps) {
        const days = otherSports[sp.id]?.[c.slug] || {};
        const all = Object.values(days).flat();
        const cBody = `<section class="hero"><h1>${esc(compName(lang, sp.id, c.slug))}</h1>
<p class="muted"><a href="${u.sport(lang, sp.id)}">${esc(sportName(lang, sp.id))}</a></p></section>
${adSlot(lang, 'top')}
<section class="block"><h2>${esc(t(lang, 'fixtures'))} & ${esc(t(lang, 'results'))}</h2>
${all.length ? all.slice(0, 40).map(sportRow).join('') : `<p class="muted">${esc(t(lang, 'noMatches'))}</p>`}</section>`;
        write(`${lang}/${sp.id}/${c.slug}/index.html`, layout({
          lang, title: `${compName(lang, sp.id, c.slug)} — ${lang === 'ar' ? 'النتائج والمواعيد' : 'results and fixtures'} · ${BRAND}`,
          desc: (lang === 'ar' ? `${compName(lang, sp.id, c.slug)}: النتائج والمواعيد بتوقيت المغرب.` : `${compName(lang, sp.id, c.slug)}: results and fixtures in Morocco time.`).slice(0, 155),
          canonical: u.sportComp(lang, sp.id, c.slug), altFor: (l) => u.sportComp(l, sp.id, c.slug), active: 'sports', body: cBody,
        }));
      }
    }

    // TEAMS INDEX — every team page gets a plain link from here
    if (TEAM_LANGS.has(lang)) {
      const list = TEAMS.filter((t2) => t2.wiki?.[lang]?.extract)
        .map((t2) => ({ slug: t2.slug, name: (t2.wiki[lang].title || tn(lang, t2.name)) }))
        .sort((a, b) => a.name.localeCompare(b.name, lang));
      const groups = new Map();
      for (const it of list) {
        const k = it.name.replace(/^(ال|Al-|Al |FC |AFC )/i, '').trim().charAt(0) || '#';
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(it);
      }
      const idxBody = `<section class="hero"><h1>${esc(lang === 'ar' ? 'كل الأندية والمنتخبات' : 'All clubs and national teams')}</h1>
<p class="muted">${esc(lang === 'ar' ? `${list.length} فريقاً بصفحة خاصة: المباريات، النتائج، الترتيب والأخبار.` : `${list.length} teams with their own page: fixtures, results, table and news.`)}</p></section>
${adSlot(lang, 'top')}
${[...groups.entries()].map(([letter, items]) => `<section class="block"><h2>${esc(letter)}</h2><ul class="leagues">${items.map((it) => `<li><a href="${u.team(lang, it.slug)}">${esc(it.name)}</a></li>`).join('')}</ul></section>`).join('')}`;
      write(`${lang}/teams/index.html`, layout({
        lang, title: `${lang === 'ar' ? 'كل الأندية والمنتخبات' : 'All clubs and national teams'} · ${BRAND}`,
        desc: (lang === 'ar' ? 'دليل الأندية والمنتخبات: صفحة لكل فريق بالمباريات والنتائج والترتيب والأخبار.' : 'Club and national team directory: a page for every team with fixtures, results, table and news.').slice(0, 155),
        canonical: P(`/${lang}/teams/`), altFor: (l) => P(`/${l}/teams/`), active: 'leagues', body: idxBody,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'Teams', inLanguage: lang, url: SITE + P(`/${lang}/teams/`) }],
      }));
    }

    // ARCHIVE INDEX
    const archAll = Object.values(ARCHIVE.matches)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
    const byDate = new Map();
    for (const f of archAll) {
      const k = (f.date || '').slice(0, 10);
      if (!byDate.has(k)) byDate.set(k, []);
      byDate.get(k).push({
        id: f.id, date: f.date, leagueSlug: f.leagueSlug, leagueTitle: f.leagueTitle,
        home: { name: f.home.name, logo: f.home.logo, score: f.score.h },
        away: { name: f.away.name, logo: f.away.logo, score: f.score.a },
        state: 'post', completed: true, clock: '', venue: f.venue, city: f.city, broadcasts: [], archived: true,
      });
    }
    const archBody = `<section class="hero"><h1>${esc(lang === 'ar' ? 'أرشيف النتائج' : 'Results archive')}</h1>
<p class="muted">${esc(lang === 'ar' ? 'كل مباراة لعبت تبقى هنا بنتيجتها النهائية.' : 'Every match we covered stays here with its final score.')}</p></section>
${[...byDate.entries()].slice(0, 30).map(([day, list]) => `<section class="block">
  <h2>${esc(fmtDate(day + 'T12:00:00Z', lang))}</h2>
  ${matchesByLeague(lang, list)}
</section>`).join('')}
${archAll.length ? '' : `<p class="muted">${esc(lang === 'ar' ? 'الأرشيف يبدأ من اليوم.' : 'The archive starts today.')}</p>`}`;
    write(`${lang}/archive/index.html`, layout({
      lang, title: `${lang === 'ar' ? 'أرشيف النتائج' : 'Results archive'} · ${BRAND}`,
      desc: lang === 'ar' ? 'نتائج نهائية لكل مباراة، محفوظة بشكل دائم.' : 'Final scores for every match we covered, kept permanently.',
      canonical: P(`/${lang}/archive/`), altFor: (l) => P(`/${l}/archive/`), body: archBody,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: lang === 'ar' ? 'أرشيف النتائج' : 'Results archive', inLanguage: lang, url: SITE + P(`/${lang}/archive/`) }],
    }));

    // NEWS: only an edition with news of its own writes these pages
    if (hasNews(lang)) {
    const newsBody = `<section class="hero"><h1>${esc(t(lang, 'latestNews'))}</h1><p class="muted">${esc(t(lang, 'tagline'))}</p></section>
<div data-pinned-slot data-team-base="${BASE}/${lang}/team/" data-label="${esc(t(lang, 'myTeam'))}"></div>
${adSlot(lang, 'top')}
${transferLangs.includes(lang) ? `<p class="muted" style="margin:0 0 14px"><a class="btn" href="${P(`/${lang}/transfers/`)}">${esc(lang === 'ar' ? 'تيكر الانتقالات — كل صفقة بوقتها' : 'Transfer ticker — every deal in time order')} →</a></p>` : ''}
<section class="block">${feed.length ? `<div class="news">${newsList(lang, feed, 200)}</div>${feed.length > 200 ? `<p class="muted" style="margin:14px 0"><a href="${P(`/${lang}/news/page/2/`)}">${esc(lang === 'ar' ? 'أخبار أقدم' : 'Older stories')} →</a></p>` : ''}` : `<p class="muted">${esc(NO_NEWS[lang] || NO_NEWS.fr)}</p>`}</section>`;
    write(`${lang}/news/index.html`, layout({
      lang, title: `${t(lang, 'latestNews')} · ${BRAND}`, desc: t(lang, 'tagline'),
      canonical: u.news(lang), altFor: (l) => (hasNews(l) ? u.news(l) : u.home(l)), altCodes: NEWS_CODES(), active: 'news', body: newsBody,
      jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: t(lang, 'latestNews'), inLanguage: lang, url: SITE + u.news(lang) }],
    }));
    // A story leaves the front of the news hub within hours of being published, and a
    // page Google cannot reach through a link is a page it has to guess about. The hub
    // is paged, each page links to the next, and every story stays one or two clicks
    // from a page that is already in the index.
    const NEWS_PAGE_SIZE = 200;
    const newsPageCount = Math.min(20, Math.ceil(feed.length / NEWS_PAGE_SIZE));
    for (let pg = 2; pg <= newsPageCount; pg++) {
      const slice = feed.slice((pg - 1) * NEWS_PAGE_SIZE, pg * NEWS_PAGE_SIZE);
      if (!slice.length) break;
      const prevHref = pg === 2 ? u.news(lang) : P(`/${lang}/news/page/${pg - 1}/`);
      const nav = `<p class="muted" style="margin:14px 0"><a href="${prevHref}">← ${esc(lang === 'ar' ? 'الأحدث' : 'Newer')}</a>${pg < newsPageCount ? ` · <a href="${P(`/${lang}/news/page/${pg + 1}/`)}">${esc(lang === 'ar' ? 'أقدم' : 'Older')} →</a>` : ''}</p>`;
      const body = `<section class="hero"><h1>${esc(t(lang, 'latestNews'))} — ${pg}</h1><p class="muted">${esc(t(lang, 'tagline'))}</p></section>
${adSlot(lang, 'top')}
<section class="block">${nav}<div class="news">${newsList(lang, slice, NEWS_PAGE_SIZE)}</div>${nav}</section>`;
      write(`${lang}/news/page/${pg}/index.html`, layout({
        lang, title: `${t(lang, 'latestNews')} — ${pg} · ${BRAND}`, desc: t(lang, 'tagline'),
        canonical: P(`/${lang}/news/page/${pg}/`), altFor: (l) => (hasNews(l) ? P(`/${l}/news/page/${pg}/`) : u.home(l)), altCodes: NEWS_CODES(), active: 'news', body,
      }));
    }

    // TRANSFERS: the section the window fills. Same items, filtered to the transfer
    // stories, with their status labels carried through.
    if (transferLangs.includes(lang)) {
      const trItems = feed.filter((n) => (lang === 'ar' ? isTransferAr(n.title || '') : n.kind === 'transfer'));
      const trBody = `<section class="hero"><h1>${esc(lang === 'ar' ? 'الانتقالات' : 'Transfers')}</h1>
<p class="muted">${esc(lang === 'ar' ? 'كل صفقة كما نشرها مصدرها، وحالتها: منجزة أو متفق عليها أو شائعة.' : 'Every deal as its source reported it, with its status: done, agreed or rumour.')}</p></section>
${adSlot(lang, 'top')}
<section class="block">${trItems.length ? `<div class="news">${newsList(lang, trItems, 120)}</div>` : `<p class="muted">${esc(lang === 'ar' ? 'لا توجد صفقات منشورة الآن. ننشرها عندما يعلنها المصدر.' : 'No transfer stories published right now. We publish them when a source reports them.')}</p>`}</section>`;
      const trPage = (canonicalPath) => layout({
        lang, title: `${lang === 'ar' ? 'الانتقالات' : 'Transfers'} · ${BRAND}`,
        desc: (lang === 'ar' ? 'انتقالات كرة القدم كما نشرها مصدرها، مع حالة كل صفقة.' : 'Football transfers as their sources reported them, each with its status.').slice(0, 155),
        canonical: P(canonicalPath), altFor: (l) => P(`/${l}${canonicalPath.replace(/^\/[a-z]{2}/, '')}`), altCodes: transferLangs, active: 'news', body: trBody,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: lang === 'ar' ? 'الانتقالات' : 'Transfers', inLanguage: lang, url: SITE + P(canonicalPath) }],
      });
      // The ticker lives at /transfers/. The old /news/transfers/ address keeps
      // answering, with its canonical pointing at the new one, so a link already out
      // there does not break and Google folds the two together.
      write(`${lang}/transfers/index.html`, trPage(`/${lang}/transfers/`));
      write(`${lang}/news/transfers/index.html`, trPage(`/${lang}/transfers/`));
    }

    // PLAYER PAGES: what we hold about the player, and every story of ours that names
    // them. The squad line is labelled with its source so a reader can see where a
    // number or a nationality came from.
    if (PLAYER_PAGES.length) {
      for (const r of PLAYER_PAGES) {
        const pl = r.p;
        const club = TEAM_PAGE_SET.has(pl.team) ? `<a href="${u.team(lang, pl.teamSlug)}">${esc(pl.team)}</a>` : esc(pl.team);
        const facts = [
          [lang === 'ar' ? 'النادي' : 'Club', club],
          [lang === 'ar' ? 'المركز' : 'Position', esc(pl.position || '—')],
          [lang === 'ar' ? 'الرقم' : 'Number', esc(pl.jersey || '—')],
          [lang === 'ar' ? 'الجنسية' : 'Nationality', esc(pl.citizenship || '—')],
          [lang === 'ar' ? 'تاريخ الميلاد' : 'Date of birth', esc(pl.dob || '—')],
        ];
        const plBody = `<section class="hero"><h1>${esc(pl.name)}</h1>
<p class="muted">${esc(pl.team)}${pl.position ? ' · ' + esc(pl.position) : ''}</p></section>
${adSlot(lang, 'top')}
<section class="block"><table class="stand"><tbody>${facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join('')}</tbody></table>
<p class="muted small">${esc(lang === 'ar' ? 'بيانات اللاعب من تشكيلة ESPN' : 'Squad data from the ESPN roster')} · ${esc((PLAYER_DATA.updatedAt || '').slice(0, 10))}</p></section>
<section class="block"><h2>${esc(lang === 'ar' ? 'أخباره عندنا' : 'Our stories about him')}</h2>
<div class="news">${newsList(lang, r.hits.map((n) => ({ ...n, titleTr: n.local ? n.title : (n.tr?.[lang] || n.title) })), 30)}</div></section>`;
        write(`${lang}/player/${r.slug}/index.html`, layout({
          lang,
          title: `${pl.name} — ${esc(pl.team)} · ${BRAND}`,
          desc: (lang === 'ar'
            ? `${pl.name}، ${pl.position || ''} في ${pl.team}: كل أخباره عند ملعب ناو.`
            : `${pl.name}, ${pl.position || ''} at ${pl.team}: every story we carry about him.`).slice(0, 155),
          canonical: P(`/${lang}/player/${r.slug}/`), altFor: (l) => P(`/${l}/player/${r.slug}/`), active: 'news', body: plBody,
          jsonld: [{ '@context': 'https://schema.org', '@type': 'Person', name: pl.name, jobTitle: pl.position || undefined,
            affiliation: { '@type': 'SportsTeam', name: pl.team }, url: SITE + P(`/${lang}/player/${r.slug}/`) }],
        }));
      }
      // An index so the pages are not orphans: every one of them is reachable from here.
      const idx = `<section class="hero"><h1>${esc(lang === 'ar' ? 'اللاعبون' : 'Players')}</h1>
<p class="muted">${esc(lang === 'ar' ? 'كل لاعب عندنا أخبار عليه، مع ناديه ومركزه.' : 'Every player we carry stories about, with his club and position.')}</p></section>
${adSlot(lang, 'top')}
<section class="block"><ul class="leagues">${PLAYER_PAGES.slice().sort((a, b) => a.p.name.localeCompare(b.p.name)).map((r) => `<li><a href="${P(`/${lang}/player/${r.slug}/`)}">${esc(r.p.name)}</a> <span class="muted">${esc(r.p.team)}</span></li>`).join('')}</ul></section>`;
      write(`${lang}/players/index.html`, layout({
        lang, title: `${esc(lang === 'ar' ? 'اللاعبون' : 'Players')} · ${BRAND}`,
        desc: (lang === 'ar' ? 'اللاعبون الذين عندنا أخبار عليهم، مع النادي والمركز.' : 'The players we carry stories about, with club and position.').slice(0, 155),
        canonical: P(`/${lang}/players/`), altFor: (l) => P(`/${l}/players/`), active: 'news', body: idx,
        jsonld: [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: lang === 'ar' ? 'اللاعبون' : 'Players', inLanguage: lang, url: SITE + P(`/${lang}/players/`) }],
      }));
    }

    // AFFILIATE — AliExpress links generated in the Partner Hub (tracking ID "malaabnow",
    // ship to Morocco). A block appears only when the story's own title mentions the thing
    // being sold, so a keeper story offers gloves and a transfer story offers nothing.
    // Never more than three links, and every one is labelled as an affiliate link.
    const AFFILIATE = [
      { url: 'https://s.click.aliexpress.com/e/_caX3HB5e', kw: ['قفازات', 'قفاز', 'goalkeeper gloves', 'gloves', 'gants de gardien', 'guanti da portiere'],
        t: { ar: 'قفازات حارس المرمى (لاتكس 4 مم)', fr: 'Gants de gardien (latex 4 mm)', en: 'Goalkeeper gloves (4 mm latex)' } },
      { url: 'https://s.click.aliexpress.com/e/_casFBiUY', kw: ['أحذية', 'حذاء كرة', 'football boots', 'boots', 'chaussures de foot', 'crampons', 'cleats', 'scarpe da calcio'],
        t: { ar: 'أحذية كرة القدم KELME للعشب الاصطناعي', fr: 'Chaussures de foot KELME (gazon synthétique)', en: 'KELME football boots (artificial grass)' } },
      { url: 'https://s.click.aliexpress.com/e/_cacKwlqC', kw: ['أحذية', 'حذاء كرة', 'football boots', 'boots', 'chaussures de foot', 'crampons', 'cleats', 'scarpe da calcio'],
        t: { ar: 'أحذية كرة القدم FG/TF خفيفة', fr: 'Chaussures de foot FG/TF légères', en: 'Lightweight FG/TF football boots' } },
      { url: 'https://s.click.aliexpress.com/e/_caYme4ti', kw: ['سترات التدريب', 'chasubles', 'training bibs', 'chasuble'],
        t: { ar: 'سترات التدريب (6 أو 12 قطعة)', fr: "Chasubles d'entraînement (6/12)", en: 'Training bibs (6/12 pack)' } },
      { url: 'https://s.click.aliexpress.com/e/_bRsRvVPS', kw: ['سترات التدريب', 'chasubles', 'training bibs', 'chasuble'],
        t: { ar: 'كرة قدم مقاس 5 للمباريات والتداريب', fr: 'Ballon de foot taille 5 (match et entraînement)', en: 'Size 5 football (match and training)' } },
      { url: 'https://s.click.aliexpress.com/e/_cagd2FEC', kw: ['جوارب', 'chaussettes de foot', 'football socks', 'calzettoni'],
        t: { ar: 'جوارب كرة القدم المانعة للانزلاق', fr: 'Chaussettes de foot antidérapantes', en: 'Anti-slip football socks' } },
    ];
    const affiliateBlock = (lang, title, desc = '') => {
      const norm = (x) => (x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
      // The story's own summary counts as "what the article talks about": a headline
      // rarely names the boots or the gloves, the standfirst often does, and the link
      // still belongs to this story and no other.
      const t0 = `${norm(title)} ${norm(desc)}`;
      // No shop block under a story about someone hurt, ill or dead: the match between the
      // headline and the thing being sold is real, but the timing is not.
      const SOMBRE = ['اصابة', 'إصابة', 'اغماء', 'إغماء', 'وفاة', 'توفي', 'مرض', 'الم', 'ألم', 'مستشفى', 'ازمة', 'أزمة',
        'injury', 'injured', 'ill', 'illness', 'hospital', 'died', 'death', 'dies', 'blessure', 'blesse', 'maladie', 'deces', 'deces', 'hopital'];
      if (SOMBRE.some((w) => t0.includes(norm(w)))) return '';
      const hits = AFFILIATE.filter((a) => a.kw.some((k) => t0.includes(norm(k)))).slice(0, 3);
      if (!hits.length) return '';
      const head = ({ ar: 'تجهيز الكرة', fr: 'Équipement de foot', en: 'Football kit' })[lang] || 'Football kit';
      const note = ({
        ar: 'روابط تابعة: إذا اشتريت عبر هذه الروابط يحصل الموقع على عمولة صغيرة، دون أي زيادة في السعر عندك.',
        fr: "Liens d'affiliation : si vous achetez via ces liens, le site perçoit une petite commission, sans surcoût pour vous.",
        en: 'Affiliate links: if you buy through them, the site earns a small commission at no extra cost to you.',
      })[lang] || 'Affiliate links.';
      // Every affiliate click is counted on our own counter, not left to the network's
      // report, which lands days late and hides which link was pressed. The event name
      // carries the product, so the dashboard answers "which link gets pressed" the
      // same hour it happens.
      const tag = (a) => (a.kw[1] || a.kw[0] || 'item').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
      const items = hits.map((a) => `<li><a href="${escAttr(a.url)}" rel="nofollow sponsored noopener" target="_blank" data-aff="${escAttr(tag(a))}" onclick="try{window.goatcounter&&window.goatcounter.count({path:'aff-'+this.dataset.aff,title:'affiliate click',event:true})}catch(e){}">${esc(a.t[lang] || a.t.en)}</a></li>`).join('');
      return `<section class="block aff"><h2>${esc(head)}</h2><ul class="leagues">${items}</ul><p class="muted small">${esc(note)}</p></section>`;
    };

    // A story in a sport this edition has no section for gets an article page that
    // nothing on the site can link to: golf was the case, 189 such pages sat with zero
    // inbound links. No section, no page.
    const SECTION_SPORTS = new Set(SPORTS_WITH_DATA.map((s2) => s2.id));
    for (const n of feed) {
      const sp0 = n.sport || 'football';
      if (sp0 !== 'football' && sp0 !== 'general' && !SECTION_SPORTS.has(sp0)) continue;
      const title = n.local ? n.title : (n.tr?.[lang] || n.title);
      const artDesc = n.local ? (n.desc || '')
        : (n.trDesc?.[lang] || (lang === 'en' ? (n.desc || '') : `${title} · ${n.source}`));
      const body = `<article class="article">
<nav class="crumbs"><a href="${u.home(lang)}">${esc(t(lang, 'home'))}</a> / <a href="${u.news(lang)}">${esc(t(lang, 'news'))}</a></nav>
<h1>${statusBadge(lang, n)}${esc(title)}</h1>
<p class="muted small">${n.local ? esc(lang === 'ar' ? 'بقلم فريق MalaabNow' : 'By the MalaabNow team') : esc(t(lang, 'source')) + ': <b>' + esc(n.source) + '</b>'} · <time datetime="${esc(n.date)}">${esc(fmtDate(n.date, lang))}</time></p>
${(() => {
  const ni = NEWS_IMAGES[n.id];
  if (!ni) return '';
  const src = ni.images?.[lang] || ni.images?.all || ni.images?.en;
  if (!src) return '';
  const credit = ni.kind === 'photo' && ni.credit
    ? `<p class="muted small">${esc(lang === 'ar' ? 'الصورة' : 'Photo')}: <a href="${esc(ni.creditUrl)}" rel="nofollow noopener" target="_blank">${esc(ni.credit)}</a></p>`
    : '';
  return `<img class="hero" src="${BASE}${src}" alt="${esc(title)}" width="1200" height="630" fetchpriority="high">${credit}`;
})()}
${adSlot(lang, 'top')}
<p class="lead">${esc(artDesc)}</p>
${n.local ? (n.body || []).map((p2) => `<p>${esc(p2)}</p>`).join('') + (n.matchId && MATCH_PAGE_IDS.has(String(n.matchId)) ? `<p><a class="src" href="${u.match(lang, n.matchId)}">${esc(t(lang, 'viewMatch'))} →</a></p>` : '') : `<p><a class="src" href="${esc(n.link)}" rel="nofollow noopener" target="_blank">${esc(t(lang, 'readAtSource'))} ${esc(n.source)} →</a></p>`}
${adSlot(lang, 'mid')}
${(() => {
  const hits = TEAMS.filter((t2) => t2.wiki?.[lang]?.extract && (title.includes(t2.name) || title.includes(tn(lang, t2.name)))).slice(0, 4);
  return hits.length ? `<section class="block"><h2>${esc(t(lang, 'teamsInNews'))}</h2><ul class="leagues">${hits.map((t2) => `<li><a href="${u.team(lang, t2.slug)}">${esc(t2.wiki[lang].title || tn(lang, t2.name))}</a></li>`).join('')}</ul></section>` : '';
})()}
${(() => {
  const hits = PLAYER_PAGES.filter((r) => wordRe(deaccent(r.p.name)).test(deaccent(title))).slice(0, 6);
  return hits.length ? `<section class="block"><h2>${esc(lang === 'ar' ? 'اللاعبون في الخبر' : 'Players in this story')}</h2><ul class="leagues">${hits.map((r) => `<li><a href="${P(`/${lang}/player/${r.slug}/`)}">${esc(r.p.name)}</a></li>`).join('')}</ul></section>` : '';
})()}
${affiliateBlock(lang, title, n.desc)}
${(() => {
  const rel = feed.filter((x) => x.id !== n.id).map((x) => {
    const xTitle = x.tr?.[lang] || x.title;
    let sc = 0;
    for (const t3 of TEAMS) {
      const nm = tn(lang, t3.name);
      if (nm && title.includes(nm) && (xTitle.includes(nm) || x.title.includes(t3.name))) sc += 2;
    }
    return { x, xTitle, sc };
  }).sort((a, b) => b.sc - a.sc || new Date(b.x.date) - new Date(a.x.date));
  // Two contextual links and two of the newest stories: the contextual pair serves the
  // reader, the newest pair means every fresh article is linked from older ones the
  // moment it publishes, which is the internal path a crawler follows.
  const contextual = rel.filter((r) => r.sc > 0).slice(0, 2);
  const fresh = feed.filter((x) => x.id !== n.id && (x.sport || 'football') === 'football')
    .sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);
  const picked = [];
  const seen = new Set([n.id]);
  for (const r of [...contextual, ...fresh.map((x) => ({ x, xTitle: x.tr?.[lang] || x.title }))]) {
    if (seen.has(r.x.id) || picked.length >= 4) continue;
    seen.add(r.x.id); picked.push(r);
  }
  if (!picked.length) return '';
  return `<section class="block"><h2>${esc(lang === 'ar' ? 'أخبار ذات صلة' : 'Related news')}</h2><ul class="leagues">${picked.map((r) => `<li><a href="${u.article(lang, r.x.id)}">${esc(r.xTitle)}</a></li>`).join('')}</ul><p class="muted small"><a href="${u.news(lang)}">${esc(lang === 'ar' ? 'كل الأخبار' : 'All news')} →</a></p></section>`;
})()}
<p class="muted small">${esc(t(lang, 'legalNote'))}</p>
</article>`;
      write(`${lang}/news/${n.id}/index.html`, layout({
        lang, title: `${title} · ${BRAND}`, desc: (artDesc || title).slice(0, 155),
        canonical: u.article(lang, n.id), altFor: (l) => (hasNews(l) ? u.article(l, n.id) : u.home(l)), altCodes: NEWS_CODES(), active: 'news', body,
        ogImage: (() => { const ni = NEWS_IMAGES[n.id]; const src = ni && (ni.images?.[lang] || ni.images?.all || ni.images?.en); return src || '/assets/og.png'; })(),
        extraHead: `<meta property="og:type" content="article">`,
        jsonld: [n.local
          ? { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: title, datePublished: n.date,
              inLanguage: lang, url: SITE + u.article(lang, n.id),
              author: { '@type': 'Organization', name: BRAND },
              publisher: { '@type': 'Organization', name: BRAND } }
          : { '@context': 'https://schema.org', '@type': 'NewsArticle', headline: title, datePublished: n.date,
              inLanguage: lang, url: SITE + u.article(lang, n.id), image: SITE + '/assets/og.png',
              description: artDesc || undefined,
              publisher: { '@type': 'Organization', name: BRAND, logo: { '@type': 'ImageObject', url: SITE + '/assets/og.png' } }, isBasedOn: n.link }],
      }), n.date);
    }
    }

    // ABOUT
    const aboutBody = `<section class="hero"><h1>${esc(t(lang, 'about'))}</h1></section>
<section class="block prose">
<p>${esc(t(lang, 'tagline'))}</p>
<p>${esc(t(lang, 'legalNote'))}</p>
<p>${esc(t(lang, 'dataSources'))}: ESPN (scores, fixtures, line-ups, standings, broadcast listings) · BBC Sport, The Guardian, Sky Sports, ESPN, Marca, Sport360 (news headlines, linked to the source).</p>
<p>${esc(t(lang, 'whereWatchNote'))}</p>
</section>`;
    write(`${lang}/about/index.html`, layout({
      lang, title: `${t(lang, 'about')} · ${BRAND}`, desc: t(lang, 'legalNote'),
      canonical: u.about(lang), altFor: (l) => u.about(l), body: aboutBody,
    }));

    // ADVERTISE — the page that lets a visitor become a paying advertiser without
    // anyone chasing anyone. Arabic and French first (the advertisers we can reach
    // from Morocco), English too. Prices are the owner's own: 300 MAD a month for a
    // banner, 500 MAD for a sponsored article. No discount is offered on this page;
    // a free extra week is.
    if (['ar', 'fr', 'en'].includes(lang)) {
      const ADV_EMAIL = 'ayoubtest07@gmail.com';
      const A = {
        ar: {
          title: 'أعلن معنا',
          h1: 'أعلن على MalaabNow',
          lead: 'موقع كرة قدم كيتحدث كل شي دقائق، بثماني لغات. إعلانك كيوصل لناس كيتابعو الكورة كل نهار.',
          desc: 'أعلن على MalaabNow: بانير بـ300 درهم فالشهر، ولا مقال ممول بـ500 درهم، على موقع كرة قدم كيتحدث كل دقائق بثماني لغات.',
          whatH: 'شنو هو MalaabNow',
          what: 'نتائج مباشرة، مواعيد المباريات، الترتيب، وآخر الأخبار ديال الدوريات المغربية والعربية والأوروبية. الموقع كيتبنى من جديد كل شي دقائق، وكينشر أكثر من ألف صفحة كتتجدد فاليوم، بثماني لغات: العربية، الفرنسية، الإنجليزية، الإسبانية، البرتغالية، الألمانية، الإيطالية والتركية.',
          whoH: 'شكون كيزور الموقع',
          who: 'جمهور كرة القدم: مغاربة، وعرب، وأوروبيين كيتابعو الدوريات الكبرى، كيجيو للموقع باش يشوفو النتيجة ولا المواعيد ولا الخبر.',
          numbers: 'الأرقام الحقيقية ديال الزوار كنعطيهم ليك قبل ما تخلص: عدد الزيارات والمشاهدات من GoatCounter، بلا تقديرات وبلا مبالغة. الموقع جديد، وهادشي هو اللي كيخلي الثمن رخيص دابا.',
          offersH: 'العروض',
          offers: [
            'بانير 728×90 أو 300×250، فكل صفحات الموقع، لمدة شهر: 300 درهم.',
            'مقال ممول: كيتكتب بالعربية، كيتنشر فقسم الأخبار، كيتفهرس فغوغل، وكيبقى منشور، مع رابط لموقعك: 500 درهم.',
          ],
          getsH: 'شنو كتاخد',
          gets: [
            'الظهور فكل صفحات الموقع، ماشي غير فصفحة وحدة.',
            'البانير كنجهزوه بالمقاس ديالك، وإلا عندك تصميم كتحطو.',
            'المقال الممول كيتكتب من عندنا بالعربية، وكتصادق عليه قبل النشر.',
            'تقرير شهري: عدد الظهورات والنقرات.',
            'بلا مصاريف تنصيب، وبلا التزام: شهر واحد وكافي.',
          ],
          howH: 'كيفاش كتخلص',
          how: [
            'كتصيفط إيميل بالعرض اللي بغيتي.',
            'كنتفقو على التاريخ والتصميم.',
            'الإعلان كيطلع فـ24 ساعة.',
            'كتخلص بعد ما تشوفو خدام: تحويل بنكي ولا كاش.',
          ],
          notH: 'شنو ما كنقبلوش',
          not: 'ما كنقبلوش إعلانات القمار والرهان، الكحول، المحتوى للكبار، ولا أي بث مقرصن. هاد القاعدة ثابتة وما كتناقش.',
          faqH: 'أسئلة',
          faq: [
            ['شحال من زائر عندكم؟', 'الأرقام كنسلموها قبل الاتفاق، من GoatCounter. ما كنعطيوش أرقام بالكذب.'],
            ['واش نقدر نبدل البانير؟', 'مرة فالشهر، بلا فلوس.'],
            ['شحال كيبقى المقال؟', 'كيبقى منشور، وممكن نحدثوه من بعد.'],
            ['واش خاصني نعرف التصميم؟', 'لا، كنجهزوه.'],
          ],
          cta: 'صيفط إيميل',
          subject: 'إعلان على MalaabNow',
          reply: 'كنجاوبو فـ24 ساعة، من الاثنين للسبت.',
        },
        fr: {
          title: 'Publicité',
          h1: 'Faites-vous connaître sur MalaabNow',
          lead: 'Un site de football remis à jour toutes les quelques minutes, en huit langues. Votre annonce touche des gens qui suivent le foot chaque jour.',
          desc: 'Publicité sur MalaabNow : une bannière à 300 DH par mois, ou un article sponsorisé à 500 DH, sur un site de football actualisé en continu en huit langues.',
          whatH: 'Ce qu’est MalaabNow',
          what: 'Scores en direct, calendrier des matchs, classements et dernières nouvelles des championnats marocains, arabes et européens. Le site est reconstruit toutes les quelques minutes et publie plus de mille pages remises à jour chaque jour, en huit langues : arabe, français, anglais, espagnol, portugais, allemand, italien et turc.',
          whoH: 'Qui visite le site',
          who: 'Le public du football : des Marocains, des lecteurs du monde arabe et des Européens qui suivent les grands championnats, et qui viennent voir un score, un horaire ou une nouvelle.',
          numbers: 'Les chiffres réels de visites, je vous les donne avant tout paiement : visites et pages vues depuis GoatCounter, sans estimation et sans exagération. Le site est jeune, et c’est ce qui rend le tarif bas aujourd’hui.',
          offersH: 'Les offres',
          offers: [
            'Bannière 728×90 ou 300×250, sur toutes les pages du site, pendant un mois : 300 DH.',
            'Article sponsorisé : rédigé en arabe, publié dans la rubrique actualités, indexé par Google et laissé en ligne, avec un lien vers votre site : 500 DH.',
          ],
          getsH: 'Ce que vous obtenez',
          gets: [
            'La présence sur toutes les pages du site, pas sur une seule.',
            'La bannière est préparée à votre format, ou j’installe votre propre visuel.',
            'L’article est écrit par nous en arabe, et vous le validez avant publication.',
            'Un rapport mensuel : impressions et clics.',
            'Aucun frais d’installation, aucun engagement : un mois suffit.',
          ],
          howH: 'Comment on procède',
          how: [
            'Vous envoyez un e-mail avec l’offre choisie.',
            'On fixe la date et le visuel.',
            'L’annonce est en ligne sous 24 heures.',
            'Vous payez une fois que vous l’avez vue en ligne : virement bancaire ou espèces.',
          ],
          notH: 'Ce que nous refusons',
          not: 'Nous n’acceptons pas les annonces de paris et de jeux d’argent, d’alcool, de contenu pour adultes, ni aucun flux de diffusion piraté. Cette règle est ferme.',
          faqH: 'Questions',
          faq: [
            ['Combien de visiteurs avez-vous ?', 'Les chiffres sont donnés avant l’accord, depuis GoatCounter. Nous n’annonçons pas de chiffres inventés.'],
            ['Puis-je changer la bannière ?', 'Une fois par mois, sans frais.'],
            ['Combien de temps reste l’article ?', 'Il reste en ligne, et peut être mis à jour plus tard.'],
            ['Dois-je fournir un visuel ?', 'Non, nous le préparons.'],
          ],
          cta: 'Envoyer un e-mail',
          subject: 'Publicité sur MalaabNow',
          reply: 'Nous répondons sous 24 heures, du lundi au samedi.',
        },
        en: {
          title: 'Advertise',
          h1: 'Advertise on MalaabNow',
          lead: 'A football site rebuilt every few minutes, in eight languages. Your ad reaches people who follow football every day.',
          desc: 'Advertise on MalaabNow: a banner for 300 MAD a month, or a sponsored article for 500 MAD, on a football site updated continuously in eight languages.',
          whatH: 'What MalaabNow is',
          what: 'Live scores, fixtures, tables and the latest news from Moroccan, Arab and European leagues. The site is rebuilt every few minutes and publishes more than a thousand refreshed pages a day, in eight languages: Arabic, French, English, Spanish, Portuguese, German, Italian and Turkish.',
          whoH: 'Who visits',
          who: 'Football readers: Moroccans, readers across the Arab world and Europeans who follow the big leagues, coming to check a score, a kick-off time or a story.',
          numbers: 'The real visitor numbers are given to you before any payment: visits and page views from GoatCounter, with no estimates and no inflation. The site is young, and that is what keeps the price low today.',
          offersH: 'The offers',
          offers: [
            'Banner 728×90 or 300×250, across every page of the site, for one month: 300 MAD.',
            'Sponsored article: written in Arabic, published in the news section, indexed by Google and left online, with a link to your site: 500 MAD.',
          ],
          getsH: 'What you get',
          gets: [
            'Placement across every page of the site, not one page.',
            'The banner is prepared in your size, or I install your own artwork.',
            'The article is written by us in Arabic, and you approve it before it goes live.',
            'A monthly report: impressions and clicks.',
            'No setup fee and no commitment: one month is enough.',
          ],
          howH: 'How it works',
          how: [
            'You send an email with the offer you want.',
            'We agree the date and the artwork.',
            'The ad is live within 24 hours.',
            'You pay once you have seen it live: bank transfer or cash.',
          ],
          notH: 'What we refuse',
          not: 'We do not accept betting and gambling ads, alcohol, adult content, or any pirated stream. That rule is fixed.',
          faqH: 'Questions',
          faq: [
            ['How many visitors do you have?', 'The numbers are given before we agree, from GoatCounter. We do not quote invented figures.'],
            ['Can I change the banner?', 'Once a month, at no cost.'],
            ['How long does the article stay?', 'It stays online, and can be updated later.'],
            ['Do I need to supply artwork?', 'No, we prepare it.'],
          ],
          cta: 'Send an email',
          subject: 'Advertising on MalaabNow',
          reply: 'We answer within 24 hours, Monday to Saturday.',
        },
      }[lang];
      const advBody = `<section class="hero"><h1>${esc(A.h1)}</h1><p class="lead">${esc(A.lead)}</p></section>
<section class="block prose">
<h2>${esc(A.whatH)}</h2>
<p>${esc(A.what)}</p>
<h2>${esc(A.whoH)}</h2>
<p>${esc(A.who)}</p>
<p>${esc(A.numbers)}</p>
<h2>${esc(A.offersH)}</h2>
<ul>${A.offers.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(A.getsH)}</h2>
<ul>${A.gets.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
<h2>${esc(A.howH)}</h2>
<ol>${A.how.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>
<h2>${esc(A.notH)}</h2>
<p>${esc(A.not)}</p>
<h2>${esc(A.faqH)}</h2>
${A.faq.map(([q, a]) => `<p><strong>${esc(q)}</strong><br>${esc(a)}</p>`).join('\n')}
<p style="margin-top:24px"><a class="btn buy" href="mailto:${ADV_EMAIL}?subject=${encodeURIComponent(A.subject)}">${esc(A.cta)}</a></p>
<p class="muted">${esc(A.reply)} · ${ADV_EMAIL}</p>
</section>`;
      write(`${lang}/advertise/index.html`, layout({
        lang, title: `${A.title} · ${BRAND}`, desc: A.desc,
        canonical: u.advertise(lang),
        altFor: (l) => (['ar', 'fr', 'en'].includes(l) ? u.advertise(l) : u.home(l)), altCodes: ['ar', 'fr', 'en'],
        body: advBody,
      }));
    }

    // WORLD CUP 2030 HUB — Arabic and French first, English too. Facts only from
    // named sources, and the page states what is still unconfirmed.
    if (['ar', 'fr', 'en'].includes(lang)) {
      write(`${lang}/world-cup-2030/index.html`, layout({
        lang, title: `${lang === 'ar' ? 'كأس العالم 2030' : lang === 'fr' ? 'Coupe du monde 2030' : 'World Cup 2030'} · ${BRAND}`,
        desc: lang === 'ar'
          ? 'كأس العالم 2030 في المغرب وإسبانيا والبرتغال: المضيفون، التواريخ المؤكدة، ملاعب المغرب الستة، وطريق التأهل، مع مصدر لكل معلومة.'
          : lang === 'fr'
            ? "Coupe du monde 2030 au Maroc, en Espagne et au Portugal : les hôtes, les dates confirmées, les six stades marocains et le chemin de qualification, chaque fait avec sa source."
            : 'World Cup 2030 in Morocco, Spain and Portugal: hosts, confirmed dates, the six Moroccan stadiums and the qualification path, with a source for every fact.',
        canonical: u.worldCup(lang),
        altFor: (l) => (['ar', 'fr', 'en'].includes(l) ? u.worldCup(l) : u.home(l)), altCodes: ['ar', 'fr', 'en'],
        altCodes: ['ar', 'fr', 'en'], active: 'worldcup',
        body: worldCupBody(lang),
      }));
    }

    // AFCON 2027 HUB — same shape and same rules as the 2030 hub.
    if (['ar', 'fr', 'en'].includes(lang)) {
      write(`${lang}/afcon-2027/index.html`, layout({
        lang, title: `${lang === 'ar' ? 'كأس أفريقيا للأمم 2027' : lang === 'fr' ? "Coupe d'Afrique des nations 2027" : 'AFCON 2027'} · ${BRAND}`,
        desc: lang === 'ar'
          ? 'كأس أفريقيا للأمم 2027 في كينيا وتنزانيا وأوغندا: التواريخ المؤكدة، المدن والملاعب، وطريق التأهل، مع مصدر لكل معلومة.'
          : lang === 'fr'
            ? "CAN 2027 au Kenya, en Tanzanie et en Ouganda : les dates confirmées, les stades et le chemin de qualification, chaque fait avec sa source."
            : 'AFCON 2027 in Kenya, Tanzania and Uganda: confirmed dates, the stadiums and the qualification path, with a source for every fact.',
        canonical: u.afcon(lang),
        altFor: (l) => (['ar', 'fr', 'en'].includes(l) ? u.afcon(l) : u.home(l)), altCodes: ['ar', 'fr', 'en'],
        altCodes: ['ar', 'fr', 'en'], active: 'afcon',
        body: afconBody(lang),
      }));
    }

    // PRIVACY
    const priv = {
      ar: `<h1>سياسة الخصوصية</h1>
<p>هذا الموقع لا يطلب منك حساباً ولا كلمة سر، ولا يخزن أي معلومة شخصية عنك.</p>
<p><b>ما نجمعه:</b> لا شيء. لا ملفات تعريف ارتباط خاصة بنا، ولا تتبع لزياراتك. نستعمل ذاكرة التخزين المحلية في متصفحك فقط لتحسين عرض الصفحة، ويمكنك حذفها من إعدادات المتصفح.</p>
<p><b>اختيار اللغة:</b> لفتح الموقع بلغة بلدك، نطلب من خدمة geojs.io معرفة بلد اتصالك فقط، دون تخزينه عندنا. لا نستطيع معرفته بدون هذا الطلب، ويمكنك دائماً اختيار اللغة بنفسك من شريط اللغات.</p>\n<p><b>مصادر خارجية:</b> نطلب النتائج والتشكيلات من ESPN، وعناوين الأخبار من مواقع إخبارية نذكرها ونربط إليها. عند فتح رابط خبر تنتقل إلى موقعهم وتخضع لسياسة الخصوصية الخاصة بهم.</p>
<p><b>الإعلانات:</b> عندما نعرض إعلانات، تحمّل شبكة الإعلانات نصوصها في صفحتنا وقد تستعمل ملفات تعريف ارتباط خاصة بها. لا نبيع أي بيانات عنك لأننا لا نملكها.</p>
<p><b>الأطفال:</b> الموقع غير موجه لمن هم دون 13 سنة.</p>
<p><b>التغييرات:</b> أي تعديل على هذه الصفحة يظهر هنا مباشرة.</p>`,
      default: `<h1>Privacy policy</h1>
<p>This site asks for no account and no password, and stores no personal information about you.</p>
<p><b>What we collect:</b> nothing. We set no cookies of our own and do not track your visits. Your browser's local storage is used only to improve page rendering and can be cleared in your browser settings.</p>
<p><b>Choosing your language:</b> to open the site in your country's language, the page asks geojs.io for the country of your connection. That lookup is the only thing sent, we store nothing from it, and you can always pick a language yourself from the strip at the top.</p>\n<p><b>Third parties:</b> scores, line-ups and standings come from ESPN; news headlines come from the publications we name, and we link out to them. Opening a news link takes you to their site under their own privacy policy.</p>
<p><b>Advertising:</b> when ads are shown, the ad network loads its own scripts in the page and may set its own cookies. We do not sell data about you because we do not hold any.</p>
<p><b>Children:</b> this site is not directed at children under 13.</p>
<p><b>Changes:</b> any change to this page appears here.</p>`,
    };
    const privHtml = priv[lang] || priv.default;
    write(`${lang}/privacy/index.html`, layout({
      lang, title: `${lang === 'ar' ? 'سياسة الخصوصية' : 'Privacy policy'} · ${BRAND}`,
      desc: lang === 'ar' ? 'سياسة الخصوصية: لا نجمع أي بيانات شخصية.' : 'Privacy policy: no personal data collected.',
      canonical: u.privacy(lang), altFor: (l) => u.privacy(l),
      body: `<section class="block prose">${privHtml}</section>`,
    }));

    // RSS
    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${BRAND} — ${t(lang, 'latestNews')}</title>
<link>${SITE}${u.news(lang)}</link><description>${esc(t(lang, 'tagline'))}</description><language>${lang}</language>
${newsFor(lang, news).slice(0, 25).map((n) => `<item><title>${esc(n.titleTr || n.title)}</title><link>${SITE}${u.article(lang, n.id)}</link><pubDate>${new Date(n.date).toUTCString()}</pubDate><guid>${SITE}${u.article(lang, n.id)}</guid></item>`).join('\n')}
</channel></rss>`;
    if (hasNews(lang)) write(`${lang}/rss.xml`, rss);
  }



  try {
    fs.writeFileSync(path.join(ROOT, 'data/match-pages.json'), JSON.stringify(MATCH_PAGES_SAVED || {}));
  } catch {}

  // Entry points: real pages, not redirect stubs.
  // The root used to be a bare document whose only job was to wait on a third-party
  // country lookup (900 ms timeout) and then redirect. On a phone that is a blank
  // white page with microscopic links, and it was the first thing a new visitor saw.
  // English is the site's base language (owner's decision, 27 Dec), so the root is the
  // English edition painted at once; the country lookup still runs, but only after the
  // page is visible, and only to move a visitor whose country maps to another language.
  function entryPage(suffix, canonicalPath, head = '') {
    const src = path.join(DIST, 'en', suffix ? `${suffix}/index.html` : 'index.html');
    if (!fs.existsSync(src)) return;
    let html = fs.readFileSync(src, 'utf8');
    html = html
      .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}${canonicalPath}">`)
      .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonOf(canonicalPath)}">`)
      .replace('</head>', `${head}</head>`);
    write(suffix ? `${suffix}/index.html` : 'index.html', html);
  }
  entryPage('', P('/en/'), `<script>${GEO_ENHANCE('en')}</script>`);
  entryPage('links', P('/en/links/'), `<meta name="robots" content="noindex,follow"><script>${GEO_ENHANCE('en', 'links/')}</script>`);

  // A mistyped address or an old link used to land on GitHub's own 404 page, which
  // has no viewport meta and therefore renders 980 px wide on a phone: the visitor
  // saw a desktop-width page and no way back. This one is the site's own shell, in
  // both languages, with the ways out a visitor actually wants.
  const nfBody = `
<section class="block" style="padding:22px">
  <h1 style="font-size:44px;line-height:1;margin:0 0 4px">404</h1>
  <div dir="rtl" lang="ar">
    <p style="margin:10px 0 4px"><strong>هذه الصفحة غير موجودة.</strong></p>
    <p class="muted" style="margin:0 0 12px">الرابط الذي فتحته قديم أو مكتوب خطأ. مباريات اليوم كلها في الصفحة الرئيسية.</p>
    <p style="margin:0"><a class="btn buy" href="${u.home('ar')}">الصفحة الرئيسية</a></p>
    <p class="muted" style="margin:10px 0 0"><a href="${u.news('ar')}">آخر الأخبار</a> · <a href="${u.live('ar')}">النتائج المباشرة</a> · <a href="${u.league('ar', 'eng.1')}">ترتيب الدوري</a></p>
  </div>
  <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
  <div lang="en" dir="ltr">
    <p style="margin:0 0 4px"><strong>This page does not exist.</strong></p>
    <p class="muted" style="margin:0 0 12px">The link you followed is old or mistyped. Today's matches are on the home page.</p>
    <p style="margin:0"><a class="btn buy" href="${u.home('en')}">Home</a></p>
    <p class="muted" style="margin:10px 0 0"><a href="${u.news('en')}">Latest news</a> · <a href="${u.live('en')}">Live scores</a> · <a href="${u.league('en', 'eng.1')}">League table</a></p>
  </div>
  <p class="muted" style="margin:18px 0 0">${LANGS.map((L) => `<a href="${u.home(L.code)}" hreflang="${L.code}" lang="${L.code}">${esc(L.name)}</a>`).join(' · ')}</p>
</section>`;
  // Old links still arrive with the site's former name in the path:
  // /malaabnow/kooranow/<page>/ is what a 22 Dec crawl found, and /kooranow/<page>/
  // is the pre-rename address. GitHub Pages cannot answer with a 301 for a path that
  // has no file, so the 404 page itself puts the visitor (and Google's renderer) on
  // the page that path names today instead of leaving them on a dead end.
  const legacyHop = `<script>(function(){try{var p=location.pathname||'',b=${JSON.stringify(BASE || '')};if(b&&(p===b||p===b+'/index.html')){location.replace(b+'/');return;}var m=p.match(/\\/kooranow(\\/.*)?$/i);if(!m)return;var rest=(m[1]||'/').replace(/\\/{2,}/g,'/');if(rest.charAt(0)!=='/')rest='/'+rest;var t=b+rest;if(t.slice(-1)!=='/')t+='/';if(t!==p)location.replace(t);}catch(e){}})();</script>`;
  write('404.html', layout({
    lang: 'ar',
    title: `404 · ${BRAND}`,
    desc: `404 · ${BRAND}`,
    canonical: P('/'),
    body: nfBody,
    extraHead: '<meta name="robots" content="noindex,follow">' + legacyHop,
  }));

  const urls = written.filter((f) => f.endsWith('index.html')).map((f) => `/${f.replace(/index\.html$/, '')}`);
  // One 2.3 MB sitemap is a single point of failure: if Google's fetch of it times
  // out, the whole property looks unreachable. Small child sitemaps behind an index
  // are fetched one by one, and Search Console reports each one separately.
  // An alternate has to point at a page that exists: the sitemap used to swap the
  // language prefix blindly, so an English team page advertised a French one that was
  // never built, and after the news sections were dropped it advertised six dead news
  // URLs per story. Only languages with a written page get the alternate (pageExists
  // above, backed by the same set write() fills).
  // The child files used to be filled in write order, 400 URLs at a time, so every
  // build renumbered them: the file Google fetched a minute ago held a different set
  // of URLs by the time it came back for the next one. A URL now belongs to a file by
  // a hash of its own path, so sitemap-7.xml always holds the same pages and only
  // grows. Google can then fetch the children one by one and keep what it read.
  const SITEMAP_FILES = 32;
  const bucketOf = (p) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < p.length; i++) { h ^= p.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h % SITEMAP_FILES;
  };
  const buckets = Array.from({ length: SITEMAP_FILES }, () => []);
  for (const p of urls) buckets[bucketOf(p)].push(p);
  const chunks = buckets.map((b, i) => ({ i, urls: b })).filter((b) => b.urls.length);
  chunks.forEach(({ i, urls: chunk }) => {
    const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${chunk.map((p) => `<url><loc>${SITE}${BASE}${p}</loc><lastmod>${LASTMOD.get(`${p.replace(/^\//, '')}index.html`) || new Date().toISOString().slice(0, 10)}</lastmod>${LANGS.filter((L) => pageExists(p.replace(/^\/[a-z]{2}\//, `/${L.code}/`))).map((L) => `<xhtml:link rel="alternate" hreflang="${L.code}" href="${SITE}${BASE}${p.replace(/^\/[a-z]{2}\//, `/${L.code}/`)}"/>`).join('')}</url>`).join('\n')}
</urlset>`;
    write(`sitemap-${i + 1}.xml`, body);
  });
  // News sitemap: Google News only reads the last two days, and it wants the
  // publication date and language per story, which the normal sitemap does not carry.
  const newsDates = new Map(news.map((n) => [n.id, n.date]));
  const newsCutoff = new Date(now.getTime() - 48 * 3600e3).toISOString();
  // Google's news sitemap spec requires <news:title> for every entry. Without it the
  // file is not a valid news sitemap, which is why Search Console kept answering
  // "Impossible de recuperer le sitemap" while the same bytes served 200 to a plain
  // fetch. Titles come from the same per-language view the article pages use, so the
  // sitemap never invents one.
  const newsTitles = new Map();
  for (const L of LANGS) {
    for (const n of newsFor(L.code, news)) newsTitles.set(`${L.code}\u0000${n.id}`, (n.titleTr || n.title || '').toString());
  }
  const newsUrls = [];
  for (const rel of written) {
    const mm = rel.match(/^([a-z]{2})\/news\/([^/]+)\/index\.html$/);
    if (!mm) continue;
    const d = newsDates.get(mm[2]);
    if (!d || d < newsCutoff) continue;
    newsUrls.push({ url: `${SITE}${BASE}/${mm[1]}/news/${mm[2]}/`, date: d, lang: mm[1], title: newsTitles.get(`${mm[1]}\u0000${mm[2]}`) || '' });
  }
  // A news sitemap carries at most 1,000 URLs; more than that and the file is rejected
  // outright. Newest first, so the cap never hides the freshest stories.
  newsUrls.sort((a, b) => String(b.date).localeCompare(String(a.date)));
  newsUrls.splice(1000);
  if (newsUrls.length) {
    write('news-sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsUrls.map((u2) => `<url><loc>${u2.url}</loc><lastmod>${u2.date.slice(0, 10)}</lastmod><news:news><news:publication><news:name>${BRAND}</news:name><news:language>${u2.lang}</news:language></news:publication><news:publication_date>${u2.date}</news:publication_date><news:title>${esc(u2.title)}</news:title></news:news></url>`).join('\n')}
</urlset>`);
    console.log('news sitemap:', newsUrls.length, 'urls');
  }

  // The submitted sitemap is a small index over three child files: the language hubs,
  // the league pages, and the few special pages. Search Console has answered
  // "Impossible de recuperer le sitemap" on the single flat file since 20 Dec while
  // every byte of it serves 200 application/xml to a Googlebot request from outside,
  // and a 48 KB document is the hardest thing for it to finish. A few KB per child,
  // each one stable between builds, gives Google something it can fetch and keep.
  {
    const hubs = [];
    const specials = [];
    const leagueByLang = new Map();
    for (const L of LANGS) {
      const c = L.code;
      hubs.push(u.home(c), u.news(c), u.live(c), u.reels(c), u.about(c), u.privacy(c));
      const lp = [`${BASE}/${c}/league/`];
      for (const LG of LEAGUES) lp.push(u.league(c, LG.slug));
      leagueByLang.set(c, lp);
      if (TEAM_LANGS.has(c)) specials.push(`${BASE}/${c}/teams/`);
      if (pageExists(`/${c}/world-cup-2030/`)) specials.push(u.worldCup(c));
      if (pageExists(`/${c}/afcon-2027/`)) specials.push(u.afcon(c));
    }
    const clean = (paths) => [...new Set(paths)].filter((p) => pageExists(p.replace(BASE, '')));
    const day = now.toISOString().slice(0, 10);
    const lastmodOf = (p) => LASTMOD.get(`${p.replace(/^\//, '')}index.html`) || day;
    const bodyFor = (ps) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${ps.map((p) => `<url><loc>${SITE}${p}</loc><lastmod>${lastmodOf(p)}</lastmod></url>`).join('\n')}
</urlset>`;
    // One child per language for the league pages: 55 URLs, about 5 KB, so a fetch
    // always finishes, and a crawler that returns sees the same set it left.
    const parts = [['sitemap-pages.xml', clean(hubs)]];
    for (const [c, lp] of leagueByLang) parts.push([`sitemap-league-${c}.xml`, clean(lp)]);
    parts.push(['sitemap-extra.xml', clean(specials)]);
    const kept = parts.filter(([, ps]) => ps.length);
    const children = [];
    let total = 0;
    for (const [name, ps] of kept) {
      const body = bodyFor(ps);
      write(name, body);
      if (name === 'sitemap-pages.xml') write('sitemap-core.xml', body);
      const lm = ps.map(lastmodOf).sort().pop() || day;
      children.push({ name, lastmod: lm, count: ps.length });
      total += ps.length;
      console.log('sitemap child:', name, ps.length, 'urls');
    }
    const indexBody = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${children.map((c) => `<sitemap><loc>${SITE}${BASE}/${c.name}</loc><lastmod>${c.lastmod}</lastmod></sitemap>`).join('\n')}
</sitemapindex>`;
    write('sitemap.xml', indexBody);
    console.log('sitemap index:', children.length, 'children,', total, 'urls (plus', chunks.length, 'match files not submitted)');
  }
  if (GSC_TOKEN) write(`google${GSC_TOKEN}.html`, `google-site-verification: google${GSC_TOKEN}.html`);
  // ownership-verification files for ad networks and search consoles
  try {
    const vf = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/verify-files.json'), 'utf8'));
    for (const [name, body] of Object.entries(vf)) write(name, body);
  } catch { /* none configured */ }
  try {
    const ink = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/indexnow.json'), 'utf8')).key;
    write(`${ink}.txt`, ink);
  } catch { /* no key configured */ }
  // Both sitemaps are declared: the index for the whole site, and the news one that
  // Google News reads for the last two days.
  write('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}${BASE}/sitemap.xml\nSitemap: ${SITE}${BASE}/news-sitemap.xml\n`);
  write('.nojekyll', '');

  // share-card manifest for tools/og.py
  const manifest = {
    matches: [...uniquePool, ...Object.values(ARCHIVE.matches).filter((f) => !uniquePool.some((m) => m.id === f.id)).map((f) => ({
      id: f.id, home: f.home.name, away: f.away.name, homeLogo: f.home.logo, awayLogo: f.away.logo,
      league: f.leagueTitle || (f.leagueSlug ? leagueName('en', f.leagueSlug) : ''), kickoff: f.date,
    }))].map((m) => ({
      id: m.id, home: m.home.name, away: m.away.name,
      homeLogo: m.home.logo, awayLogo: m.away.logo,
      league: m.leagueTitle || (m.leagueSlug ? leagueName('en', m.leagueSlug) : ''),
      kickoff: m.date,
    })),
    leagues: LEAGUES.map((l) => ({ slug: l.slug, name: l.en, country: l.country })),
    days: DAYS.map((d, i) => ({
      key: isoDay(d),
      label: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
      sub: 'Football scores, fixtures and results',
      count: (byDay[isoDay(d)] || []).length,
    })),
  };
  fs.writeFileSync(path.join(DIST, 'og-manifest.json'), JSON.stringify(manifest));

  // assets
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  fs.copyFileSync(path.join(ROOT, 'assets/app.css'), path.join(DIST, 'assets/app.css'));
  fs.copyFileSync(path.join(ROOT, 'assets/live.js'), path.join(DIST, 'assets/live.js'));
  // every asset file, so a new script cannot be forgotten here
  for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) {
    if (f === 'app.css' || f === 'live.js' || f === 'og.png') continue;
    fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(DIST, 'assets', f));
  }
  fs.copyFileSync(path.join(ROOT, 'assets/og.png'), path.join(DIST, 'assets/og.png'));
  // our own videos and their posters
  const MEDIA = path.join(ROOT, 'media');
  if (fs.existsSync(MEDIA)) {
    fs.mkdirSync(path.join(DIST, 'media'), { recursive: true });
    for (const f of fs.readdirSync(MEDIA)) {
      fs.copyFileSync(path.join(MEDIA, f), path.join(DIST, 'media', f));
    }
  }
  const cdict = Object.fromEntries(LANGS.map((L) => [L.code, commentary(L.code)]));
  fs.writeFileSync(path.join(DIST, 'assets/commentary.json'), JSON.stringify(cdict));

  console.log('files written:', written.length);
}

function resultLine(lang, home, hs, as, away) {
  const score = `${home} ${hs ?? '-'}-${as ?? '-'} ${away}`;
  const prefix = {
    ar: 'انتهت المباراة: ', en: 'Full time: ', fr: 'Fin du match : ', es: 'Final: ',
    pt: 'Fim do jogo: ', de: 'Spielende: ', it: 'Fine partita: ', tr: 'Maç sonu: ',
  }[lang] || 'Full time: ';
  return prefix + score;
}

function statLabel(lang, key) {
  const m = {
    possessionPct: { ar: 'الاستحواذ', en: 'Possession', fr: 'Possession', es: 'Posesión', pt: 'Posse', de: 'Ballbesitz', it: 'Possesso', tr: 'Topla oynama' },
    totalShots: { ar: 'التسديدات', en: 'Shots', fr: 'Tirs', es: 'Tiros', pt: 'Remates', de: 'Schüsse', it: 'Tiri', tr: 'Şut' },
    shotsOnTarget: { ar: 'على المرمى', en: 'On target', fr: 'Cadrés', es: 'A puerta', pt: 'À baliza', de: 'Aufs Tor', it: 'Nello specchio', tr: 'İsabetli' },
    wonCorners: { ar: 'الركنيات', en: 'Corners', fr: 'Corners', es: 'Córners', pt: 'Cantos', de: 'Ecken', it: 'Angoli', tr: 'Korner' },
    foulsCommitted: { ar: 'الأخطاء', en: 'Fouls', fr: 'Fautes', es: 'Faltas', pt: 'Faltas', de: 'Fouls', it: 'Falli', tr: 'Faul' },
    yellowCards: { ar: 'بطاقات صفراء', en: 'Yellow cards', fr: 'Cartons jaunes', es: 'Amarillas', pt: 'Amarelos', de: 'Gelb', it: 'Gialli', tr: 'Sarı kart' },
    redCards: { ar: 'بطاقات حمراء', en: 'Red cards', fr: 'Cartons rouges', es: 'Rojas', pt: 'Vermelhos', de: 'Rot', it: 'Rossi', tr: 'Kırmızı kart' },
    offsides: { ar: 'التسلل', en: 'Offsides', fr: 'Hors-jeu', es: 'Fueras de juego', pt: 'Foras de jogo', de: 'Abseits', it: 'Fuorigioco', tr: 'Ofsayt' },
    saves: { ar: 'التصديات', en: 'Saves', fr: 'Arrêts', es: 'Paradas', pt: 'Defesas', de: 'Paraden', it: 'Parate', tr: 'Kurtarış' },
  }[key];
  return m ? (m[lang] || m.en) : key;
}

main().catch((e) => { console.error(e); process.exit(1); });


// One short URL for the bio: /links/ is the English links page, painted at once, and
// the country lookup afterwards may move the visitor to their own language.
(() => {
  const src = path.join(DIST, 'en/links/index.html');
  if (!fs.existsSync(src)) return;
  let html = fs.readFileSync(src, 'utf8');
  html = html
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${SITE}${P('/en/links/')}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonOf(P('/en/links/'))}">`)
    .replace('</head>', `<meta name="robots" content="noindex,follow"><script>${GEO_ENHANCE('en', 'links/')}</script></head>`);
  fs.mkdirSync(path.join(DIST, 'links'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'links/index.html'), html);
})();

// ---- deploy-base guard -----------------------------------------------------
// The site is served from a subpath (/kooranow) on GitHub Pages, so a
// root-relative link silently 404s. This fails the build instead of shipping it.
if (BASE) {
  const baseSeg = BASE.replace(/^\//, '');
  const rootRe = new RegExp('(?:href|src)="/(?!' + baseSeg + ')', 'g');
  const bad = [];
  const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
    const f = path.join(d, e.name);
    if (e.isDirectory()) return walk(f);
    if (!e.name.endsWith('.html')) return;
    const h = fs.readFileSync(f, 'utf8');
    const m = h.match(rootRe);
    if (m) bad.push(`${path.relative(DIST, f)} (${m.length})`);
  });
  walk(DIST);
  if (bad.length) {
    console.error(`BASE PATH GUARD: ${bad.length} pages carry root-relative links, e.g. ${bad.slice(0, 5).join(', ')}`);
    process.exit(1);
  }
  console.log('base path guard: clean');
}
