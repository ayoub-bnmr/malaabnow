import fs from 'node:fs';
const PORT = Number(process.env.CDP_PORT || 9223);
const OUT = process.env.OUT || '/downloads';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const page = list.find((t) => t.type === 'page' && t.url.includes('/kooranow/'));
if (!page) { console.error('no page target'); process.exit(1); }
const ws = new WebSocket(page.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.reject(new Error(m.error.message)) : p.resolve(m.result); }
});
await new Promise((r) => ws.addEventListener('open', r));
const send = (method, params = {}) => { const i = ++id; ws.send(JSON.stringify({ id: i, method, params })); return new Promise((res, rej) => { pending.set(i, { resolve: res, reject: rej }); setTimeout(() => { if (pending.has(i)) { pending.delete(i); rej(new Error('timeout ' + method)); } }, 30000); }); };
await send('Page.enable'); await send('Runtime.enable');
await sleep(2500);
const ev = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
const out = {
  displayMode: await ev('matchMedia("(display-mode: standalone)").matches'),
  displayModeMinimalUi: await ev('matchMedia("(display-mode: minimal-ui)").matches'),
  ctaPresent: await ev('!!document.getElementById("pwaCta")'),
  innerWidth: await ev('innerWidth'), innerHeight: await ev('innerHeight'),
  title: await ev('document.title'),
  swControlling: await ev('!!(navigator.serviceWorker && navigator.serviceWorker.controller)'),
};
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(`${OUT}/pwa-07-ar-app-window.png`, Buffer.from(shot.data, 'base64'));
out.shot = `${OUT}/pwa-07-ar-app-window.png`;
console.log(JSON.stringify(out, null, 2));
process.exit(0);
