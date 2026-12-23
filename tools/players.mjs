// Player records for the pages under /<lang>/player/<slug>/.
//
// Where the names come from: ESPN's roster endpoint for each club we already carry a
// page for (same source the site names in its footer for line-ups and squads). Nothing
// is invented: a field ESPN does not send is left out of the page rather than guessed.
//
// Rosters change slowly, so this is a cache, not a per-build fetch. Each run refreshes
// a slice of the clubs whose roster is older than a week (default 60), so a ten-minute
// build does not hammer the API and the whole set is covered within a few hours.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TEAMS = path.join(ROOT, 'data/teams.json');
const OUT = path.join(ROOT, 'data/players.json');
const MAX_AGE_MS = 7 * 24 * 3600e3;
const BATCH = Number(process.env.PLAYERS_BATCH || 60);

const teams = JSON.parse(fs.readFileSync(TEAMS, 'utf8')).teams || [];
let store = { updatedAt: null, teams: {}, players: {} };
try {
  store = JSON.parse(fs.readFileSync(OUT, 'utf8'));
  store.teams = store.teams || {};
  store.players = store.players || {};
} catch { /* first run */ }

const now = Date.now();
const due = teams.filter((t) => {
  const seen = store.teams[t.id];
  if (!seen) return true;
  const at = Date.parse(seen.fetchedAt || 0);
  return !Number.isFinite(at) || now - at > MAX_AGE_MS;
});

// The clubs with a Wikipedia paragraph are the ones a visitor is most likely to open,
// so they refresh first; after that it is simply the oldest.
due.sort((a, b) => (b.wiki ? 1 : 0) - (a.wiki ? 1 : 0));

const slice = due.slice(0, BATCH);
let added = 0;
let moroccan = 0;

for (const team of slice) {
  const comp = (team.comps || [])[0]?.slug || 'eng.1';
  const url = `https://site.api.espn.com/apis/site/v2/sports/soccer/${comp}/teams/${team.id}/roster`;
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'MalaabNow/1.0 (+https://ayoub-bnmr.github.io/malaabnow/)' } });
    if (!r.ok) throw new Error('http ' + r.status);
    const d = await r.json();
    const athletes = d.athletes || [];
    if (!athletes.length) throw new Error('no athletes');
    for (const a of athletes) {
      if (!a.id || !a.fullName) continue;
      const rec = {
        id: String(a.id),
        name: a.fullName,
        teamId: team.id,
        team: team.name,
        teamSlug: team.slug,
        league: comp,
        jersey: a.jersey || null,
        position: a.position?.displayName || a.position?.name || null,
        citizenship: a.citizenship || null,
        dob: a.dateOfBirth ? a.dateOfBirth.slice(0, 10) : null,
      };
      if (!store.players[rec.id]) added++;
      store.players[rec.id] = rec;
      if ((rec.citizenship || '').toLowerCase() === 'morocco') moroccan++;
    }
    store.teams[team.id] = { fetchedAt: new Date().toISOString(), count: athletes.length };
  } catch (e) {
    store.teams[team.id] = { fetchedAt: new Date().toISOString(), error: String(e.message || e).slice(0, 60) };
  }
  await new Promise((r) => setTimeout(r, 120));
}

store.updatedAt = new Date().toISOString();
fs.writeFileSync(OUT, JSON.stringify(store));
const all = Object.values(store.players);
const mor = all.filter((p) => (p.citizenship || '').toLowerCase() === 'morocco');
console.log('players: teams fetched this run', slice.length, 'of', due.length, 'due | players', all.length, '| moroccan', mor.length, '| new this run', added);
