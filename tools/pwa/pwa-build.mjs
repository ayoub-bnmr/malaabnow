#!/usr/bin/env node
/*
 * MalaabNow PWA build step.
 * Run on the finished dist folder, before deploy:
 *   node pwa-build.mjs <dist-dir> [base-path]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(process.argv[2] || '');
const BASE = (process.argv[3] || '/kooranow').replace(/\/+$/, '');
/* Bump SW_VERSION whenever the service worker code changes. It is deliberately
 * stable across content builds so an hourly rebuild does not re-download the
 * shell for every installed user; fresh scores come from network-first. */
const SW_VERSION = 'k2';

if (!DIST || !fs.existsSync(DIST)) {
  console.error('usage: node pwa-build.mjs <dist-dir> [base-path]');
  process.exit(1);
}

/* phones cache app.css; the version query is how a CSS fix reaches them */
const ASSET_V = (() => {
  try {
    const buf = Buffer.concat([
      fs.readFileSync(path.join(DIST, 'assets/app.css')),
      fs.readFileSync(path.join(DIST, 'assets/live.js')),
    ]);
    let h = 5381;
    for (let i = 0; i < buf.length; i++) h = ((h * 33) ^ buf[i]) >>> 0;
    return '?v=' + h.toString(16).slice(0, 8);
  } catch { return ''; }
})();
const LANGS = [
  { code: 'ar', dir: 'rtl' }, { code: 'en', dir: 'ltr' }, { code: 'fr', dir: 'ltr' },
  { code: 'es', dir: 'ltr' }, { code: 'pt', dir: 'ltr' }, { code: 'de', dir: 'ltr' },
  { code: 'it', dir: 'ltr' }, { code: 'tr', dir: 'ltr' },
];

const S = {
  ar: {
    appTitle: 'تطبيق MalaabNow', appH1: 'MalaabNow على هاتفك',
    intro: 'نفس الموقع، لكن كتطبيق: يفتح بملء الشاشة، أسرع في الفتح، ويعمل حتى عند انقطاع الإنترنت، حيث يعرض آخر نسخة محفوظة من النتائج والأخبار.',
    installBtn: 'تثبيت التطبيق', androidTitle: 'أندرويد (Chrome)',
    androidSteps: ['افتح الموقع في Chrome', 'اضغط زر «تثبيت التطبيق» في الأسفل، أو من قائمة ⋮ اختر «تثبيت التطبيق»', 'ستظهر أيقونة MalaabNow مع تطبيقاتك'],
    iosTitle: 'آيفون وآيباد (Safari)',
    iosSteps: ['افتح الموقع في Safari', 'اضغط زر المشاركة (المربع مع السهم)', 'اختر «إضافة إلى الشاشة الرئيسية»'],
    storeNote: 'التطبيق مجاني وليس في Google Play أو App Store حالياً. يُثبَّت مباشرة من الموقع، دون تحميل ودون حساب.',
    offlineTitle: 'لا يوجد اتصال بالإنترنت',
    offlineBody: 'هذه الصفحة غير محفوظة على جهازك. ارجع إلى الرئيسية لعرض آخر نسخة محفوظة، أو أعد المحاولة عند عودة الاتصال.',
    retry: 'أعد المحاولة', home: 'الرئيسية', backToSite: 'العودة إلى الموقع',
    app: 'التطبيق', live: 'البث المباشر', news: 'الأخبار', sports: 'الرياضات',
  },
  en: {
    appTitle: 'MalaabNow app', appH1: 'MalaabNow on your phone',
    intro: 'Same site, as an app: opens full screen, starts faster, and keeps working when the signal drops, showing the last saved scores and news.',
    installBtn: 'Install app', androidTitle: 'Android (Chrome)',
    androidSteps: ['Open the site in Chrome', 'Tap "Install app" below, or open the menu and choose "Install app"', 'MalaabNow appears with your apps'],
    iosTitle: 'iPhone and iPad (Safari)',
    iosSteps: ['Open the site in Safari', 'Tap Share (the square with an arrow)', 'Choose "Add to Home Screen"'],
    storeNote: 'The app is free and is not in Google Play or the App Store yet. It installs straight from the site, with no download and no account.',
    offlineTitle: "You're offline",
    offlineBody: 'This page was not saved on your device. Go back to the home page for the last saved version, or try again when you are back online.',
    retry: 'Try again', home: 'Home', backToSite: 'Back to the site',
    app: 'App', live: 'Live', news: 'News', sports: 'Sports',
  },
  fr: {
    appTitle: 'Application MalaabNow', appH1: 'MalaabNow sur votre téléphone',
    intro: "Le même site, en application : plein écran, plus rapide à ouvrir, et il continue de fonctionner sans connexion en affichant la dernière version enregistrée des scores et des actualités.",
    installBtn: "Installer l'application", androidTitle: 'Android (Chrome)',
    androidSteps: ['Ouvrez le site dans Chrome', "Appuyez sur « Installer l'application » ci-dessous, ou ouvrez le menu et choisissez « Installer l'application »", 'MalaabNow apparaît avec vos applications'],
    iosTitle: 'iPhone et iPad (Safari)',
    iosSteps: ['Ouvrez le site dans Safari', 'Appuyez sur Partager (le carré avec une flèche)', "Choisissez « Sur l'écran d'accueil »"],
    storeNote: "L'application est gratuite et n'est pas encore sur Google Play ni sur l'App Store. Elle s'installe directement depuis le site, sans téléchargement ni compte.",
    offlineTitle: 'Pas de connexion',
    offlineBody: "Cette page n'est pas enregistrée sur votre appareil. Revenez à l'accueil pour la dernière version enregistrée, ou réessayez une fois connecté.",
    retry: 'Réessayer', home: 'Accueil', backToSite: 'Retour au site',
    app: 'Application', live: 'Direct', news: 'Actualités', sports: 'Sports',
  },
  es: {
    appTitle: 'App MalaabNow', appH1: 'MalaabNow en tu teléfono',
    intro: 'El mismo sitio, como aplicación: se abre a pantalla completa, arranca más rápido y sigue funcionando sin conexión mostrando la última versión guardada de resultados y noticias.',
    installBtn: 'Instalar la app', androidTitle: 'Android (Chrome)',
    androidSteps: ['Abre el sitio en Chrome', 'Pulsa «Instalar la app» abajo, o abre el menú y elige «Instalar la app»', 'MalaabNow aparece con tus aplicaciones'],
    iosTitle: 'iPhone y iPad (Safari)',
    iosSteps: ['Abre el sitio en Safari', 'Pulsa Compartir (el cuadrado con la flecha)', 'Elige «Añadir a pantalla de inicio»'],
    storeNote: 'La app es gratis y todavía no está en Google Play ni en la App Store. Se instala directamente desde el sitio, sin descargas ni cuenta.',
    offlineTitle: 'Sin conexión',
    offlineBody: 'Esta página no está guardada en tu dispositivo. Vuelve al inicio para ver la última versión guardada o inténtalo de nuevo cuando tengas conexión.',
    retry: 'Reintentar', home: 'Inicio', backToSite: 'Volver al sitio',
    app: 'App', live: 'En directo', news: 'Noticias', sports: 'Deportes',
  },
  pt: {
    appTitle: 'App MalaabNow', appH1: 'MalaabNow no seu celular',
    intro: 'O mesmo site, como aplicativo: abre em tela cheia, inicia mais rápido e continua funcionando sem conexão, mostrando a última versão salva de placares e notícias.',
    installBtn: 'Instalar app', androidTitle: 'Android (Chrome)',
    androidSteps: ['Abra o site no Chrome', 'Toque em «Instalar app» abaixo, ou abra o menu e escolha «Instalar app»', 'O MalaabNow aparece junto com seus aplicativos'],
    iosTitle: 'iPhone e iPad (Safari)',
    iosSteps: ['Abra o site no Safari', 'Toque em Compartilhar (o quadrado com a seta)', 'Escolha «Adicionar à Tela de Início»'],
    storeNote: 'O app é gratuito e ainda não está no Google Play nem na App Store. Ele é instalado direto do site, sem download e sem conta.',
    offlineTitle: 'Sem conexão',
    offlineBody: 'Esta página não está salva no seu aparelho. Volte ao início para ver a última versão salva ou tente de novo quando a conexão voltar.',
    retry: 'Tentar de novo', home: 'Início', backToSite: 'Voltar ao site',
    app: 'App', live: 'Ao vivo', news: 'Notícias', sports: 'Esportes',
  },
  de: {
    appTitle: 'MalaabNow-App', appH1: 'MalaabNow auf deinem Handy',
    intro: 'Dieselbe Seite als App: öffnet im Vollbild, startet schneller und funktioniert auch ohne Verbindung weiter, mit den zuletzt gespeicherten Ergebnissen und Nachrichten.',
    installBtn: 'App installieren', androidTitle: 'Android (Chrome)',
    androidSteps: ['Öffne die Seite in Chrome', 'Tippe unten auf „App installieren" oder wähle im Menü „App installieren"', 'MalaabNow erscheint bei deinen Apps'],
    iosTitle: 'iPhone und iPad (Safari)',
    iosSteps: ['Öffne die Seite in Safari', 'Tippe auf Teilen (das Quadrat mit dem Pfeil)', 'Wähle „Zum Home-Bildschirm"'],
    storeNote: 'Die App ist kostenlos und noch nicht bei Google Play oder im App Store. Sie wird direkt von der Seite installiert, ohne Download und ohne Konto.',
    offlineTitle: 'Keine Verbindung',
    offlineBody: 'Diese Seite ist nicht auf deinem Gerät gespeichert. Geh zur Startseite für die zuletzt gespeicherte Version oder versuch es erneut, wenn du wieder online bist.',
    retry: 'Erneut versuchen', home: 'Start', backToSite: 'Zurück zur Seite',
    app: 'App', live: 'Live', news: 'Nachrichten', sports: 'Sport',
  },
  it: {
    appTitle: 'App MalaabNow', appH1: 'MalaabNow sul tuo telefono',
    intro: "Lo stesso sito, come app: si apre a schermo intero, parte più veloce e continua a funzionare senza connessione mostrando l'ultima versione salvata di risultati e notizie.",
    installBtn: "Installa l'app", androidTitle: 'Android (Chrome)',
    androidSteps: ['Apri il sito in Chrome', "Tocca «Installa l'app» qui sotto, oppure apri il menu e scegli «Installa l'app»", 'MalaabNow compare tra le tue app'],
    iosTitle: 'iPhone e iPad (Safari)',
    iosSteps: ['Apri il sito in Safari', 'Tocca Condividi (il quadrato con la freccia)', 'Scegli «Aggiungi a Home»'],
    storeNote: "L'app è gratuita e non è ancora su Google Play né sull'App Store. Si installa direttamente dal sito, senza download e senza account.",
    offlineTitle: 'Nessuna connessione',
    offlineBody: "Questa pagina non è salvata sul tuo dispositivo. Torna alla home per l'ultima versione salvata oppure riprova quando torni online.",
    retry: 'Riprova', home: 'Home', backToSite: 'Torna al sito',
    app: 'App', live: 'Diretta', news: 'Notizie', sports: 'Sport',
  },
  tr: {
    appTitle: 'MalaabNow uygulaması', appH1: 'Telefonunda MalaabNow',
    intro: 'Aynı site, uygulama olarak: tam ekran açılır, daha hızlı başlar ve bağlantı olmadığında da çalışır, kayıtlı son skorları ve haberleri gösterir.',
    installBtn: 'Uygulamayı yükle', androidTitle: 'Android (Chrome)',
    androidSteps: ["Siteyi Chrome'da aç", 'Aşağıdaki «Uygulamayı yükle» düğmesine bas ya da menüden «Uygulamayı yükle» seç', 'MalaabNow uygulamalarının arasında görünür'],
    iosTitle: 'iPhone ve iPad (Safari)',
    iosSteps: ["Siteyi Safari'de aç", 'Paylaş düğmesine bas (oklu kare)', '«Ana Ekrana Ekle» seçeneğini seç'],
    storeNote: "Uygulama ücretsiz ve henüz Google Play veya App Store'da yok. Doğrudan siteden kurulur, indirme ve hesap gerekmez.",
    offlineTitle: 'Bağlantı yok',
    offlineBody: 'Bu sayfa cihazında kayıtlı değil. Son kayıtlı sürüm için ana sayfaya dön ya da bağlantı gelince yeniden dene.',
    retry: 'Yeniden dene', home: 'Ana sayfa', backToSite: 'Siteye dön',
    app: 'Uygulama', live: 'Canlı', news: 'Haberler', sports: 'Sporlar',
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const decode = (s) => String(s).replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

function descriptionFor(code) {
  const f = path.join(DIST, code, 'index.html');
  try {
    const html = fs.readFileSync(f, 'utf8');
    const m = html.match(/<meta name="description" content="([^"]*)"/);
    if (m) {
      const d = decode(m[1]).split(/(?<=\.)\s+/)[0];
      return d.length > 200 ? d.slice(0, 200).trim() : d;
    }
  } catch (e) {}
  return 'MalaabNow';
}

function write(rel, body) {
  const p = path.join(DIST, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body);
  return p;
}

/* 1. icons */
fs.mkdirSync(path.join(DIST, 'icons'), { recursive: true });
for (const f of fs.readdirSync(path.join(HERE, 'icons'))) {
  fs.copyFileSync(path.join(HERE, 'icons', f), path.join(DIST, 'icons', f));
}

/* 2. manifests */
const iconSet = [
  { src: BASE + '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: BASE + '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: BASE + '/icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
  { src: BASE + '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
];
for (const { code, dir } of LANGS) {
  const s = S[code];
  const desc = descriptionFor(code);
  const manifest = {
    id: BASE + '/' + code + '/',
    name: 'MalaabNow',
    short_name: 'MalaabNow',
    description: desc,
    lang: code,
    dir,
    start_url: BASE + '/' + code + '/?src=pwa',
    scope: BASE + '/',
    display: 'standalone',
    display_override: ['standalone', 'minimal-ui'],
    orientation: 'any',
    background_color: '#0b1220',
    theme_color: '#0b1220',
    categories: ['sports', 'news'],
    icons: iconSet,
    shortcuts: [
      { name: s.live, short_name: s.live, url: BASE + '/' + code + '/live/', icons: [{ src: BASE + '/icons/icon-192.png', sizes: '192x192' }] },
      { name: s.news, short_name: s.news, url: BASE + '/' + code + '/news/', icons: [{ src: BASE + '/icons/icon-192.png', sizes: '192x192' }] },
      { name: s.sports, short_name: s.sports, url: BASE + '/' + code + '/sports/', icons: [{ src: BASE + '/icons/icon-192.png', sizes: '192x192' }] },
    ],
  };
  write('pwa/manifest-' + code + '.webmanifest', JSON.stringify(manifest, null, 2));
}

/* 3. offline pages */
for (const { code, dir } of LANGS) {
  const s = S[code];
  write('pwa/offline-' + code + '.html', `<!DOCTYPE html>
<html lang="${code}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#0b1220">
<title>${esc(s.offlineTitle)} · MalaabNow</title>
<link rel="apple-touch-icon" href="${BASE}/icons/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="${BASE}/icons/favicon-32.png">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b1220;color:#fff;
 font:16px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans Arabic",sans-serif;padding:24px}
.card{max-width:420px;text-align:center}
img{width:88px;height:88px;border-radius:22px;display:block;margin:0 auto 20px}
h1{font-size:20px;margin:0 0 10px}
p{color:#c3c9d4;margin:0 0 22px;font-size:15px}
a.btn{display:inline-block;background:#22c55e;color:#06210f;font-weight:700;text-decoration:none;padding:12px 20px;border-radius:999px}
a.link{display:block;margin-top:14px;color:#c3c9d4;font-size:14px;text-decoration:none}
</style>
</head>
<body>
<div class="card">
  <img src="${BASE}/icons/icon-192.png" alt="MalaabNow">
  <h1>${esc(s.offlineTitle)}</h1>
  <p>${esc(s.offlineBody)}</p>
  <a class="btn" href="${BASE}/${code}/" onclick="location.reload();return false;">${esc(s.retry)}</a>
  <a class="link" href="${BASE}/${code}/">${esc(s.home)}</a>
</div>
</body>
</html>
`);
}

/* 4. install page per edition */
function appPage(code, dir) {
  const s = S[code];
  const steps = (list) => list.map((x) => '<li>' + esc(x) + '</li>').join('');
  return `<!DOCTYPE html>
<html lang="${code}" dir="${dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(s.appTitle)} · MalaabNow</title>
<meta name="description" content="${esc(s.intro)}">
<link rel="canonical" href="${BASE}/${code}/app/">
<meta name="theme-color" content="#0b1220">
<link rel="stylesheet" href="${BASE}/assets/app.css${ASSET_V}">
<style>
.apphero{background:#0b1220;color:#fff;padding:26px 18px 30px;text-align:center}
.apphero img{width:96px;height:96px;border-radius:24px;display:block;margin:0 auto 16px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
.apphero h1{font-size:22px;margin:0 0 8px}
.apphero p{color:#c3c9d4;margin:0 auto;max-width:520px;font-size:15px}
.installwrap{text-align:center;margin:22px 0 6px}
button.install{background:#22c55e;color:#06210f;border:0;font:700 16px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;
 padding:15px 26px;border-radius:999px;cursor:pointer;min-width:220px}
button.install[disabled]{background:#e6e8ee;color:#667085;cursor:default}
.hint{font-size:13px;color:var(--muted);margin:10px 0 0;text-align:center}
.steps{display:grid;gap:14px;grid-template-columns:1fr;margin:22px 0}
@media(min-width:640px){.steps{grid-template-columns:1fr 1fr}}
.steps section{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:16px}
.steps h2{font-size:15px;margin:0 0 10px}
.steps ol{margin:0;padding-inline-start:20px}
.steps li{margin:0 0 6px;font-size:14px}
.note{background:#fff;border:1px solid var(--line);border-radius:var(--radius);padding:14px 16px;font-size:14px;color:var(--muted)}
</style>
</head>
<body data-lang="${code}">
<header class="site">
  <div class="wrap head"><a class="brand" href="${BASE}/${code}/"><span class="dot"></span>MalaabNow</a></div>
</header>
<div class="apphero">
  <img src="${BASE}/icons/icon-192.png" alt="MalaabNow">
  <h1>${esc(s.appH1)}</h1>
  <p>${esc(s.intro)}</p>
</div>
<main class="wrap">
  <div class="installwrap">
    <button class="install" id="pwainstall" type="button">${esc(s.installBtn)}</button>
    <p class="hint" id="pwahint"></p>
  </div>
  <div class="steps">
    <section><h2>${esc(s.androidTitle)}</h2><ol>${steps(s.androidSteps)}</ol></section>
    <section><h2>${esc(s.iosTitle)}</h2><ol>${steps(s.iosSteps)}</ol></section>
  </div>
  <p class="note">${esc(s.storeNote)}</p>
  <p class="hint"><a href="${BASE}/${code}/">${esc(s.backToSite)}</a></p>
</main>
<script>
(function(){
  var btn=document.getElementById('pwainstall'), hint=document.getElementById('pwahint');
  var standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone){btn.disabled=true;}
  addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__pwaInstall=e;});
  btn.addEventListener('click',function(){
    if(window.__pwaInstall){window.__pwaInstall.prompt();if(window.__pwaInstall.userChoice)window.__pwaInstall.userChoice.then(function(){window.__pwaInstall=null;});}
    else if(hint){hint.textContent='';}
  });
  if('serviceWorker' in navigator){navigator.serviceWorker.register('${BASE}/sw.js',{scope:'${BASE}/'}).catch(function(){});}
})();
</script>
</body>
</html>
`;
}
for (const { code, dir } of LANGS) write(code + '/app/index.html', appPage(code, dir));

/* root /app/: the Arabic app page is served at once and the country lookup runs only
   after it is visible. It used to be a stub that waited on a third-party fetch (900 ms)
   before redirecting, which showed a phone a blank page first. */
{
  const src = path.join(DIST, 'ar/app/index.html');
  if (fs.existsSync(src)) {
    const geo = `<script>
(function(){
  var B='${BASE}', have=${JSON.stringify(LANGS.map((l) => l.code))};
  var C={};${Object.entries({
    ar: 'MA DZ TN LY EG SA AE QA KW BH OM JO LB SY IQ PS YE SD MR',
    fr: 'FR BE SN CI CM ML BF NE TG BJ GA CD MG HT MC LU',
    es: 'ES MX AR CO CL PE VE EC GT BO DO PY CR UY PA HN SV NI CU PR',
    pt: 'PT BR AO MZ CV GW ST TL',
    de: 'DE AT CH LI',
    it: 'IT SM VA',
    tr: 'TR CY',
    en: 'US GB IE CA AU NZ ZA NG KE GH IN PK PH SG MY MT',
  }).map(([l, cs]) => cs.split(' ').map((c) => `C['${c}']='${l}';`).join('')).join('')}
  var D='ar';
  function go(l){ if(!l || l===D || have.indexOf(l)<0) return; location.replace(B+'/'+l+'/app/'); }
  try{var s=localStorage.getItem('mn_lang'); if(s){ if(s!==D && have.indexOf(s)>=0) go(s); return; }}catch(e){}
  try{
    if(!window.fetch || !window.addEventListener) return;
    window.addEventListener('load', function(){
      fetch('https://get.geojs.io/v1/ip/country.json',{cache:'no-store'})
        .then(function(r){return r.json()})
        .then(function(d){var c=String((d&&d.country)||'').toUpperCase(); if(C[c] && C[c]!==D) location.replace(B+'/'+C[c]+'/app/');})
        .catch(function(){});
    });
  }catch(e){}
})();
</script>`;
    let html = fs.readFileSync(src, 'utf8').replace('</head>', `<meta name="robots" content="noindex">${geo}</head>`);
    write('app/index.html', html);
  }
}

/* 5. service worker */
const PRECACHE = [
  BASE + '/assets/app.css' + ASSET_V,
  BASE + '/assets/live.js' + ASSET_V,
  BASE + '/icons/icon-192.png',
  BASE + '/icons/icon-512.png',
  BASE + '/icons/apple-touch-icon.png',
].concat(...LANGS.map(({ code }) => [BASE + '/pwa/offline-' + code + '.html', BASE + '/' + code + '/app/']));

write('sw.js', `/* MalaabNow service worker. Generated by pwa-build.mjs - do not edit by hand. */
var BUILD = '${SW_VERSION}';
var BASE = '${BASE}';
var V = 'koora-' + BUILD;
var SHELL = V + '-shell', PAGES = V + '-pages', MEDIA = V + '-media', API = V + '-api';
var LANGS = ${JSON.stringify(LANGS.map((l) => l.code))};
var PRECACHE = ${JSON.stringify(PRECACHE)};
var MAX_PAGES = 400, MAX_MEDIA = 250;

self.addEventListener('install', function (e) {
  e.waitUntil((async function () {
    var shell = await caches.open(SHELL);
    await Promise.allSettled(PRECACHE.map(function (u) {
      return shell.add(new Request(u, { cache: 'reload' }));
    }));
    var pages = await caches.open(PAGES);
    await Promise.allSettled(LANGS.map(function (l) {
      return pages.add(new Request(BASE + '/' + l + '/', { cache: 'reload' }));
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (e) {
  e.waitUntil((async function () {
    var keys = await caches.keys();
    await Promise.all(keys.filter(function (k) { return k.indexOf(V + '-') !== 0; }).map(function (k) { return caches.delete(k); }));
    await self.clients.claim();
  })());
});

self.addEventListener('message', function (e) {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

function timed(req, ms) {
  return new Promise(function (resolve, reject) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); reject(new Error('timeout')); }, ms);
    fetch(req, { signal: ctl.signal }).then(function (r) { clearTimeout(t); resolve(r); },
      function (err) { clearTimeout(t); reject(err); });
  });
}

async function trim(name, max) {
  var c = await caches.open(name);
  var keys = await c.keys();
  if (keys.length <= max) return;
  for (var i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}

function langOf(url) {
  var seg = url.pathname.split('/')[2] || 'ar';
  return LANGS.indexOf(seg) >= 0 ? seg : 'ar';
}

async function offlinePage(lang) {
  var shell = await caches.open(SHELL);
  var hit = await shell.match(BASE + '/pwa/offline-' + lang + '.html');
  if (!hit) hit = await shell.match(BASE + '/pwa/offline-ar.html');
  if (hit) return hit;
  return new Response('<!DOCTYPE html><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font:16px system-ui;padding:24px">Offline</body>',
    { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}

async function navigation(req, url) {
  var lang = langOf(url);
  try {
    var res = await timed(req, 6000);
    if (res && res.ok) {
      var c = await caches.open(PAGES);
      c.put(req, res.clone()).then(function () { return trim(PAGES, MAX_PAGES); });
    }
    return res;
  } catch (err) {
    var cache = await caches.open(PAGES);
    var hit = await cache.match(req, { ignoreSearch: true });
    return hit || offlinePage(lang);
  }
}

async function staleWhileRevalidate(req) {
  var c = await caches.open(SHELL);
  /* match the exact URL: ignoring the query pinned every visitor to the first
     app.css they ever cached, so a CSS fix never reached a returning phone */
  var hit = await c.match(req);
  var net = fetch(req).then(function (res) {
    if (res && res.ok) c.put(req, res.clone());
    return res;
  }).catch(function () { return null; });
  if (hit) return hit;
  var res = await net;
  return res || new Response('', { status: 504, statusText: 'offline' });
}

async function mediaCacheFirst(req) {
  var c = await caches.open(MEDIA);
  var hit = await c.match(req);
  if (hit) return hit;
  try {
    var res = await fetch(req);
    if (res && (res.ok || res.type === 'opaque')) {
      c.put(req, res.clone()).then(function () { return trim(MEDIA, MAX_MEDIA); });
    }
    return res;
  } catch (err) {
    return new Response('', { status: 504, statusText: 'offline' });
  }
}

async function apiNetworkFirst(req) {
  var c = await caches.open(API);
  try {
    var res = await timed(req, 5000);
    if (res && res.ok) { c.put(req, res.clone()); }
    return res;
  } catch (err) {
    var hit = await c.match(req);
    if (hit) return hit;
    return new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
}

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }

  if (url.origin === self.location.origin) {
    if (url.pathname.indexOf(BASE + '/') !== 0) return;
    if (req.mode === 'navigate') { e.respondWith(navigation(req, url)); return; }
    if (/\\.(css|js|png|jpe?g|svg|webp|ico|woff2?|webmanifest)$/i.test(url.pathname)) {
      e.respondWith(staleWhileRevalidate(req));
    }
    return;
  }
  if (url.hostname === 'a.espncdn.com') { e.respondWith(mediaCacheFirst(req)); return; }
  if (url.hostname === 'site.api.espn.com') { e.respondWith(apiNetworkFirst(req)); return; }
  /* ads, analytics and everything else: untouched */
});
`);

/* 6. inject into every page */
const HEAD_MARK = '<!--koora-pwa-->';
const headTags = (code) => HEAD_MARK + '\n' +
  '<link rel="manifest" href="' + BASE + '/pwa/manifest-' + code + '.webmanifest">\n' +
  '<link rel="icon" type="image/png" sizes="32x32" href="' + BASE + '/icons/favicon-32.png">\n' +
  '<link rel="apple-touch-icon" sizes="180x180" href="' + BASE + '/icons/apple-touch-icon.png">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="black">\n' +
  '<meta name="apple-mobile-web-app-title" content="MalaabNow">\n' +
  '<style>.pwa-cta{position:fixed;inset-inline-end:14px;bottom:14px;z-index:60;display:none;align-items:center;gap:8px;background:#0b1220;color:#fff;border:0;border-radius:999px;padding:12px 18px;font:600 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Arial,sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.3);cursor:pointer}.pwa-cta[data-show="1"]{display:inline-flex}.pwa-cta .dot{width:8px;height:8px;border-radius:50%;background:#22c55e;display:inline-block}@media(max-width:640px){.pwa-cta{inset-inline-end:10px;bottom:10px;padding:10px 14px;font-size:13px}}</style>\n' +
  '<script>(function(){var B="' + BASE + '",L="' + code + '",T=' + JSON.stringify(Object.fromEntries(LANGS.map((l) => [l.code, S[l.code].installBtn]))) + ';\n' +
  'if("serviceWorker" in navigator){addEventListener("load",function(){navigator.serviceWorker.register(B+"/sw.js",{scope:B+"/"}).catch(function(){});});}\n' +
  'var sa=matchMedia("(display-mode: standalone)").matches||navigator.standalone===true;\n' +
  'function show(){var b=document.getElementById("pwaCta");if(b&&window.__pwaInstall)b.setAttribute("data-show","1");}\n' +
  'addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__pwaInstall=e;show();});\n' +
  'addEventListener("appinstalled",function(){var b=document.getElementById("pwaCta");if(b)b.removeAttribute("data-show");});\n' +
  'document.addEventListener("DOMContentLoaded",function(){\n' +
  ' if(sa||location.pathname.indexOf("/app/")>=0)return;\n' +
  ' var b=document.createElement("button");b.id="pwaCta";b.className="pwa-cta";b.type="button";\n' +
  ' b.innerHTML=\'<span class="dot"></span>\'+((T[L])||T.en);\n' +
  ' b.addEventListener("click",function(){\n' +
  '  if(window.__pwaInstall){window.__pwaInstall.prompt();if(window.__pwaInstall.userChoice)window.__pwaInstall.userChoice.then(function(){window.__pwaInstall=null;b.removeAttribute("data-show");});}\n' +
  '  else location.href=B+"/"+L+"/app/";\n' +
  ' });\n' +
  ' document.body.appendChild(b);show();\n' +
  '});})();</script>\n' +
  '<!--/koora-pwa-->';

function walk(dir, out) {
  out = out || [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (entry.name.endsWith('.html')) out.push(p);
  }
  return out;
}

let injected = 0, skipped = 0;
for (const file of walk(DIST)) {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  const lang = LANGS.find((l) => rel.startsWith(l.code + '/'));
  if (!lang) { skipped++; continue; }
  let html = fs.readFileSync(file, 'utf8');
  if (html.indexOf(HEAD_MARK) >= 0 || html.indexOf('</head>') < 0) { skipped++; continue; }
  html = html.replace('</head>', headTags(lang.code) + '\n</head>');
  const aboutHref = '<a href="' + BASE + '/' + lang.code + '/about/">';
  if (html.indexOf(aboutHref) >= 0) {
    html = html.replace(aboutHref, '<a href="' + BASE + '/' + lang.code + '/app/">' + esc(S[lang.code].app) + '</a> · ' + aboutHref);
  }
  fs.writeFileSync(file, html);
  injected++;
}

console.log('pwa: sw ' + SW_VERSION + ' base ' + BASE + ' injected ' + injected + ' pages, skipped ' + skipped);
