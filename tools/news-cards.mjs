// One image per news article: a licensed photo when we have one, otherwise a
// clean card built from the headline. Cards are rendered by Chrome so Arabic
// shapes correctly. Work is cached, and each run makes a bounded number of new
// cards so a deploy never stalls.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('../', import.meta.url).pathname;
const STORE = path.join(ROOT, 'data/news-store.json');
const PHOTOS = path.join(ROOT, 'data/cache/news-images.json');
const PHOTO_DIR = path.join(ROOT, 'dist/assets/news');
const CARD_DIR = path.join(ROOT, 'dist/assets/news');
const CARD_CACHE = path.join(ROOT, 'data/cache/news-cards');
const LIMIT = Number(process.env.NEWS_CARDS || 14);
const CHROME = process.env.CHROME || 'google-chrome';

const BRAND = 'MalaabNow';
const LABELS = {
  en: { read: 'Read the story', source: 'Source' },
  ar: { read: 'اقرأ الخبر', source: 'المصدر' },
};

const store = JSON.parse(fs.readFileSync(STORE, 'utf8'));
const items = store.items || store;

// our own editorial articles (the result pages) get a card as well: they carried
// only the site-wide og.png before, and they are the ones we publish today
try {
  const EDITORIAL = JSON.parse(fs.readFileSync(path.join(ROOT, 'content/editorial.json'), 'utf8'));
  const edItems = [];
  for (const e of EDITORIAL) {
    edItems.push({
      id: `ed-${e.id}`,
      title: (e.en && e.en.title) || '',
      tr: { ar: (e.ar && e.ar.title) || '' },
      source: '',   // our own article: the card already carries the brand, no source line
      date: e.date,
    });
  }
  // first in the queue: these are the pages we publish today
  items.unshift(...edItems);
} catch {}
let photos = {};
try { photos = JSON.parse(fs.readFileSync(PHOTOS, 'utf8')); } catch {}
fs.mkdirSync(CARD_DIR, { recursive: true });
fs.mkdirSync(CARD_CACHE, { recursive: true });

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function cardHtml(lang, title, source, dateText) {
  const t = LABELS[lang] || LABELS.en;
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const align = lang === 'ar' ? 'right' : 'left';
  return `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{width:1200px;height:630px;background:radial-gradient(circle at 78% 12%,#16324a 0%,#0b1220 55%,#080e18 100%);
       font-family:'Noto Sans Arabic','DejaVu Sans',sans-serif;color:#fff;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}
  .top{display:flex;align-items:center;gap:14px;justify-content:space-between}
  .brand{display:flex;align-items:center;gap:12px;font-weight:700;font-size:30px;letter-spacing:.2px}
  .dot{width:14px;height:14px;border-radius:50%;background:#22c55e;display:inline-block}
  .src{font-size:24px;color:#8fa3bd}
  h1{font-size:${lang === 'ar' ? 56 : 58}px;line-height:1.28;font-weight:800;text-align:${align};max-height:330px;overflow:hidden}
  .foot{display:flex;justify-content:space-between;align-items:center;font-size:24px;color:#8fa3bd}
  .accent{height:8px;width:120px;background:#22c55e;border-radius:4px}
</style></head><body>
  <div class="top"><div class="brand"><span class="dot"></span>${BRAND}</div><div class="src">${esc(source)}</div></div>
  <h1>${esc(title)}</h1>
  <div class="foot"><div class="accent"></div><div>${esc(dateText)}</div></div>
</body></html>`;
}

const monthEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthAr = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
const dateText = (iso, lang) => {
  const d = new Date(iso);
  return lang === 'ar' ? `${d.getUTCDate()} ${monthAr[d.getUTCMonth()]} ${d.getUTCFullYear()}` : `${d.getUTCDate()} ${monthEn[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

const wanted = [];
for (const n of items) {
  const title = (lang) => (lang === 'ar' ? (n.tr?.ar || null) : (n.title || ''));
  for (const lang of ['en', 'ar']) {
    const t = title(lang);
    if (!t) continue;                       // no real Arabic headline: no Arabic card
    const out = path.join(CARD_CACHE, `${n.id}-${lang}.png`);
    if (fs.existsSync(out)) continue;
    wanted.push({ id: n.id, lang, title: t, source: n.source || '', date: n.date });
  }
}

let made = 0;
for (const w of wanted.slice(0, LIMIT)) {
  const html = cardHtml(w.lang, w.title, w.source, dateText(w.date, w.lang));
  const tmp = path.join('/tmp', `news-card-${w.id}-${w.lang}.html`);
  fs.writeFileSync(tmp, html);
  const out = path.join(CARD_CACHE, `${w.id}-${w.lang}.png`);
  try {
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
      '--window-size=1200,630', `--screenshot=${out}`, `file://${tmp}`], { stdio: 'ignore' });
    made++;
  } catch (e) {
    console.error('card failed', w.id, w.lang, e.message);
  }
  fs.rmSync(tmp, { force: true });
}

// copy what we have into the site, and write the index the traffic lane reads
const index = [];
for (const n of items) {
  const photo = photos[n.id];
  const entry = { id: n.id, title: n.title, source: n.source, date: n.date, images: {} };
  if (photo && photo.thumb) {
    const ext = '.jpg';
    const dest = path.join(PHOTO_DIR, `${n.id}${ext}`);
    if (!fs.existsSync(dest)) {
      try {
        execFileSync('curl', ['-s', '-L', '--max-time', '20', '-o', dest, photo.thumb]);
      } catch {}
    }
    if (fs.existsSync(dest) && fs.statSync(dest).size > 2000) {
      entry.images.all = `/assets/news/${n.id}${ext}`;
      entry.kind = 'photo';
      entry.credit = `Wikimedia Commons — ${photo.title || ''}`.trim();
      entry.creditUrl = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(photo.file || '').replace(/%20/g, '_')}`;
    }
  }
  for (const lang of ['en', 'ar']) {
    const card = path.join(CARD_CACHE, `${n.id}-${lang}.png`);
    if (fs.existsSync(card)) {
      const dest = path.join(CARD_DIR, `${n.id}-${lang}.png`);
      fs.copyFileSync(card, dest);
      entry.images[lang] = `/assets/news/${n.id}-${lang}.png`;
      if (!entry.kind) entry.kind = 'card';
    }
  }
  entry.pin = Boolean(entry.images.all || entry.images.en);
  index.push(entry);
}
fs.writeFileSync(path.join(ROOT, 'dist/assets/news-index.json'), JSON.stringify(index, null, 1));
fs.writeFileSync(path.join(ROOT, 'data/news-images-index.json'), JSON.stringify(index, null, 1));
const withPhoto = index.filter((x) => x.kind === 'photo').length;
const withCard = index.filter((x) => x.kind === 'card').length;
console.log(`news images: ${withPhoto} photos, ${withCard} cards, ${index.filter((x) => x.pin).length} pinnable of ${index.length} (new cards ${made})`);
