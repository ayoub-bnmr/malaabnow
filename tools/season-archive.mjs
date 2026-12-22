// Season archive: every finished match we can name, with the time we fetched it.
// Sources: the match archive we already keep (matches we covered) and the club
// season schedules. A record is never overwritten silently: if a later pull
// disagrees with a stored score, the stored value stays and the new one is kept
// beside it as a revision.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STORE = path.join(ROOT, 'data/season-matches.jsonl');

const load = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };

const archive = load(path.join(ROOT, 'data/archive.json'), { matches: {} });
const schedules = load(path.join(ROOT, 'data/team-schedules.json'), { clubs: {} });

// existing store
const existing = new Map();
try {
  for (const line of fs.readFileSync(STORE, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    const rec = JSON.parse(line);
    existing.set(rec.key, rec);
  }
} catch {}

const keyOf = (date, home, away) => `${String(date).slice(0, 10)}|${home}|${away}`;
let added = 0, kept = 0, revisions = 0;
const out = new Map(existing);

// 1. matches we covered ourselves
for (const [id, m] of Object.entries(archive.matches || {})) {
  if (m.score?.h === null || m.score?.h === undefined || m.score?.a === null || m.score?.a === undefined) continue;
  const home = m.home?.name, away = m.away?.name;
  if (!home || !away) continue;
  const key = keyOf(m.date, home, away);
  const rec = {
    key, date: m.date, home, away, hs: String(m.score.h), as: String(m.score.a),
    competition: m.leagueSlug || '', source: 'match-archive', fetchedAt: m.archivedAt || new Date().toISOString(), id,
  };
  if (!out.has(key)) { out.set(key, rec); added++; } else kept++;
}

// 2. club season schedules
for (const club of Object.values(schedules.clubs || {})) {
  const fetchedAt = club.fetchedAt || new Date().toISOString();
  for (const m of club.matches || []) {
    const home = m.home ? club.name : m.opponent;
    const away = m.home ? m.opponent : club.name;
    const key = keyOf(m.date, home, away);
    const rec = {
      key, date: m.date, home, away,
      hs: String(m.home ? m.gf : m.ga), as: String(m.home ? m.ga : m.gf),
      competition: m.competition || club.league || '', source: 'team-schedule', fetchedAt,
    };
    const prev = out.get(key);
    if (!prev) { out.set(key, rec); added++; continue; }
    if (prev.hs !== rec.hs || prev.as !== rec.as) {
      // keep what we stored, record the disagreement rather than overwriting it
      prev.revisions = prev.revisions || [];
      prev.revisions.push({ at: fetchedAt, hs: rec.hs, as: rec.as, source: rec.source });
      revisions++;
    }
    kept++;
  }
}

const rows = [...out.values()].sort((a, b) => a.date.localeCompare(b.date));
fs.writeFileSync(STORE, rows.map((r) => JSON.stringify(r)).join('\n') + '\n');

const dates = rows.map((r) => r.date).sort();
const bySource = rows.reduce((acc, r) => { acc[r.source] = (acc[r.source] || 0) + 1; return acc; }, {});
console.log(`season archive: ${rows.length} matches, ${dates[0]?.slice(0, 10)} to ${dates[dates.length - 1]?.slice(0, 10)}`);
console.log(`  added ${added}, already held ${kept}, score disagreements recorded ${revisions}`);
console.log(`  by source:`, bySource);
