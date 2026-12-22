// Real live detection through the YouTube Data API: a channel is embedded only
// when it is actually streaming, never as a hopeful placeholder.
import fs from 'node:fs';
import path from 'node:path';

const CACHE = 'data/cache/youtube-live.json';
const TTL = 25 * 60 * 1000;        // a live check is good for 25 minutes
const ERR_TTL = 10 * 60 * 1000;    // retry a failed check without hammering it
const COST = 100;                  // units a channel live-search costs
const DAY_BUDGET = 9000;           // stay under the 10,000 unit daily quota

const readKey = () => {
  try { return JSON.parse(fs.readFileSync('data/youtube.json', 'utf8')).key || null; } catch { return null; }
};

const readCache = () => {
  try { return JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch { return {}; }
};

// The daily quota is shared by every build of the day, so it is tracked here.
const today = () => new Date().toISOString().slice(0, 10);

export async function liveStatus(ids) {
  const key = readKey();
  const cache = readCache();
  const now = Date.now();
  const out = {};
  for (const id of ids) {
    const c = cache[id];
    out[id] = c && typeof c.at === 'number' ? c : { at: 0, state: 'unknown' };
  }
  const stale = ids.filter((id) => {
    const age = now - out[id].at;
    return age >= (out[id].state === 'error' ? ERR_TTL : TTL);
  });
  if (!key) { for (const id of ids) out[id] = { ...out[id], state: 'unknown' }; return out; }

  // A state we already know is worth more than a quota-exceeded error, so an
  // old answer is kept for up to six hours before we admit we do not know.
  const quota = cache.__quota && cache.__quota.day === today() ? cache.__quota : { day: today(), units: 0 };
  if (quota.units + stale.length * COST > DAY_BUDGET) {
    for (const id of ids) if (now - out[id].at > 6 * 3600e3) out[id] = { ...out[id], state: 'unknown' };
    return out;
  }

  await Promise.all(stale.map(async (id) => {
    try {
      const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${id}&eventType=live&type=video&maxResults=1&key=${key}`;
      const r = await fetch(url, { signal: AbortSignal.timeout(9000) });
      const d = await r.json();
      if (d.error) { out[id] = { at: now, state: 'error', code: d.error.code || 0 }; return; }
      const v = (d.items || [])[0];
      out[id] = v
        ? { at: now, state: 'live', videoId: v.id.videoId, title: v.snippet && v.snippet.title }
        : { at: now, state: 'off' };
    } catch {
      out[id] = { at: now, state: 'error', code: 0 };
    }
  }));

  quota.units += stale.length * COST;
  try {
    fs.mkdirSync(path.dirname(CACHE), { recursive: true });
    fs.writeFileSync(CACHE, JSON.stringify({ ...out, __quota: quota }, null, 1));
  } catch { /* a cache write failure must not break the build */ }
  return out;
}
