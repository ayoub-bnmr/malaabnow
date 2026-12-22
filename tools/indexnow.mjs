// Tell IndexNow (Bing, Yandex and friends) about every page in the sitemap.
// The key file is published at the site root by build.mjs.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;

const { key } = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/indexnow.json'), 'utf8'));

// The sitemap is an index plus children: collect page URLs from every sitemap
// file in dist, never the child sitemap URLs themselves.
const distDir = path.join(ROOT, 'dist');
const smFiles = fs.readdirSync(distDir).filter((f) => /^sitemap.*\.xml$/.test(f));
const urls = [];
for (const f of smFiles) {
  const xml = fs.readFileSync(path.join(distDir, f), 'utf8');
  for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    if (!m[1].endsWith('.xml')) urls.push(m[1]);
  }
}
const uniq = [...new Set(urls)];
const first = new URL(uniq[0]);
const HOST = first.host;
// The key file sits next to the sitemap, one level under the host: derive that
// from the page URLs themselves so a run without BASE_PATH cannot point the
// keyLocation at the host root, where the file does not exist (IndexNow 422).
const BASE_SEG = first.pathname.split('/').filter(Boolean)[0] || '';
const KEY_URL = `https://${HOST}/${BASE_SEG}${BASE_SEG ? '/' : ''}${key}.txt`;
let failures = 0;

let total = 0;
for (let i = 0; i < uniq.length; i += 1000) {
  const batch = uniq.slice(i, i + 1000);
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation: KEY_URL, urlList: batch }),
  });
  const ok = res.status === 200 || res.status === 202;
  if (!ok) failures++;
  console.log('indexnow', res.status, res.statusText, 'urls', batch.length, ok ? '' : `FAILED keyLocation=${KEY_URL}`);
  total += batch.length;
}
console.log('indexnow total', total, 'of', uniq.length, 'pages; sitemaps', smFiles.length, 'keyLocation', KEY_URL, failures ? `FAILURES ${failures}` : 'all accepted');
