// Tell IndexNow about the pages this build added, and nothing else.
//
// The full-sitemap submission in tools/indexnow.mjs is a one-off repair tool: run on
// every build it would resend ten thousand URLs every ten minutes, which is abuse of a
// free protocol and gets the host throttled. This script submits only URLs that were
// not submitted before, keeps a short record of what it sent, and exits quietly when a
// build adds nothing new.
//
// IndexNow is Bing, Yandex, Naver and Seznam. Google does not take it; Google reads the
// sitemaps and the news sitemap we already publish.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const DIST = path.join(ROOT, 'dist');
const STATE = path.join(ROOT, 'data/indexnow-state.json');
const CAP = 500;                 // per run; a news build adds tens, not thousands
const KEEP_DAYS = 14;            // longer than any sitemap we publish

const { key } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/indexnow.json'), 'utf8'));

const smFiles = fs.readdirSync(DIST).filter((f) => /^sitemap.*\.xml$/.test(f));
const urls = new Set();
for (const f of smFiles) {
  const xml = fs.readFileSync(path.join(DIST, f), 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!m[1].endsWith('.xml')) urls.add(m[1]);
  }
}

let state = {};
try { state = JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { state = {}; }
const cutoff = Date.now() - KEEP_DAYS * 864e5;
for (const [u, at] of Object.entries(state)) if (Date.parse(at) < cutoff) delete state[u];

const fresh = [...urls].filter((u) => !state[u]).slice(0, CAP);
if (!fresh.length) { console.log('indexnow: nothing new'); process.exit(0); }

const first = new URL(fresh[0]);
const HOST = first.host;
const BASE_SEG = first.pathname.split('/').filter(Boolean)[0] || '';
const KEY_URL = `https://${HOST}/${BASE_SEG}${BASE_SEG ? '/' : ''}${key}.txt`;

let sent = 0, failed = 0;
for (let i = 0; i < fresh.length; i += 100) {
  const batch = fresh.slice(i, i + 100);
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key, keyLocation: KEY_URL, urlList: batch }),
    });
    if (res.status === 200 || res.status === 202) {
      sent += batch.length;
      const at = new Date().toISOString();
      for (const u of batch) state[u] = at;
    } else {
      failed += batch.length;
      console.log('indexnow', res.status, res.statusText, 'batch', batch.length, 'keyLocation', KEY_URL);
    }
  } catch (e) {
    failed += batch.length;
    console.log('indexnow error', e.message);
  }
}
fs.writeFileSync(STATE, JSON.stringify(state));
console.log('indexnow delta: submitted', sent, 'failed', failed, 'known', Object.keys(state).length);
