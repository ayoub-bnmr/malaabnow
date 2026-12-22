// Pull each club's season schedule so reports can show form and previous meetings.
// One request per club, cached with a fetchedAt, refreshed only when the club has
// played since its last pull. A rate limit or a block stops the run for the day.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STORE = path.join(ROOT, 'data/team-schedules.json');
const BLOCKED = path.join(ROOT, 'data/team-schedules.blocked');
const GATE = path.join(ROOT, 'data/report-gate.json');
const TEAMS = path.join(ROOT, 'data/teams.json');
const ARCHIVE = path.join(ROOT, 'data/archive.json');

const RATE_MS = 350;          // ~3 requests a second
const SPREAD = process.argv.includes('--spread'); // smaller batches, for the daily refresh
const MAX = Number(process.argv.find((a) => a.startsWith('--max='))?.split('=')[1] || (SPREAD ? 40 : 200));
const DAY = new Date().toISOString().slice(0, 10);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function load(file, fallback) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

const teams = load(TEAMS, { teams: [] }).teams || [];
const archive = load(ARCHIVE, { matches: {} });
const gate = load(GATE, { matches: {} });
const store = load(STORE, { clubs: {} });

const byName = new Map();
for (const t of teams) {
  byName.set(String(t.name || '').toLowerCase(), t);
  if (t.short) byName.set(String(t.short).toLowerCase(), t);
}

// clubs that appear in a match carrying a report
const wanted = new Map();
for (const [id, m] of Object.entries(archive.matches || {})) {
  if (!gate.matches?.[id]?.ok) continue;
  for (const side of ['home', 'away']) {
    const n = m[side]?.name;
    if (!n) continue;
    const t = byName.get(n.toLowerCase());
    if (t && !wanted.has(String(t.id))) wanted.set(String(t.id), { name: n, league: (t.comps?.[0]?.slug) || m.leagueSlug, team: t });
  }
}

if (fs.existsSync(BLOCKED) && fs.readFileSync(BLOCKED, 'utf8').trim() === DAY) {
  console.log(`team schedules: blocked earlier today (${DAY}), not pulling`);
  process.exit(0);
}

const pending = [...wanted.entries()].filter(([id, w]) => {
  const prev = store.clubs[id];
  if (!prev) return true;
  if (!prev.fetchedAt) return true;
  if (prev.fetchedAt.slice(0, 10) === DAY) return false; // already pulled today
  const latest = (prev.matches || []).reduce((acc, x) => (x.date > acc ? x.date : acc), '');
  const playedSince = Object.values(archive.matches).some(
    (m) => m.date > (prev.fetchedAt || '') && [m.home?.name, m.away?.name].includes(w.name)
  );
  return playedSince || !latest;
});

console.log(`team schedules: ${wanted.size} clubs wanted, ${pending.length} due, ${store.clubs ? Object.keys(store.clubs).length : 0} cached`);

let pulled = 0;
for (const [id, w] of pending.slice(0, MAX)) {
  const league = w.league || 'eng.1';
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${league}/teams/${id}/schedule`;
  let res, body;
  try {
    res = await fetch(url, { headers: { 'user-agent': 'MalaabNow/1.0 (+match reports)' } });
    if (res.status === 429 || res.status === 403) {
      fs.writeFileSync(BLOCKED, DAY + '\n');
      console.log(`team schedules: feed answered ${res.status} at ${pulled} pulls, stopping for the day`);
      break;
    }
    if (!res.ok) { console.log(`skip ${w.name}: HTTP ${res.status}`); await sleep(RATE_MS); continue; }
    body = await res.json();
  } catch (e) {
    console.log(`skip ${w.name}: ${e.message}`);
    await sleep(RATE_MS);
    continue;
  }
  const rows = [];
  for (const ev of body.events || []) {
    const comp = ev.competitions?.[0];
    if (!comp) continue;
    const status = comp.status?.type;
    if (!status?.completed) continue;
    const cs = comp.competitors || [];
    const self = cs.find((c) => String(c.team?.id) === String(id));
    const opp = cs.find((c) => String(c.team?.id) !== String(id));
    if (!self || !opp) continue;
    const gf = Number(self.score?.value ?? self.score?.displayValue);
    const ga = Number(opp.score?.value ?? opp.score?.displayValue);
    if (!Number.isFinite(gf) || !Number.isFinite(ga)) continue;
    rows.push({
      date: ev.date,
      opponent: opp.team?.displayName || '',
      home: self.homeAway === 'home',
      gf, ga,
      competition: comp.notes?.[0]?.headline || '',
    });
  }
  store.clubs[id] = { name: w.name, league, fetchedAt: new Date().toISOString(), matches: rows };
  pulled++;
  await sleep(RATE_MS);
}

store.updatedAt = new Date().toISOString();
fs.writeFileSync(STORE, JSON.stringify(store, null, 1));
console.log(`team schedules: pulled ${pulled}, cached clubs ${Object.keys(store.clubs).length}`);
