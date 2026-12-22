// The installable app is the part of the site that breaks silently: if the deploy
// stops running pwa-build.mjs, every app URL 404s and nothing else notices.
// Two modes: `local` checks the build output before it is pushed (fails the deploy),
// `live` checks the public URLs after the push (reports, never fails).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url).pathname;
const DIST = path.join(ROOT, 'dist');
const BASE = process.env.SITE_ORIGIN || 'https://ayoub-bnmr.github.io';
const BP = process.env.BASE_PATH || '/malaabnow';
const mode = process.argv[2] || 'local';

const FILES = [
  'sw.js',
  'pwa/manifest-ar.webmanifest',
  'ar/app/index.html',
  'icons/icon-192.png',
  'app/index.html',
];

if (mode === 'local') {
  let bad = 0;
  for (const f of FILES) {
    const p = path.join(DIST, f);
    const ok = fs.existsSync(p) && fs.statSync(p).size > 0;
    if (!ok) { console.log('MISSING', f); bad++; }
  }
  const arHome = path.join(DIST, 'ar/index.html');
  const hasManifest = fs.existsSync(arHome) && /rel="?manifest"?/.test(fs.readFileSync(arHome, 'utf8'));
  if (!hasManifest) { console.log('MISSING rel=manifest on /ar/'); bad++; }
  if (bad) {
    console.log('PWA CHECK FAILED:', bad, 'item(s). Did the deploy skip pwa-build.mjs?');
    process.exit(1);
  }
  console.log('pwa local check ok:', FILES.length, 'files + manifest link');
} else {
  const urls = FILES.map((f) => `${BASE}${BP}/${f}`);
  let last = {};
  for (let attempt = 0; attempt < 6; attempt++) {
    let bad = 0;
    for (const u of urls) {
      try {
        const r = await fetch(u, { method: 'GET', headers: { 'User-Agent': 'MalaabNow-deploy-check' } });
        last[u] = r.status;
        if (r.status !== 200) bad++;
      } catch (e) { last[u] = 'ERR'; bad++; }
    }
    try {
      const r = await fetch(`${BASE}${BP}/ar/`, { headers: { 'User-Agent': 'MalaabNow-deploy-check' } });
      const html = await r.text();
      last['manifest-link'] = /rel="?manifest"?/.test(html) ? 'ok' : 'missing';
      if (last['manifest-link'] !== 'ok') bad++;
    } catch { last['manifest-link'] = 'ERR'; bad++; }
    if (!bad) { console.log('pwa live check ok: 5 URLs 200, manifest linked'); process.exit(0); }
    await new Promise((r) => setTimeout(r, 10000));
  }
  console.log('PWA LIVE CHECK FAILED', JSON.stringify(last));
  process.exit(1);
}
