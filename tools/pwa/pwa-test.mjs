import fs from 'node:fs';

const PORT = Number(process.env.CDP_PORT || 9222);
const OUT = process.env.OUT || '/downloads';
const BASE = process.env.SITE || 'http://127.0.0.1:8099/kooranow';
const PHASE = process.env.PHASE || 'online';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(url) {
    this.ws = new WebSocket(url);
    this.id = 0;
    this.pending = new Map();
    this.ready = new Promise((res) => this.ws.addEventListener('open', () => res()));
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  send(method, params = {}, sessionId) {
    const id = ++this.id;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    this.ws.send(JSON.stringify(payload));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) { this.pending.delete(id); reject(new Error('timeout ' + method)); }
      }, 40000);
    });
  }
}

async function main() {
  const ver = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
  const cdp = new CDP(ver.webSocketDebuggerUrl);
  await cdp.ready;
  const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  const S = (m, p) => cdp.send(m, p, sessionId);

  await S('Page.enable');
  await S('Runtime.enable');
  await S('Network.enable');
  await S('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await S('Emulation.setUserAgentOverride', {
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Mobile Safari/537.36',
    platform: 'Linux armv8l',
  });

  const evalJS = async (expr) => {
    const r = await S('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) return { __error: r.exceptionDetails.text };
    return r.result.value;
  };
  const shot = async (name, full = false) => {
    const r = await S('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full });
    fs.writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.data, 'base64'));
    return `${OUT}/${name}.png`;
  };
  const nav = async (url, wait = 3000) => {
    await S('Page.navigate', { url });
    for (let i = 0; i < 80; i++) {
      const st = await evalJS('document.readyState');
      if (st === 'complete') break;
      await sleep(200);
    }
    await sleep(wait);
  };
  const report = { phase: PHASE };

  if (PHASE === 'online') {
    await nav(`${BASE}/ar/`);
    const manifest = await S('Page.getAppManifest').catch((e) => ({ errors: [{ message: e.message }] }));
    let parsed = null; try { parsed = JSON.parse(manifest.data || '{}'); } catch (e) {}
    report.manifest = {
      url: manifest.url, errors: manifest.errors || [],
      name: parsed && parsed.name, start_url: parsed && parsed.start_url, scope: parsed && parsed.scope,
      display: parsed && parsed.display, lang: parsed && parsed.lang, dir: parsed && parsed.dir,
      icons: parsed ? (parsed.icons || []).map((i) => i.sizes + ' ' + i.purpose) : null,
    };
    const inst = await S('Page.getInstallabilityErrors').catch((e) => ({ error: e.message }));
    report.installabilityErrors = inst.installabilityErrors || inst;
    report.sw = await evalJS(`(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) return { registered: false };
      if (!navigator.serviceWorker.controller) await new Promise(r => setTimeout(r, 1500));
      const keys = await caches.keys();
      const n = async (k) => k ? (await (await caches.open(k)).keys()).length : 0;
      return { registered: true, scope: reg.scope, active: !!(reg.active && reg.active.state === 'activated'),
        controlling: !!navigator.serviceWorker.controller, caches: keys,
        shellEntries: await n(keys.find(k => k.endsWith('-shell'))),
        pageEntries: await n(keys.find(k => k.endsWith('-pages'))) };
    })()`);
    report.title = await evalJS('document.title');
    report.adSlots = await evalJS('document.querySelectorAll("aside.ad, .adw, [id^=container-]").length');
    report.adScripts = await evalJS('Array.from(document.scripts).filter(s=>/bauval|atOptions/.test(s.src||s.textContent||"")).length');
    report.cta = await evalJS('(()=>{const b=document.getElementById("pwaCta");return b?{present:true,shown:b.getAttribute("data-show"),label:b.textContent.trim()}:{present:false}})()');
    report.shot_online = await shot('pwa-01-ar-home-online');

    await nav(`${BASE}/ar/app/`);
    report.appPage = await evalJS('({title:document.title,h1:(document.querySelector("h1")||{}).textContent,btn:(document.getElementById("pwainstall")||{}).textContent})');
    report.shot_app = await shot('pwa-02-ar-install-page');
    report.shot_app_full = await shot('pwa-02b-ar-install-page-full', true);

    // standalone (installed) rendering: same media query the installed app sees
    await S('Emulation.setEmulatedMedia', { features: [{ name: 'display-mode', value: 'standalone' }] });
    await nav(`${BASE}/ar/`);
    report.standalone = await evalJS('({standalone:matchMedia("(display-mode: standalone)").matches, cta:!!document.getElementById("pwaCta"), title:document.title})');
    report.shot_standalone = await shot('pwa-03-ar-standalone');
    await S('Emulation.setEmulatedMedia', { features: [] });

    await nav(`${BASE}/en/`);
    const m2 = await S('Page.getAppManifest').catch(() => ({ errors: [] }));
    let p2 = null; try { p2 = JSON.parse(m2.data || '{}'); } catch (e) {}
    report.en = { manifestUrl: m2.url, lang: p2 && p2.lang, dir: p2 && p2.dir, start_url: p2 && p2.start_url, title: await evalJS('document.title') };
    report.shot_en = await shot('pwa-04-en-home');
  }

  if (PHASE === 'offline') {
    // server is down at this point: every byte must come from the service worker cache
    await nav(`${BASE}/ar/`, 2500);
    report.cachedPage = await evalJS('({title:document.title, h1:(document.querySelector("h1")||{}).textContent, isOfflinePage:/لا يوجد اتصال/.test(document.body.innerText||""), nav:(document.querySelectorAll("nav.main a")||[]).length})');
    report.shot_cached = await shot('pwa-05-ar-offline-cached');

    await nav(`${BASE}/ar/team/al-nassr/`, 2500);
    report.unvisited = await evalJS('({title:document.title, body:(document.body.innerText||"").slice(0,160), isOfflinePage:/لا يوجد اتصال/.test(document.body.innerText||"")})');
    report.shot_unvisited = await shot('pwa-06-ar-offline-fallback');

    await nav(`${BASE}/en/`, 2500);
    report.enOffline = await evalJS('({title:document.title, ok:/KooraNow/.test(document.title)})');
  }

  console.log(JSON.stringify(report, null, 2));
  await cdp.send('Target.closeTarget', { targetId });
  process.exit(0);
}

main().catch((e) => { console.error('FAIL', e.message); process.exit(1); });
