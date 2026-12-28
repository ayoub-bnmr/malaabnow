// The site was renamed KooraNow -> MalaabNow, so every old /kooranow/ URL has to
// keep working. GitHub Pages serves static files and cannot send a 301 header, so
// each old path gets a stub: instant meta refresh, a canonical to the new URL, a
// JS replace for browsers, and a real link for anything that runs neither.
// Non-HTML files are copied through so old links to icons and assets never 404.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url).pathname;
const DIST = path.join(ROOT, 'dist');
const OUT = '/tmp/koora-old';
const ORIGIN = process.env.SITE_ORIGIN || 'https://ayoub-bnmr.github.io';
const OLD_BASE = (process.env.OLD_BASE_PATH || '/kooranow').replace(/\/$/, '');
const NEW_BASE = (process.env.BASE_PATH || '/malaabnow').replace(/\/$/, '');

const LANG_FALLBACK = {
  ar: ['انتقلت هذه الصفحة إلى العنوان الجديد.', 'انقر هنا إن لم يتم التحويل تلقائياً.'],
  fr: ['Cette page a déménagé.', 'Cliquez ici si la redirection ne démarre pas.'],
  es: ['Esta página se ha mudado.', 'Haz clic aquí si la redirección no se inicia.'],
  pt: ['Esta página mudou de endereço.', 'Clique aqui se o redirecionamento não começar.'],
  de: ['Diese Seite ist umgezogen.', 'Klicken Sie hier, falls die Weiterleitung nicht startet.'],
  it: ['Questa pagina si è spostata.', 'Clicca qui se il reindirizzamento non parte.'],
  tr: ['Bu sayfa taşındı.', 'Yönlendirme başlamazsa buraya dokunun.'],
  en: ['This page has moved.', 'Click here if the redirect does not start.'],
};

const LANG_DESC = {
  ar: 'نتائج مباشرة، مواعيد، ترتيب وأخبار كرة القدم',
  fr: 'Scores en direct, calendrier, classements et actus du football',
  es: 'Resultados en directo, calendario, clasificación y noticias',
  pt: 'Resultados ao vivo, calendário, classificação e notícias',
  de: 'Live-Ergebnisse, Spielplan, Tabellen und Fußball-News',
  it: 'Risultati live, calendario, classifica e notizie',
  tr: 'Canlı sonuçlar, fikstür, puan durumu ve haberler',
  en: 'Live scores, fixtures, tables and football news',
};

function walk(dir, base = '') {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = base ? `${base}/${e.name}` : e.name;
    if (e.isDirectory()) out.push(...walk(path.join(dir, e.name), rel));
    else out.push(rel);
  }
  return out;
}

const files = walk(DIST);
fs.rmSync(OUT, { recursive: true, force: true });
let stubs = 0;
let copied = 0;

for (const rel of files) {
  // a sitemap left over at the old path must still resolve: Google keeps a submitted
  // sitemap on file and a 404 there is an error it reports, even though a cross-path
  // sitemap's entries are ignored
  const src = path.join(DIST, rel);
  const dst = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });

  if (!rel.endsWith('.html') || /^google[0-9a-f]+\.html$/.test(rel)) {
    fs.copyFileSync(src, dst);
    copied++;
    continue;
  }

  // /ar/index.html -> /malaabnow/ar/ ; /ar/x.html -> /malaabnow/ar/x
  const clean = rel.replace(/index\.html$/, '');
  const target = `${ORIGIN}${NEW_BASE}/${clean}`;
  const lang = (rel.split('/')[0] || '').match(/^[a-z]{2}$/) ? rel.split('/')[0] : 'en';
  const [moved, fallback] = LANG_FALLBACK[lang] || LANG_FALLBACK.en;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';

  fs.writeFileSync(
    dst,
    `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<title>MalaabNow</title>
<link rel="canonical" href="${target}">
<meta http-equiv="refresh" content="0; url=${target}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta property="og:site_name" content="MalaabNow">
<meta property="og:type" content="website">
<meta property="og:title" content="MalaabNow">
<meta property="og:description" content="${LANG_DESC[lang] || LANG_DESC.en}">
<meta property="og:url" content="${target}">
<meta property="og:image" content="${ORIGIN}${NEW_BASE}/assets/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="MalaabNow">
<meta name="twitter:image" content="${ORIGIN}${NEW_BASE}/assets/og.png">
<script>location.replace(${JSON.stringify(target)});</script>
</head><body style="font-family:system-ui,sans-serif;background:#0b1220;color:#e8eefc;padding:2rem">
<p>${moved}</p>
<p><a style="color:#5eead4" href="${target}">${fallback}</a></p>
</body></html>
`
  );
  stubs++;
}

// A path the current build no longer has (a dropped language, a dropped team page) got
// no stub above, so GitHub Pages answered it with the copied 404.html, which only led
// back to the new site's 404 page. Search Console reported exactly that on 22 Dec for
// /kooranow/de/team/al-nassr/. This fallback keeps the path and moves the /kooranow
// segment out of it, so any old address lands on the page that carries that name now,
// and only a path that is gone in both places ends on the 404 page.
fs.writeFileSync(
  path.join(OUT, '404.html'),
  `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<meta name="robots" content="noindex,follow">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>MalaabNow</title>
<script>(function(){try{var p=location.pathname||'',m=p.match(/\\/kooranow(\\/.*)?$/i);if(!m){location.replace('${ORIGIN}${NEW_BASE}/');return;}var rest=(m[1]||'/').replace(/\\/{2,}/g,'/');if(rest.charAt(0)!=='/')rest='/'+rest;var t='${ORIGIN}${NEW_BASE}'+rest;if(t.slice(-1)!=='/')t+='/';location.replace(t);}catch(e){}})();</script>
</head><body style="font-family:system-ui,sans-serif;background:#0b1220;color:#e8eefc;padding:2rem">
<p>انتقل الموقع إلى عنوانه الجديد.</p>
<p><a style="color:#5eead4" href="${ORIGIN}${NEW_BASE}/">اضغط هنا إن لم يتم التحويل تلقائياً</a></p>
</body></html>
`
);

// an installed old app must not keep running against dead paths: unregister and go
fs.writeFileSync(
  path.join(OUT, 'sw.js'),
  `self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>{e.waitUntil((async()=>{const c=await caches.keys();await Promise.all(c.map(k=>caches.delete(k)));await self.registration.unregister();const cl=await self.clients.matchAll({type:'window'});cl.forEach(x=>x.navigate('${ORIGIN}${NEW_BASE}/'));})())});\n`
);

fs.writeFileSync(path.join(OUT, 'CNAME'), ''); // no custom domain: keep the github.io path
fs.rmSync(path.join(OUT, 'CNAME'));
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
console.log('old-path stubs', stubs, 'assets copied', copied, '->', OUT);
