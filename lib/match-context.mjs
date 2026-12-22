// Context for a match report, computed only from what we store:
// the match archive, and the standings snapshots we take on every deploy.
// Nothing here is estimated: a section with no data returns an empty list and
// the report leaves it out.
import fs from 'node:fs';
import path from 'node:path';

const norm = (t) => String(t || '').trim();

export function finishedMatches(archive) {
  return Object.values(archive.matches || {}).filter(
    (m) => m && m.score && m.score.h !== null && m.score.h !== undefined && m.score.a !== null && m.score.a !== undefined
  );
}

// last n finished matches for a team strictly before the given date
export function formBefore(archive, team, beforeIso, n = 5) {
  const t = norm(team);
  const rows = finishedMatches(archive)
    .filter((m) => m.date < beforeIso && (norm(m.home.name) === t || norm(m.away.name) === t))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, n)
    .map((m) => {
      const home = norm(m.home.name) === t;
      const gf = Number(home ? m.score.h : m.score.a);
      const ga = Number(home ? m.score.a : m.score.h);
      return {
        date: m.date,
        opponent: home ? norm(m.away.name) : norm(m.home.name),
        home,
        gf,
        ga,
        result: gf > ga ? 'W' : gf < ga ? 'L' : 'D',
      };
    });
  return rows;
}

// previous meetings between the two clubs before the given date
export function headToHead(archive, a, b, beforeIso, n = 3) {
  const x = norm(a);
  const y = norm(b);
  return finishedMatches(archive)
    .filter((m) => {
      const h = norm(m.home.name);
      const w = norm(m.away.name);
      return m.date < beforeIso && ((h === x && w === y) || (h === y && w === x));
    })
    .sort((m1, m2) => m2.date.localeCompare(m1.date))
    .slice(0, n)
    .map((m) => ({
      date: m.date,
      home: norm(m.home.name),
      away: norm(m.away.name),
      hs: m.score.h,
      as: m.score.a,
    }));
}

export function loadSnapshots(file) {
  try {
    return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  } catch { return []; }
}

// where each side stood before and after this match, from snapshots we hold
export function tableMovement(snapshots, match) {
  if (!snapshots?.length || !match.leagueSlug) return null;
  const inLeague = snapshots.filter((s) => s.league === match.leagueSlug).sort((a, b) => a.at.localeCompare(b.at));
  const before = [...inLeague].reverse().find((s) => s.at < match.date);
  const after = inLeague.find((s) => s.at > match.date);
  if (!before || !after) return null;
  const pick = (snap, team) => {
    const row = snap.teams?.[norm(team)];
    return row ? { rank: row.rank, pts: row.pts, played: row.played } : null;
  };
  const out = {
    before: { home: pick(before, match.home.name), away: pick(after ? before : before, match.away.name) },
    after: { home: pick(after, match.home.name), away: pick(after, match.away.name) },
    at: { before: before.at, after: after.at },
  };
  if (!out.before.home || !out.before.away || !out.after.home || !out.after.away) return null;
  return out;
}

// ---- club season schedules (data/team-schedules.json) ----
function clubIndex(schedules) {
  const byName = new Map();
  for (const c of Object.values(schedules?.clubs || {})) {
    if (c?.name) byName.set(c.name, c);
  }
  return byName;
}

function formFromSchedules(byName, team, beforeIso, n = 5) {
  const club = byName.get(team);
  if (!club) return [];
  return (club.matches || [])
    .filter((m) => m.date < beforeIso)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, n)
    .map((m) => ({
      date: m.date,
      opponent: m.opponent,
      home: m.home,
      gf: m.gf,
      ga: m.ga,
      result: m.gf > m.ga ? 'W' : m.gf < m.ga ? 'L' : 'D',
      season: true,
    }));
}

function h2hFromSchedules(byName, a, b, beforeIso, n = 3) {
  const club = byName.get(a);
  if (!club) return [];
  return (club.matches || [])
    .filter((m) => m.date < beforeIso && m.opponent === b)
    .sort((x, y) => y.date.localeCompare(x.date))
    .slice(0, n)
    .map((m) => ({
      date: m.date,
      home: m.home ? a : b,
      away: m.home ? b : a,
      hs: String(m.home ? m.gf : m.ga),
      as: String(m.home ? m.ga : m.gf),
    }));
}

export function contextFor(archive, snapshots, match, schedules = null) {
  const byName = clubIndex(schedules);
  const pick = (fromSched, fromArchive) => (fromSched.length ? fromSched : fromArchive);
  return {
    homeForm: pick(formFromSchedules(byName, match.home.name, match.date, 5), formBefore(archive, match.home.name, match.date, 5)),
    awayForm: pick(formFromSchedules(byName, match.away.name, match.date, 5), formBefore(archive, match.away.name, match.date, 5)),
    h2h: pick(h2hFromSchedules(byName, match.home.name, match.away.name, match.date, 3),
              h2hFromSchedules(byName, match.away.name, match.home.name, match.date, 3)).length
      ? pick(h2hFromSchedules(byName, match.home.name, match.away.name, match.date, 3),
             h2hFromSchedules(byName, match.away.name, match.home.name, match.date, 3))
      : headToHead(archive, match.home.name, match.away.name, match.date, 3),
    table: tableMovement(snapshots, match),
  };
}
