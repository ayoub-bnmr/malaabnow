// One-time backfill: seed data/archive.json with finished matches from the last N days.
import fs from 'node:fs';
import path from 'node:path';
import { scoreboardByDate } from '../lib/data.mjs';
import { LEAGUES } from '../lib/i18n.mjs';

const ROOT = new URL('../', import.meta.url).pathname;
const ARCHIVE_PATH = path.join(ROOT, 'data/archive.json');
const TRACKED = new Set(LEAGUES.map((l) => l.slug));
const DAYS = Number(process.argv[2] || 10);

let A = { matches: {}, events: {} };
try { A = JSON.parse(fs.readFileSync(ARCHIVE_PATH, 'utf8')); } catch {}
A.matches = A.matches || {}; A.events = A.events || {};

const ymd = (d) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;

let added = 0;
for (let i = 1; i <= DAYS; i++) {
  const d = new Date(Date.now() - i * 864e5);
  const day = ymd(d);
  // per-league so we know which competition each match belongs to
  for (const L of LEAGUES) {
    let evs = [];
    try { evs = await scoreboardByDate(day, L.slug); } catch { continue; }
    for (const m of evs) {
      if (m.state !== 'post' || !m.completed) continue;
      if (A.matches[m.id]) continue;
      A.matches[m.id] = {
        id: m.id, date: m.date, leagueSlug: L.slug, leagueTitle: m.leagueTitle || L.en,
        home: { name: m.home.name, logo: m.home.logo }, away: { name: m.away.name, logo: m.away.logo },
        score: { h: m.home.score, a: m.away.score }, venue: m.venue, city: m.city,
        broadcasts: m.broadcasts || [], archivedAt: new Date().toISOString(), backfilled: true,
      };
      added++;
    }
  }
  console.log('day', day, 'total archived', Object.keys(A.matches).length);
}

fs.writeFileSync(ARCHIVE_PATH, JSON.stringify(A));
console.log('backfill added', added, 'total', Object.keys(A.matches).length);
