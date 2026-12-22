// One-off backfill: give every archived match the detail its page renders.
// The build only fetches summaries for the matches in today's pool, so a match that
// finished last week kept a bare scoreline. This walks the archive once, pulls the
// summary for each match that has no detail yet, and stores only the parts the page
// uses - trimmed hard, so the archive stays a few megabytes rather than forty.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url).pathname;
const ARCHIVE_PATH = path.join(ROOT, 'data/archive.json');
const ARCHIVE = JSON.parse(fs.readFileSync(ARCHIVE_PATH, 'utf8'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const STAT_KEYS = new Set(['possessionPct', 'totalShots', 'shotsOnTarget', 'wonCorners', 'foulsCommitted', 'yellowCards', 'redCards', 'offsides', 'saves']);

const trim = (d) => {
  const comp = (d.header && d.header.competitions && d.header.competitions[0]) || {};
  const teams = ((d.boxscore && d.boxscore.teams) || []).slice(0, 2).map((t2) => ({
    team: { displayName: t2.team && t2.team.displayName },
    statistics: (t2.statistics || []).filter((s) => STAT_KEYS.has(s.name)).map((s) => ({ name: s.name, displayValue: s.displayValue })),
  }));
  const entries = [];
  for (const g of ((d.standings && d.standings.groups) || [])) {
    for (const e of (((g.standings || {}).entries) || [])) {
      entries.push({ id: e.id, stats: (e.stats || []).filter((s) => ['rank', 'gamesPlayed', 'points'].includes(s.name)).map((s) => ({ name: s.name, displayValue: s.displayValue })) });
    }
  }
  return {
    boxscore: teams.length ? { teams } : null,
    gameInfo: d.gameInfo ? {
      venue: { fullName: (d.gameInfo.venue || {}).fullName || null },
      attendance: d.gameInfo.attendance || null,
      officials: (d.gameInfo.officials || []).map((o) => ({ displayName: o.displayName })).filter((o) => o.displayName),
    } : null,
    lastFiveGames: (d.lastFiveGames || []).slice(0, 2).map((t2) => ({
      team: { displayName: t2.team && t2.team.displayName },
      events: (t2.events || []).slice(0, 5).map((e) => ({ gameResult: e.gameResult, score: e.score, atVs: e.atVs, gameDate: e.gameDate })),
    })),
    standings: entries.length ? { groups: [{ standings: { entries } }] } : null,
    rosters: (d.rosters || []).slice(0, 2).map((r) => ({
      team: { displayName: r.team && r.team.displayName },
      formation: r.formation || '',
      roster: (r.roster || []).map((p) => ({ athlete: { displayName: p.athlete && p.athlete.displayName }, jersey: p.jersey, starter: !!p.starter })),
    })),
    season: (d.header && d.header.season) ? { name: d.header.season.name } : null,
    notes: (comp.notes || []).map((n) => ({ text: n.text })),
    competitors: (comp.competitors || []).map((c) => ({ id: c.id, homeAway: c.homeAway })),
  };
};

let done = 0, failed = 0, skipped = 0;
const ids = Object.keys(ARCHIVE.matches);
for (const id of ids) {
  const m = ARCHIVE.matches[id];
  if (m.detail) { skipped++; continue; }
  const lg = m.leagueSlug || 'all';
  try {
    const r = await fetch(`https://site.api.espn.com/apis/site/v2/sports/soccer/${lg}/summary?event=${id}`);
    if (!r.ok) { failed++; console.error('http', id, r.status); await sleep(200); continue; }
    const d = await r.json();
    m.detail = trim(d);
    done++;
  } catch (e) { failed++; console.error('err', id, e.message); }
  await sleep(120);
  if (done % 40 === 0 && done) { fs.writeFileSync(ARCHIVE_PATH, JSON.stringify(ARCHIVE)); console.log('progress', done); }
}
fs.writeFileSync(ARCHIVE_PATH, JSON.stringify(ARCHIVE));
const size = fs.statSync(ARCHIVE_PATH).size;
console.log(JSON.stringify({ backfilled: done, failed, skipped, archiveMB: +(size / 1048576).toFixed(2) }));
